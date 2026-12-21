import {lstatSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";
import {action as cue, brief, duration, fps, keys, repeats} from "./PressTime.ts";

const rate = 48000;
const perFrame = rate / fps;
const length = duration * perFrame;
const pi = Math.PI;
const sine = x => Math.sin(2 * pi * x);
const decay = (t, k) => Math.exp(-t * k);
const clamp = n => Math.max(0, Math.min(1, n));

function check(value, reason) {
  if (!value) throw new Error(reason);
}

function sourceFile(path) {
  const info = statSync(path);
  check(info.isFile() && info.size === 44 + 4 * length, "Use the 24-second PCM WAV from groove.mjs.");
  const file = readFileSync(path);
  const label = (offset, text) => file.toString("latin1", offset, offset + text.length) === text;
  const u32 = n => file.readUInt32LE(n);
  const u16 = n => file.readUInt16LE(n);
  check(label(0, "RIFF") && u32(4) === file.length - 8 && label(8, "WAVEfmt ") && u32(16) === 16 &&
    u16(20) === 1 && u16(22) === 2 && u32(24) === rate && u32(28) === 4 * rate &&
    u16(32) === 4 && u16(34) === 16 && label(36, "data") && u32(40) === length * 4,
  "Expected stereo 48 kHz, signed 16-bit PCM with the header from groove.mjs.");
  return file;
}

function envelope(wave) {
  const bins = 432;
  const step = length / bins;
  const peaks = Array.from({length: bins}, (_, i) => {
    let peak = 0;
    const end = Math.floor((i + 1) * step);
    for (let j = Math.floor(i * step); j < end; j += 2) {
      peak = Math.max(peak, Math.abs(wave.readInt16LE(44 + 4 * j)));
    }
    return peak;
  });
  const high = Math.max(...peaks);
  check(high > 0, "The source music is silent on the left.");
  return peaks.map(peak => (peak / high) ** 0.76);
}

// Scene-local seeds keep revisions to one material from changing the others.
function texture(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648) - 1;
}

function fiber(seed) {
  const noise = texture(seed);
  let high = 0;
  let low = 0;
  return (a, b) => {
    const n = noise();
    high += b * (n - high);
    low += a * (n - low);
    return high - low;
  };
}

