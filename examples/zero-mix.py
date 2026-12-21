"""Mix 104 seconds of stereo music with numbered WAVs, at 30 frames per second.

Requires Python 3.10+, NumPy, SciPy, SoundFile and FFmpeg on PATH.
Usage: python zero-mix.py cues.json voices score.wav NEW_DIRECTORY
Cues are [start_seconds, end_seconds, caption] in playback order. Voice files
are 0.wav, 1.wav, ... or use --prefix take for take0.wav, take1.wav, ...
Use a newline for a line break, or | to split at the longest spoken pause.
The new directory gets zero.wav, zero-voice.wav, zero.srt, zero.vtt and
zero-cues.json. JSON start and exclusive end frames are named from and to.
"""

import argparse
import html
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, resample_poly, sosfilt


RATE = 48000
FPS = 30
SIZE = 104 * RATE
STEP = RATE // 200


def read_cues(path):
    if not path.is_file() or path.stat().st_size > 512 * 1024:
        raise ValueError("Use a cue sheet of at most 512 KiB.")
    cues = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(cues, list) or not 1 <= len(cues) <= 104:
        raise ValueError("Expected an array with 1 to 104 cues.")
    previous = 0
    for i, cue in enumerate(cues):
        if not isinstance(cue, list) or len(cue) < 3:
            raise ValueError(f"Cue {i} needs [start, end, caption].")
        start, end, text = cue[:3]
        if not all(type(n) in (int, float) for n in (start, end)) or not previous <= start < end <= 104:
            raise ValueError(f"Cue {i} is out of order, overlapping, or outside the score.")
        if end - start < 0.5 or not isinstance(text, str) or not text.strip() or text.count("|") > 1:
            raise ValueError(f"Check cue {i} text and duration.")
        previous = end
    return cues


def rms_blocks(y):
    pad = (-len(y)) % STEP
    return np.sqrt(np.mean(np.pad(y, (0, pad)).reshape(-1, STEP) ** 2, axis=1))


def interpolate(values, length):
    return np.interp(np.arange(length), (np.arange(len(values)) + 0.5) * STEP, values)


def voice_file(path):
    if not path.is_file() or path.is_symlink():
        raise ValueError(f"Expected a numbered WAV file: {path}")
    info = sf.info(path)
    if (info.format not in {"WAV", "WAVEX"} or not 1 <= info.channels <= 2
            or not 8000 <= info.samplerate <= 192000 or not 0 < info.duration <= 18):
        raise ValueError(f"Expected a mono or stereo WAV of at most 18 seconds: {path}")
    data, rate = sf.read(path, always_2d=True)
    y = np.mean(data, axis=1)
    if not np.isfinite(y).all() or not 0.001 <= np.max(np.abs(y)) <= 8:
        raise ValueError(f"Missing or invalid speech: {path}")
    divisor = math.gcd(rate, RATE)
    out = resample_poly(y, RATE // divisor, rate // divisor)
    return sosfilt(butter(2, 63, "highpass", fs=RATE, output="sos"), out)


def speech_bounds(y):
    rms = rms_blocks(y)
    active = np.flatnonzero(rms > max(1e-6, rms.max() * 0.0021))
    if not len(active):
        raise ValueError("The narration has no audible content.")
    return int(active[0] * STEP), int(min((active[-1] + 1) * STEP, len(y)))


def pause(y):
    rms = rms_blocks(y)
    hit = np.flatnonzero(rms > rms.max() * 0.008)
    if len(hit) < 2:
        return 0, 0
    k = int(np.argmax(np.diff(hit)))
    return int((hit[k] + 1) * STEP), int(hit[k + 1] * STEP)


def fit(y, span, index):
    first, last = speech_bounds(y)
    pad = round(RATE * 0.095)
    y = y[max(0, first - pad):last + pad]
    first, last = speech_bounds(y)
    over = last - first - span
    if over > 0:
        a, b = pause(y[first:last])
        # Retain at least 160 ms between words. Splice only near silence.
        skip = min(over + STEP * 4, b - a - STEP * 32)
        if skip > 0:
            edge = first + (a + b - skip) // 2
            fade = np.linspace(0, 1, STEP)
            mid = y[edge:edge + STEP] * (1 - fade) + y[edge + skip:edge + skip + STEP] * fade
            y = np.concatenate((y[:edge], mid, y[edge + skip + STEP:]))
            first, last = speech_bounds(y)
            print(f"Cue {index}: removed {skip / RATE:.3f}s from a pause.")
    if last - first > span:
        factor = (last - first) / (span - 5 * STEP)
        if factor > 1.08:
            raise ValueError(f"Speak cue {index} again or give it more time.")
        result = subprocess.run(
            ["ffmpeg", "-v", "error", "-filter_threads", "1", "-threads", "1",
             "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-i", "pipe:0",
             "-af", f"atempo={factor:.7f}", "-f", "f32le", "pipe:1"],
            input=np.pad(y, (0, pad)).astype("<f4").tobytes(), capture_output=True, check=True, timeout=30)
        y = np.frombuffer(result.stdout, dtype="<f4").astype(float)
        first, last = speech_bounds(y)
        print(f"Cue {index}: adjusted tempo by {factor:.3f}.")
    if last - first > span:
        raise ValueError(f"Timing still too tight for cue {index}.")
    return y, first, last


def dialogue(y, first, last):
    # Tame sibilance before leveling. Preserve pauses and sentence inflection.
    high = sosfilt(butter(2, 5180, "highpass", fs=RATE, output="sos"), y)
    bright = gaussian_filter1d(rms_blocks(high), 1.7)
    full = gaussian_filter1d(rms_blocks(y), 1.7)
    excess = np.clip((bright / (full + 0.004) - 0.32) * 0.68, 0, 0.34)
    y = y - high * interpolate(excess, len(y))
    energy = np.sqrt(gaussian_filter1d(rms_blocks(y) ** 2, 11))
    control = np.clip((0.086 / (energy + 0.01)) ** 0.37, 0.72, 1.24)
    y *= interpolate(control, len(y))
    y *= 0.124 / np.sqrt(np.mean(y[first:last] ** 2))
    return y


def wrap(text):
    lines = text.strip().splitlines()
    if len(lines) == 1 and len(lines[0]) > 42:
        words = lines[0].split()
        options = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1, len(words))]
        if options:
            lines = min(options, key=lambda pair: abs(len(pair[0]) - len(pair[1])))
    if not 1 <= len(lines) <= 2 or any(not 0 < len(line.strip()) <= 42 for line in lines):
        raise ValueError(f"Rebreak caption into at most two lines of 42 characters: {text!r}")
    return "\n".join(line.strip() for line in lines)


