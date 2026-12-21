import {writeFileSync} from "node:fs";

export function instruments(frames) {
  if (!Number.isInteger(frames) || frames < 1 || frames > 1800) throw new RangeError("Expected 1 to 1800 frames at 30 fps");
  const rate = 48000;
  const samplesPerFrame = rate / 30;
  const length = frames * samplesPerFrame;
  const tracks = Array.from({length: 4}, () => [new Float64Array(length), new Float64Array(length)]);
  const [kit, music, touch, room] = tracks;
  let seed = 671190;
  const roll = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const noise = () => 2 * roll() - 1;
  const sin = value => Math.sin(Math.PI * 2 * value);
  const clamp = n => Math.max(0, Math.min(1, n));
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);
  const decay = (t, d) => Math.exp(-t * d);

  function play(bus, frame, seconds, level, pan, source, attack = 0.0006, release = 0.009) {
    const first = Math.round(frame * samplesPerFrame);
    const count = Math.min(length - first, Math.round(seconds * rate));
    if (first < 0 || count <= 0) throw new RangeError("Cue outside the film at " + frame);
    const left = level * Math.sqrt(1 - pan);
    const right = level * Math.sqrt(1 + pan);
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      const env = Math.min(1, t / attack, (count - i) / (rate * release));
      const signal = source(t, i / count, i) * env;
      bus[0][first + i] += signal * left;
      bus[1][first + i] += signal * right;
    }
  }

  function band() {
    let dark = 0;
    let bright = 0;
    return (low, high) => {
      const n = noise();
      dark += low * (n - dark);
      bright += high * (n - bright);
      return bright - dark;
    };
  }

  function kick(at, gain = 1) {
    const dusty = band();
    play(kit, at, 0.51, 0.48 * gain, 0, t => {
      const a = 49.4 * t + 2.06 * (1 - decay(t, 39)) + 0.984 * (1 - decay(t, 165));
      return Math.tanh(1.47 * sin(a)) * decay(t, 10.5) +
        0.62 * dusty(0.06, 0.54) * decay(t, 203) + 0.17 * sin(2.003 * a) * decay(t, 27);
    });
  }

  function snare(at, gain = 1) {
    const top = band();
    play(kit, at, 0.25, 0.27 * gain, -0.06, t => 1.02 * sin(182 * t + 0.77 * (1 - decay(t, 99))) * decay(t, 27)
      + 0.49 * sin(327.7 * t) * decay(t, 33) + top(0.025, 0.88) * decay(t, 22));
    for (const [offset, volume, speed, pan] of [[0.09, 0.097, 110, -0.29], [0.33, 0.103, 104, 0.33],
      [0.59, 0.125, 99, 0.05], [0.71, 0.193, 25, 0.23], [1.33, 0.083, 17, -0.35]]) {
      const hiss = band();
      play(kit, at + offset, 0.32, volume * gain, pan, t => hiss(0.09, 0.81) * decay(t, speed));
    }
  }

  function hat(at, gain, open = false, pan = -0.24) {
    const dust = band();
    let old = 0;
    play(kit, at, open ? 0.48 : 0.13, 0.115 * gain, pan, t => {
      const n = dust(0.37, 0.92) + 0.19 * sin(7153 * t + 0.62 * sin(3347 * t)) * sin(1123 * t);
      const x = n - old * 0.65;
      old = n;
      return x * decay(t, open ? 8.7 : 63);
    });
  }

  function shaker(at, gain, pan) {
    const s = band();
    play(kit, at, 0.102, gain * 0.096, pan, (t, p) => s(0.21, 0.97) * Math.sin(Math.PI * p) ** 1.3
      * (0.6 + 0.4 * sin(t * 67.7)));
  }

  function bass(at, key, frames, level = 1, slide = 0) {
    const freq = hz(key);
    const finger = band();
    play(music, at, frames / 30 + 0.05, 0.284 * level, 0, (t, p) => {
      const x = freq * t + 0.055 * (1 - decay(t, 78)) + (hz(key + slide) - freq) * (1 - decay(t, 31)) / 31;
      const body = sin(x) + 0.51 * decay(t, 5.7) * sin(2.004 * x) + 0.19 * decay(t, 11) * sin(3.01 * x)
        + 0.22 * decay(t, 18) * sin(5.014 * x);
      return (0.92 * Math.tanh(1.6 * body) + finger(0.053, 0.44) * 0.52 * decay(t, 86)) *
        decay(t, 2.1) * clamp((1 - p) * 4.9);
    }, 0.0024);
  }

  function keys(at, notes, frames, gain = 1, spread = 0.48) {
    notes.forEach((key, i) => {
      const freq = hz(key);
      const pan = spread * (2 * i / (notes.length - 1) - 1);
      const atNote = at + i * 0.117 + 0.05 * noise();
      const sec = frames / 30;
      const velocity = (0.93 + noise() * 0.07) * (i === notes.length - 1 ? 1.11 : 1);
      play(music, Math.max(0, atNote), sec, velocity * gain * 0.070, pan, (t, p) => {
        const x = t * freq + 0.019 * sin(4.2 * t) + 0.012 * sin(1.19 * t);
        const bell = 0.15 * decay(t, 11) * sin(3.006 * x) + 0.045 * decay(t, 6) * sin(2 * x);
        return (sin(x + bell) + 0.34 * sin(2.003 * x) * decay(t, 3) +
          0.12 * sin(4.03 * x) * decay(t, 7)) * decay(t, 1.95) * clamp((1 - p) * 5);
      }, 0.005, 0.038);
      play(music, Math.max(0, atNote + 0.45), sec + 0.17, gain * 0.030, -pan, (t, p) =>
        sin(t * freq * 1.002 + 0.017 * sin(4.13 * t)) * decay(t, 2.66) * clamp((1 - p) * 3), 0.013, 0.06);
    });
  }

  function string(at, key, frames, gain, pan, mute = false) {
    const freq = hz(key);
    const n = Math.round(rate / freq - 0.5);
    const excitation = new Float64Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      prev += 0.58 * (noise() - prev);
      excitation[i] = prev + 0.29 * sin(i / n);
    }
    const ring = new Float64Array(n);
    for (let i = 0; i < n; i++) ring[i] = excitation[i] - excitation[(i + Math.round(n * 0.33)) % n];
    let smoothed = 0;
    play(music, at, frames / 30, gain * 0.142, pan, (t, p, index) => {
      const i = index % n;
      const a = ring[i];
      ring[i] = (a + ring[(i + 1) % n]) * (mute ? 0.444 : 0.4948);
      smoothed += (a - smoothed) * 0.095;
      return (a * 0.69 + smoothed * 0.66) * clamp((1 - p) * 4.4);
    });
  }

  function hook(at, note, frames, gain, bend = 0) {
    const f = hz(note);
    const sec = frames / 30;
    for (const [dt, pan, volume] of [[0, 0.21, 1], [5.99, -0.5, 0.196], [12.1, 0.52, 0.083]]) {
      play(music, at + dt, sec, gain * 0.113 * volume, pan, (t, p) => {
        const phase = t * f + (hz(note + bend) - f) * (1 - decay(t, 25)) / 25 + 0.056 * sin(5.2 * t) * clamp(t * 7);
        return Math.tanh(1.3 * (sin(phase + 0.056 * sin(phase * 2.02) * decay(t, 4)) +
          0.42 * sin(phase * 1.996) * decay(t, 6.3) + 0.17 * sin(phase * 2.994) * decay(t, 7.1))) *
          decay(t, 2.18) * clamp((1 - p) * 3.8);
      }, 0.008, 0.04);
    }
  }

  function contact(at, strength = 1, pan = 0, tune = 1) {
    const sand = band();
    const r = tune * (1 + noise() * 0.07);
    play(touch, at, 0.095, 0.22 * strength, pan, t => {
      const x = r * t;
      return 0.61 * sin(524 * x + 0.053 * sin(2203 * x)) * decay(t, 109)
        + 0.41 * sin(1706 * x) * decay(t, 145) + sand(0.042, 0.87) * 0.81 * decay(t, 154)
        + 0.64 * sin(209 * x) * decay(t, 65);
    }, 0.00021);
  }

  function drop(at, low, high, gain, pan = 0) {
    const t0 = Math.sqrt(high / low) * 23;
    play(touch, at, 0.17, 0.221 * gain, pan, t => {
      const x = high * t + (low - high) * (1 - decay(t, t0)) / t0;
      return (sin(x) + 0.15 * sin(1.994 * x)) * decay(t, 39) * clamp(t * 430);
    });
    contact(at + 0.36, gain * 0.48, pan, 0.84);
  }

  function slide(at, frames, strength, pan, reverse = false) {
    const s = band();
    let hp = 0;
    const sec = frames / 30;
    play(touch, at, sec, 0.101 * strength, pan, (t, p) => {
      const u = reverse ? 1 - p : p;
      const air = s(0.0028 + 0.016 * u * u, 0.032 + 0.226 * u ** 2);
      hp += (air - hp) * 0.08;
      return (air + hp) * Math.sin(Math.PI * u ** 1.56) ** 2 * (0.85 + 0.15 * sin(11 * t));
    });
  }

  function type(strokes, phrase, position) {
    strokes.forEach((at, i) => {
      const pan = position + noise() * 0.14;
      const down = phrase[i] === " ";
      const weight = 0.86 + 0.28 * noise() + (down ? 0.13 : 0);
      const cap = (press, load, pitch) => {
        const dust = band();
        const resonance = (down ? 0.77 : 1) * (1 + noise() * 0.06) * pitch;
        const s = 1.35 + roll();
        play(touch, press, 0.062, 0.168 * load, pan, t => {
          const u = t * resonance;
          const ring = sin(274 * u) + 0.53 * sin(667 * u) + 0.32 * sin(2196 * u);
          return dust(0.061, 0.72) * (1.22 * decay(t, 236) + 0.33 * decay(t, 83)) +
            ring * 0.38 * decay(t, 182) + 0.24 * sin(u * 1739 + s * sin(u * 687)) * decay(t, 196);
        }, 0.00019);
      };
      cap(at, weight, 0.96 + 0.17 * noise());
      cap(at + 0.35 + roll() * 0.08, weight * 0.37, 0.79);
      cap(at + 1.27 + 0.29 * noise(), weight * 0.31, 1.56);
    });
  }

  function chime(at, pitch, gain, pan) {
    for (const [h, volume, speed] of [[1, 1, 4.1], [2.713, 0.3, 9], [5.371, 0.19, 24], [8.913, 0.11, 43]]) {
      play(touch, at, 1, 0.104 * gain * volume, pan, t => sin(t * h * pitch) * decay(t, speed));
    }
  }

  function ambience(side) {
    const taps = [1493, 2087, 2777, 3623, 4259, 5167].map((delay, j) => ({
      line: new Float32Array(delay + side * (71 + j * 19)), state: 0,
    }));
    return (signal, i) => {
      let wet = 0;
      for (const tap of taps) {
        const k = i % tap.line.length;
        const previous = tap.line[k];
        tap.state += (previous - tap.state) * 0.29;
        tap.line[k] = signal + tap.state * 0.57;
        wet += previous;
      }
      return wet;
    };
  }

  function save(target) {
    const wav = Buffer.alloc(length * 4 + 44);
    wav.write("RIFF");
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(2, 22);
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate * 4, 28);
    wav.writeUInt16LE(4, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(wav.length - 44, 40);
    let peak = 0;
    for (let ch = 0; ch < 2; ch++) {
      const space = ambience(ch);
      let dc = 0;
      for (let i = 0; i < length; i++) {
        const musical = music[ch][i];
        const fx = touch[ch][i];
        const wet = space(musical * 0.047 + kit[ch][i] * 0.015 + fx * 0.038 + room[ch][i] * 0.088, i);
        const raw = musical + kit[ch][i] + fx * 1.18 + room[ch][i] + wet;
        dc += (raw - dc) * 0.0025;
        const fade = clamp((length - i - rate * 0.61) / (rate * 1.63));
        const sample = Math.round(27700 * Math.tanh((raw - dc) * 1.27) * fade);
        if (!Number.isFinite(sample) || Math.abs(sample) > 32767) throw new Error("Unusable sample at " + i);
        wav.writeInt16LE(sample, 44 + 4 * i + ch * 2);
        peak = Math.max(peak, Math.abs(sample));
      }
    }
    writeFileSync(target, wav, {flag: "wx"});
    process.stdout.write(`${length} samples per channel, peak ${(20 * Math.log10(peak / 32768)).toFixed(2)} dBFS\n`);
  }

  return {play, touch, room, band, roll, noise, sin, clamp, hz, decay, kick, snare, hat, shaker, bass, keys, string, hook,
    contact, drop, slide, type, chime, save};
}