function score() {
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  function play(frame, seconds, level, pan, sample, attack = 0.00015, release = 0.003) {
    const start = Math.round(frame * perFrame);
    const count = Math.round(seconds * rate);
    check(start >= 0 && count > 0 && start + count + Math.ceil(19 * Math.abs(pan)) <= length, "Sound outside the timeline at " + frame);
    const a = Math.sqrt(1 - pan) * level;
    const b = Math.sqrt(1 + pan) * level;
    const offset = Math.round(19 * pan);
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      const env = Math.min(1, t / attack, (count - i) / (rate * release));
      const value = sample(t, i / count) * env;
      left[start + i + Math.max(0, offset)] += value * a;
      right[start + i - Math.min(0, offset)] += value * b;
    }
  }

  function strike(frame, pitch, gain, pan, tightness = 1) {
    const grit = fiber(901 + Math.round(frame * 1800));
    const rattle = fiber(937 + Math.round(pitch * 131));
    play(frame, 0.165 / tightness, gain, pan, t => {
      const p = pitch * t + 0.048 * (1 - decay(t, 379));
      const a = t * tightness;
      const wood = 0.68 * sine(p) * decay(a, 57) + 0.52 * sine(1.632 * p) * decay(a, 90);
      const edge = 0.44 * sine(3.89 * p) * decay(a, 168) + 0.27 * sine(6.73 * p) * decay(a, 230);
      const skin = grit(0.052, 0.44) * 2.9 * decay(a, 273) + rattle(0.33, 0.9) * 1.08 * decay(a, 439);
      return Math.tanh(wood + edge + skin);
    });
  }

  function tick(frame, seed, gain, pan, tightness) {
    const random = texture(seed);
    const tip = fiber(seed + 47);
    const stem = fiber(seed + 77);
    const pitch = 1 + random() * 0.112;
    const phase = random() / 2;
    play(frame, 0.041 / tightness, gain, pan, t => {
      const a = t * tightness;
      const p = pitch * t;
      const rim = sine(1149 * p + phase) * 0.49 + sine(1564 * p - phase) * 0.43 + sine(2171 * p) * 0.29;
      const point = sine(3727 * p) * 0.52 + sine(4301 * p + phase) * 0.37 + sine(2854 * p) * 0.29;
      const click = 2.26 * tip(0.16, 0.88) * decay(a, 1236) + 1.84 * stem(0.047, 0.39) * decay(a, 436);
      return Math.tanh(click + rim * decay(a, 467) + point * decay(a, 883));
    }, 0.000057);
  }

  function button(frame, pitch, gain, pan) {
    tick(frame, 1034 + frame, gain * 0.83, pan, 0.72);
    strike(frame + 0.17, pitch, gain, pan, 0.83);
    strike(frame + 1.11, pitch * 2.58, gain * 0.47, pan, 1.84);
    tick(frame + 1.34, 1071 + frame, gain * 0.53, pan, 0.88);
  }

  function keyboard() {
    const random = texture(7571);
    check(keys.length === brief.length, "The typed phrase and its keystrokes differ.");
    const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm,."];
    keys.forEach((frame, i) => {
      const letter = brief[i].toLowerCase();
      const space = letter === " ";
      const row = rows.find(r => r.includes(letter));
      const position = row ? (row.indexOf(letter) + 0.5) / row.length - 0.5 : 0;
      const pan = position * 0.64 + random() * 0.022;
      const stress = space || !i || brief[i - 1] === " " || i === keys.length - 1;
      const gain = (stress ? 0.198 : 0.148) * (1 + 0.23 * random());
      const pitch = space ? 282 : 493 + 105 * position + 33 * random();
      const switchNoise = fiber(8532 + i * 719);
      play(frame, 0.029, 0.52 * gain, pan, t => switchNoise(0.077, 0.76) * decay(t, 149));
      tick(frame + 0.046 * random(), 52869 + i * 551, gain * 1.13, pan, 0.86 + random() * 0.18);
      strike(frame + 0.094 + 0.05 * random(), pitch, gain * 0.67, pan, 2.55 + 0.28 * random());
      strike(frame + 0.19, space ? 176 : 219, gain * (space ? 0.65 : 0.31), pan / 3, 1.07);
      const up = frame + (space ? 1.81 : 1.31) + random() * 0.47;
      tick(up, 4514 + i * 327, gain * 0.6, pan, 1.75 + 0.22 * random());
      if (stress) strike(up + 0.122, 1745, gain * 0.25, pan, 3.7);
    });
  }

  function rush(start, end, peak, gain, pan, width, depth = 1) {
    const seconds = (end - start) / fps;
    const center = (peak - start) / (end - start);
    for (const side of [-1, 1]) {
      const cloth = fiber(1707 + Math.round(start * 103) + side);
      const body = fiber(31206 + Math.round(end * 98) + side);
      play(start, seconds, gain, side * width, (t, p) => {
        const u = p < center ? p / center : (1 - p) / (1 - center);
        const weight = Math.sin(pi * 0.5 * u) ** 2.82;
        const pressure = 1 + 0.19 * sine(t * 5.41 + side) + 0.12 * sine(t * 27.68 + side / 4);
        const level = weight * pressure * (0.76 + side * pan * (p - center));
        return level * (cloth(0.048, 0.11 + weight * 0.24) * 0.72 + body(0.005, 0.026 + 0.041 * u) * 2.01 * depth);
      });
    }
  }

  function vinyl(start, end, level, spinning) {
    const noise = texture(spinning ? 1949 : 71791);
    const seconds = (end - start) / fps;
    const brush = fiber(48261);
    const air = fiber(398084);
    const surface = (t, p) => {
      const proximity = spinning ? 1.34 - p : 1;
      const pulse = 0.74 + 0.26 * sine(0.75 * t + 0.22);
      return pulse * proximity * (2.7 * brush(0.0043, 0.046) + air(0.09, 0.75) * 0.41);
    };
    play(start, seconds, level, -0.14, surface, spinning ? 0.013 : 0.001, 0.115);
    const flecks = Math.round(seconds * (spinning ? 71 : 162));
    for (let i = 0; i < flecks; i++) {
      const p = (noise() + 1) * 0.5;
      const amplitude = (0.064 + ((noise() + 1) * 0.5) ** 8) * (spinning ? 1 - p : 1);
      const rate = 600 + 1500 * (noise() + 1);
      const fade = 1278 + 804 * noise();
      play(start + p * (end - start - 0.48), 0.012, level * 1.29 * amplitude, noise() * 0.67,
        t => (sine(t * rate) + noise() * 0.74) * decay(t, fade), 0.000034);
    }
  }

  function leaf(frame, level, pan, seed, seconds) {
    const edge = fiber(seed);
    const pulp = fiber(seed + 2178);
    const pitch = 285 + (seed % 283);
    play(frame, seconds, level, pan, (t, p) => {
      const curl = Math.sin(pi * p);
      const flap = 0.56 + 0.44 * sine(p * 1.54 + 0.128);
      const bend = 0.23 * sine(t * pitch * (1 - 0.39 * p)) * decay(t, 74);
      return (edge(0.12, 0.74) * 0.74 + pulp(0.027, 0.24) * 1.79 + bend) * (0.41 * curl + 0.6 * flap);
    }, 0.0019, seconds * 0.41);
  }

  function shutters() {
    const random = texture(11912);
    rush(cue.fold - 4, cue.fold + 36, cue.fold + 14, 0.107, 1.08, 0.62, 0.73);
    for (let i = 0; i < 22; i++) {
      const pan = (i / 21 - 0.5) * 1.36;
      const strength = (1 + random() * 0.34) * (i % 4 ? 0.87 : 1.2);
      const edge = cue.fold + 6.5 + 0.83 * i;
      leaf(edge - 1.53, 0.129 * strength, pan, 8714 + 161 * i, 0.082 + 0.014 * random());
      strike(edge, 387 + 107 * random(), 0.113 * strength, pan, 2.23);
      leaf(edge + 9.87, 0.111 * strength, pan, 6314 + 201 * i, 0.038);
    }
    strike(cue.fold + 34.87, 192, 0.142, 0.49);
  }

  function slider() {
    const random = texture(11);
    button(cue.grab, 261, 0.17, 0.14);
    let previous = repeats(cue.grab);
    for (let f = cue.grab + 1; f <= cue.release; f++) {
      const value = repeats(f);
      const p = (f - cue.grab) / (cue.release - cue.grab);
      for (let n = previous + 1; n <= value; n++) {
        const at = f + (n - previous - 1) / (value - previous);
        const pan = 0.14 + p * 0.32;
        const gain = (0.17 + 0.032 * random()) * (n % 4 ? 0.87 : 1.09);
        tick(at, 11891 + n * 562, gain * 1.15, pan, 1.12);
        tick(at + 0.093, 36577 + n * 99, gain * 0.45, pan, 1.8);
        strike(at + 0.048, 483 + 81 * random(), gain * 0.55, pan, 3.67);
      }
      previous = value;
    }
    strike(cue.release, 274, 0.174, 0.42, 1.22);
    strike(cue.release + 0.388, 1301, 0.132, 0.44, 2.14);
  }

  function sleeve() {
    const start = cue.play + 10;
    const end = cue.contact - 5;
    const random = texture(8941);
    for (const side of [-1, 1]) {
      const paper = fiber(3873 + side);
      const ridges = fiber(81957 + side);
      const tip = fiber(46821 + side);
      play(start, (end - start) / fps, 0.131, 0.63 * side, (t, p) => {
        const speed = Math.sin(pi * p) ** 1.54;
        const groove = (0.68 + 0.32 * sine(102 * t * (0.51 + 0.8 * p))) * (0.82 + 0.18 * sine(16.2 * t));
        const grains = paper(0.024, 0.208) * 1.7 + ridges(0.115, 0.78) * (0.22 + 0.57 * groove);
        const friction = tip(0.0037, 0.067 + 0.064 * speed) * 1.24;
        return speed * (grains + friction) * (0.61 + (p - 0.5) * side * 0.84);
      });
    }
    for (let i = 0; i < 13; i++) {
      const p = (i + 0.28 * random()) / 13;
      leaf(start + p * (end - start), 0.024 + 0.019 * random(), p - 0.5, 54087 + i * 127, 0.05);
    }
    leaf(end - 1.54, 0.192, 0.31, 7215, 0.092);
    strike(end, 298, 0.134, 0.46, 1.35);
  }

  function needle() {
    strike(cue.contact, 2363, 0.34, 0.18, 1.49);
    strike(cue.contact + 0.103, 121, 0.3, 0, 0.92);
    strike(cue.contact + 0.67, 916, 0.208, 0.08, 1.58);
    strike(cue.contact + 1.29, 1282, 0.106, 0.03, 2.33);
    vinyl(cue.contact, cue.break - 2, 0.062, false);
  }

  vinyl(0, cue.attach - 3, 0.078, true);
  rush(0, cue.attach, 13, 0.105, -1.31, 0.58);
  button(cue.attach, 209, 0.232, -0.32);
  keyboard();
  button(cue.send, 212, 0.31, 0.36);
  rush(cue.send + 2, cue.cut - 0.3, cue.cut - 6, 0.167, 0.78, 0.62);
  play(cue.send + 2, (cue.cut - cue.send - 2) / fps, 0.126, 0.03, (t, p) => {
    const bend = 1 - decay(t, 14);
    return (sine(92.5 * t + 5.2 * bend) + 0.44 * sine(185 * t + 0.5 * sine(8 * t)))
      * Math.sin(pi * p) * decay(t, 3.47);
  });
  for (let i = 0; i < 4; i++) {
    leaf(cue.cut - 10.65 + 1.43 * i, 0.126, (i - 1.5) * 0.29, 46748 + 131 * i, 0.061);
  }
  strike(cue.cut, 148, 0.284, 0, 0.72);
  strike(cue.cut + 0.147, 583, 0.262, -0.12);
  shutters();
  rush(cue.open - 6, cue.open + 23, cue.open + 10, 0.094, -0.89, 0.53, 0.95);
  button(cue.select, 347, 0.237, 0.043);
  leaf(cue.select + 0.5, 0.117, 0.36, 1698, 0.136);
  slider();
  button(cue.play, 203, 0.305, 0.34);
  sleeve();
  needle();

  rush(cue.break - 17, cue.break + 17, cue.break, 0.179, -1.04, 0.71, 1.41);
  rush(cue.break - 3, cue.break + 25, cue.break + 8, 0.071, 1.17, 0.59, 0.66);
  rush(cue.snap - 16, cue.snap, cue.snap - 3, 0.107, 0.45, 0.38, 1.17);
  strike(cue.snap, 99, 0.346, 0, 0.51);
  strike(cue.snap + 0.166, 301, 0.26, -0.11);
  for (const [j, d] of [0.38, 0.73, 1.21, 2.15, 2.91].entries()) {
    strike(cue.snap + d, 484 + 57 * j, 0.163 * decay(j, 0.42), 0.32 * sine(j / 3), 1.58);
  }

  rush(cue.surge - 3, cue.surge + 37, cue.surge + 11, 0.113, 1.04, 0.57, 0.85);
  const random = texture(3452);
  for (let i = 0; i < 27; i++) {
    const p = i / 27;
    const at = cue.surge + 32 * p ** 1.62 + 0.17 * random();
    const pan = 0.7 * sine(1.6 * p - 0.36);
    leaf(at, (0.144 + 0.05 * random()) * (1 - 0.83 * p), pan, 74871 + 37 * i, 0.12 + random() * 0.04);
  }

  leaf(cue.tag - 6, 0.092, -0.12, 6908, 0.094);
  strike(cue.tag - 4.98, 374, 0.14, -0.12, 1.19);
  strike(cue.tag - 2.42, 558, 0.13, 0.11, 1.29);
  strike(cue.tag, 185, 0.18, 0, 0.9);
  strike(cue.tag + 0.19, 828, 0.123, 0.08, 1.28);
  return [left, right];
}