def captions(start, end, text, onset, offset, spoken):
    first = max(round(start * FPS), round((onset - 0.074) * FPS))
    last = min(round(end * FPS), round((offset + 0.283) * FPS))
    parts = text.split("|")
    times = [first, last]
    if len(parts) == 2:
        a, b = pause(spoken)
        if b - a < 16 * STEP:
            raise ValueError(f"Cannot find the pause in cue starting at {start}s.")
        boundary = round((onset + (a + 0.74 * (b - a)) / RATE) * FPS)
        times.insert(1, boundary)
    for i, part in enumerate(parts):
        if times[i + 1] - times[i] < 15:
            raise ValueError(f"Caption at {start}s is too brief.")
        yield {"from": times[i], "to": times[i + 1], "text": wrap(part)}


def record(cues, folder, prefix):
    voice = np.zeros(SIZE, dtype=np.float32)
    sidechain = np.zeros(SIZE // STEP, dtype=np.float32)
    subs = []
    for i, (start, end, text, *_) in enumerate(cues):
        file = folder / f"{prefix}{i}.wav"
        span = round((end - start) * RATE)
        line, first, last = fit(voice_file(file), span, i)
        line = dialogue(line, first, last)
        headroom = span - (last - first)
        pos = round(start * RATE) + min(round(0.18 * RATE), int(headroom * 0.22))
        stop = pos + last - first
        begin = max(0, pos - first)
        finish = min(SIZE, stop + len(line) - last)
        cut = line[first - (pos - begin):last + (finish - stop)]
        fade = min(STEP, pos - begin, finish - stop)
        if fade:
            cut[:fade] *= np.linspace(0, 1, fade)
            cut[-fade:] *= np.linspace(1, 0, fade)
        voice[begin:finish] += cut
        subs.extend(captions(start, end, text, pos / RATE, stop / RATE, line[first:last]))
        # Ride whole phrases. A soft pre-roll keeps the first consonant clear.
        a = max(0, pos // STEP - 63)
        b = min(len(sidechain), stop // STEP + 159)
        t = np.arange(a, b) * STEP
        ramp = np.minimum((t - pos) / (RATE * 0.247) + 1.23, (stop - t) / (RATE * 0.703) + 1.105)
        ride = 0.5 - 0.5 * np.cos(np.pi * np.clip(ramp, 0, 1))
        np.maximum(ride, sidechain[a:b], out=sidechain[a:b])
    return voice, sidechain, subs


def limit(y, ceiling):
    mono = np.abs(y) if y.ndim == 1 else np.max(np.abs(y), axis=1)
    peak = mono.reshape(-1, STEP).max(axis=1)
    target = np.minimum(1, ceiling / (maximum_filter1d(peak, 7) + 1e-8))
    for i in range(1, len(target)):
        target[i] = min(target[i], target[i - 1] * 0.957 + 0.043)
    gain = interpolate(gaussian_filter1d(target, 1.04), len(y))
    return y * (gain if y.ndim == 1 else gain[:, None])


def loudness(mix):
    result = subprocess.run(
        ["ffmpeg", "-v", "info", "-nostats", "-filter_threads", "1", "-threads", "1",
         "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0",
         "-af", "ebur128=peak=true", "-f", "null", "-"],
        input=mix.astype("<f4").tobytes(), capture_output=True, check=True, timeout=50)
    log = result.stderr.decode("utf-8", errors="replace").split("Summary:")[-1]
    integrated = re.search(r"I:\s+(-?[\d.]+) LUFS", log)
    peak = re.search(r"Peak:\s+(-?[\d.]+) dBFS", log)
    if not integrated or not peak:
        raise ValueError("FFmpeg did not report integrated loudness and true peak.")
    return float(integrated[1]), float(peak[1])


def mix_score(music, voice, sidechain):
    # Let the bell and pencil transients through without a level jump.
    t = np.arange(len(sidechain)) * STEP / RATE
    accents = np.zeros_like(t)
    clock = 64.5 + 0.35 * np.arange(7)
    grid = 68.6 + 0.25 * np.arange(7)
    for at in [2.4, *range(24, 31), *np.arange(48.5, 54, 1), *clock, *grid, 73, 75, 77, 80]:
        accents += np.exp(-0.5 * ((t - at) / 0.088) ** 2)
    duck = gaussian_filter1d(sidechain, 8.9)
    db = -3.1 - duck * (7.75 - 1.45 * accents)
    music *= interpolate(10 ** (db / 20), SIZE)[:, None]
    center = np.mean(music, axis=1)
    presence = sosfilt(butter(2, [710, 3440], "bandpass", fs=RATE, output="sos"), center)
    music -= (0.22 * presence * interpolate(duck, SIZE))[:, None]
    del center, presence
    narration = limit(voice, 0.66)
    bus = music + narration[:, None]
    level, _ = loudness(bus)
    scale = 10 ** ((-16.0 - level) / 20)
    mixed = limit(bus * scale, 0.678)
    level, peak = loudness(mixed)
    if not -16.5 <= level <= -15.5 or peak > -2:
        raise ValueError(f"Check the mix before release: {level:.1f} LUFS, {peak:.1f} dBTP.")
    print(f"Stereo program: {level:.1f} LUFS, {peak:.1f} dBTP.")
    return mixed, limit(narration * scale, 0.678)


def stamp(frame, decimal):
    ms = round(frame * 1000 / FPS)
    seconds, fraction = divmod(ms, 1000)
    return f"00:{seconds // 60:02d}:{seconds % 60:02d}{decimal}{fraction:03d}"


def sidecars(subs, folder):
    def save(name, data):
        with (folder / name).open("x", encoding="utf-8", newline="\n") as handle:
            handle.write(data)

    save("zero-cues.json", json.dumps(subs, ensure_ascii=False, indent=2) + "\n")
    for suffix, decimal in [("srt", ","), ("vtt", ".")]:
        lines = ["WEBVTT\n"] if suffix == "vtt" else []
        for i, entry in enumerate(subs, 1):
            if suffix == "srt":
                lines.append(str(i))
            lines.append(f"{stamp(entry['from'], decimal)} --> {stamp(entry['to'], decimal)}")
            lines.extend([html.escape(entry["text"], quote=False), ""])
        save("zero." + suffix, "\n".join(lines) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cues", type=Path)
    parser.add_argument("voices", type=Path)
    parser.add_argument("score", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--prefix", default="")
    args = parser.parse_args()
    if not re.fullmatch("[a-zA-Z0-9_-]*", args.prefix):
        parser.error("Use letters, numbers, underscores or hyphens for the filename prefix.")
    if args.destination.exists() or args.destination.is_symlink():
        parser.error("Choose a new destination directory.")
    info = sf.info(args.score)
    if (info.format not in {"WAV", "WAVEX"} or info.channels != 2
            or info.frames != SIZE or info.samplerate != RATE):
        parser.error("The music must be 104 s of stereo 48 kHz WAV.")
    music, _ = sf.read(args.score, dtype="float32")
    if not np.isfinite(music).all() or np.max(np.abs(music)) > 8:
        parser.error("The music has invalid samples.")
    voice, sidechain, subs = record(read_cues(args.cues), args.voices, args.prefix)
    mixed, clean = mix_score(music, voice, sidechain)
    args.destination.mkdir()
    for name, samples in [("zero.wav", mixed), ("zero-voice.wav", clean)]:
        with (args.destination / name).open("xb") as handle:
            sf.write(handle, samples, RATE, format="WAV", subtype="PCM_16")
    sidecars(subs, args.destination)
    print(f"Wrote {len(subs)} caption cues, a stereo mix and a mono voice stem.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as exc:
        sys.exit(f"Zero mix failed. {exc}")