function master(dry, tracks) {
  const result = Buffer.alloc(dry.length);
  dry.copy(result, 0, 0, 44);
  const space = [0, 0];
  const mix = [0, 0];
  for (let i = 0; i < length; i++) {
    const f = i / perFrame;
    const typing = clamp((f - keys[0] + 2) / 2) * clamp((keys.at(-1) + 2 - f) / 2);
    const body = clamp((f - 21) / 9) * clamp((cue.cut - f) / 5);
    const music = 1.044 - 0.18 * typing - 0.042 * body;
    for (let side = 0; side < 2; side++) {
      const direct = tracks[side];
      const cross = tracks[1 - side];
      const room = (direct[i - 321 - side * 88] ?? 0) * 0.084 +
        (cross[i - 612 + side * 41] ?? 0) * 0.076 - (direct[i - 976 - side * 113] ?? 0) * 0.046;
      space[side] += 0.42 * (room - space[side]);
      const sample = dry.readInt16LE(44 + 4 * i + side * 2) / 32768;
      mix[side] = sample * music + direct[i] + space[side];
    }
    const peak = Math.max(Math.abs(mix[0]), Math.abs(mix[1]));
    const gain = peak > 0.58 ? (0.58 + 0.116 * Math.tanh((peak - 0.58) / 0.116)) / peak : 1;
    for (let side = 0; side < 2; side++) {
      const value = Math.round(mix[side] * gain * 32767);
      check(Number.isFinite(value), "Invalid mix at sample " + i);
      result.writeInt16LE(value, 44 + 4 * i + side * 2);
    }
  }
  return result;
}

try {
  const args = process.argv.slice(2);
  check(args.length === 3 && args.every((path, i) => extname(path).toLowerCase() === (i === 2 ? ".json" : ".wav")),
    "Usage: node press-sound.mjs INPUT.wav NEW_OUTPUT.wav NEW_PEAKS.json");
  const [input, audio, peaks] = args.map(path => resolve(path));
  for (const target of [audio, peaks]) {
    check(!lstatSync(target, {throwIfNoEntry: false}) && statSync(dirname(target)).isDirectory(),
      "Choose two new output files in existing folders.");
  }
  const dry = sourceFile(input);
  const data = envelope(dry);
  const wave = master(dry, score());
  writeFileSync(audio, wave, {flag: "wx"});
  writeFileSync(peaks, JSON.stringify(data) + "\n", {flag: "wx"});
  process.stdout.write(duration + " frames with stereo sound and " + data.length + " music peaks.\n");
} catch (error) {
  process.stderr.write("Press mix failed. " + error.message + "\n");
  process.exitCode = 1;
}
