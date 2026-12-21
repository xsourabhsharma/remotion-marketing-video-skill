import {mkdirSync, writeFileSync} from "node:fs";
import {join} from "node:path";

const rate = 48000;
const sine = (cycles) => Math.sin(2 * Math.PI * cycles);
const decay = (seconds, speed) => Math.exp(-seconds * speed);
const clamp = (x) => Math.min(1, Math.max(0, x));
const folder = process.argv[2];
if (!folder || process.argv.length !== 3) {
  process.stderr.write("Usage: node score.mjs <new directory inside your project's public folder>\n");
  process.exit(2);
}
mkdirSync(folder);

function track(name, seconds, compose) {
  const length = seconds * rate;
  const channels = [new Float64Array(length), new Float64Array(length)];
  let seed = 175;
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const voice = (start, duration, gain, pan, sample) => {
    const from = Math.round(start * rate);
    const count = Math.min(length - from, Math.round(duration * rate));
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      const signal = gain * sample(t, t / duration) * clamp(i / 65) * clamp((count - i) / 300);
      channels[0][from + i] += signal * (1 - pan * 0.57);
      channels[1][from + i] += signal * (1 + pan * 0.57);
    }
  };
  const tone = (start, frequency, gain, duration, pan = 0) => {
    voice(start, duration, gain, pan, (t, p) =>
      (sine(t * frequency) + 0.29 * sine(t * frequency * 2.003) + 0.16 * sine(t * frequency * 3.98)) *
      decay(p, 5) * clamp(t * 250));
  };
  const impact = (start, frequency, gain) => {
    voice(start, 0.7, gain, 0, (t) => sine(t * frequency + 2.85 * (1 - decay(t, 40))) * decay(t, 10));
    voice(start, 0.048, gain * 0.19, 0, (t) => noise() * decay(t, 135));
  };
  const sweep = (start, duration, gain, pan = 0) => {
    let filtered = 0;
    voice(start, duration, gain, pan, (_, p) => {
      filtered += (noise() - filtered) * (0.015 + p * p * 0.17);
      return filtered * Math.sin(Math.PI * p ** 2) ** 2;
    });
  };
  compose({voice, tone, impact, sweep, noise});
  const gain = 10 ** (({umbra: -1, offset: 1, pausecut: 3.5, reel: 0, reply: 0}[name]) / 20);
  const wav = Buffer.alloc(length * 4 + 44);
  wav.write("RIFF", 0);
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
  wav.writeUInt32LE(length * 4, 40);
  for (let i = 0; i < length; i++) {
    const end = clamp((length - i) / (rate * 0.32));
    channels.forEach((ch, index) => {
      const sample = Math.round(26000 * Math.tanh(ch[i] * 1.3) * gain * end);
      if (!Number.isFinite(sample) || Math.abs(sample) > 32767) throw new Error("Invalid mix for " + name);
      wav.writeInt16LE(sample, 44 + 4 * i + 2 * index);
    });
  }
  writeFileSync(join(folder, name + ".wav"), wav, {flag: "wx"});
}

track("umbra", 9, ({voice, tone, sweep, impact}) => {
  [55, 82.41, 110, 110.32, 164.81, 220.02, 261.63, 329.63].forEach((f, i) => {
    voice(0, 9, 0.17 / (1 + i * 0.32), (i % 2 ? 1 : -1) * 0.66, (t) =>
      sine(f * t + 0.11 * sine(t * 0.28)) * clamp(t * 1.1) *
      (0.4 + 0.6 * Math.exp(-((t - 3.25) ** 2) / 1.7)) * (1 - 0.72 * clamp(t - 4.3)));
  });
  sweep(0, 4.45, 0.36, -0.4);
  sweep(0.35, 4.2, 0.27, 0.5);
  impact(3.58, 45, 0.55);
  voice(3.58, 4.8, 0.32, 0, (t) => sine(36.7 * t + 9 * (1 - decay(t, 2))) * decay(t, 0.88));
  [220, 329.63, 493.88, 659.25, 987.77].forEach((f, i) => {
    tone(5.63 + i * 0.09, f, 0.11 / (i + 1), 3.25, 0.25 * i - 0.5);
    tone(5.89 + i * 0.09, f * 1.002, 0.044 / (i + 1), 3, 0.5 - 0.25 * i);
  });
});

track("offset", 8, ({voice, impact, tone, sweep, noise}) => {
  for (let beat = 0; beat < 16; beat++) {
    const t = beat / 2;
    if (beat < 14 && beat !== 11) {
      impact(t, beat % 4 === 3 ? 73.42 : 55, 0.48);
      tone(t, [110, 110, 164.81, 130.81][beat % 4], 0.18, 0.35);
    }
    if (beat % 2 && beat < 13) voice(t, 0.22, 0.2, 0.1, (x) => noise() * decay(x, 33));
    if (beat < 13) voice(t + 0.25, 0.07, 0.13, (beat % 2 ? -1 : 1) * 0.55, (x) => noise() * decay(x, 70));
  }
  for (const start of [1.13, 2.14, 4.02, 5.53]) sweep(start, 0.53, 0.37);
  [440, 554.37, 659.25].forEach((f, i) => tone(6.5 + 0.0625 * i, f, 0.12, 1.4, i * 0.6 - 0.6));
});

track("pausecut", 8, ({tone, impact, sweep}) => {
  const phrase = (start) => {
    [349.23, 440, 523.25].forEach((f, i) => tone(start + i * 0.12, f, 0.21, 0.62, -0.35));
  };
  phrase(0.12);
  tone(1.46, 1200, 0.06, 0.18);
  impact(2, 114, 0.34);
  sweep(2.06, 1.17, 0.37, 0.24);
  impact(3.1, 82, 0.36);
  phrase(3.64);
  [659.25, 587.33, 523.25].forEach((f, i) => tone(4.43 + i * 0.13, f, 0.18, 1.15, 0.35));
  sweep(5.5, 0.68, 0.36);
  [174.61, 261.63, 349.23, 440].forEach((f, i) => tone(6 + i * 0.043, f, 0.14, 1.9, i / 3 - 0.5));
});

track("reel", 16, ({voice, impact, tone, sweep, noise}) => {
  [55, 110.25, 164.81, 220].forEach((f, i) => {
    voice(0, 4.52, 0.175 / (1 + 0.3 * i), 0.4 * (i - 1.5), (t, p) =>
      sine(t * f + 0.24 * sine(t * 0.34)) * clamp(t + 0.13) * clamp((1 - p) * 6));
  });
  impact(0, 48, 0.37);
  sweep(0.04, 3.35, 0.36);
  for (let i = 0; i < 16; i++) {
    const beat = 4 + i * 0.5;
    const note = [110, 130.81, 164.81, 196][Math.floor(i / 4)];
    impact(beat, 55, i < 8 ? 0.52 : 0.33);
    tone(beat, note, 0.215, 0.46);
    if (i % 2) voice(beat, 0.16, 0.17, 0.1, (t) => noise() * decay(t, 29));
    if (i < 14) {
      tone(beat + 0.25, note * (i % 3 ? 4 : 6), 0.055, 0.36, 0.58 * (i % 2 ? 1 : -1));
      voice(beat + 0.25, 0.06, 0.11, -0.35, (t) => noise() * decay(t, 74));
    }
  }
  for (const start of [3.23, 5.28, 7.28, 9.23, 11.24]) sweep(start, 0.9, 0.42);
  impact(12, 43, 0.51);
  [110, 164.81, 261.63, 329.63, 493.88].forEach((f, i) =>
    tone(12.08 + 0.094 * i, f, 0.16 / (1 + i * 0.3), 3.8, 0.3 * i - 0.6));
});

track("reply", 14, ({voice, tone, noise}) => {
  for (const side of [-0.84, 0.84]) {
    let deep = 0;
    let spray = 0;
    voice(0, 14, 0.35, side, (t) => {
      const n = noise();
      const swell = (0.5 + 0.5 * sine(t * 0.23 + side * 0.2)) ** 1.8;
      deep += (n - deep) * 0.018;
      spray += (n - spray) * (0.11 + 0.2 * swell);
      return (deep * 1.6 + spray * 0.25) * (0.18 + 0.42 * swell) * clamp(t * 3);
    });
  }

  const horn = (when, f, gain, length, pan) => {
    voice(when, length, gain, pan, (t, p) => {
      const phase = t * f - 0.17 * (1 - decay(t, 35)) + 0.014 * sine(t * 4.5);
      const sound = sine(phase) + 0.36 * sine(phase * 2) + 0.22 * sine(phase * 3.002)
        + 0.11 * sine(phase * 4) + 0.038 * sine(phase * 7.003);
      return sound * clamp(t * 12) * clamp((1 - p) * 3) * (0.75 + 0.25 * decay(t, 4));
    });
    voice(when + 0.21, 2, gain * 0.21, -pan, (t, p) =>
      (sine(t * f * 1.001) + 0.18 * sine(t * f * 2)) * clamp(t * 6) * decay(p, 4));
  };
  const bell = (when, f, gain, length, pan) => {
    for (const [ratio, level, tail] of [[1, 1, 4], [1.002, 0.36, 4.9], [2.01, 0.23, 8],
      [3.98, 0.125, 9], [5.45, 0.075, 19], [7.2, 0.04, 21]]) {
      voice(when, length, gain * level, pan, (t, p) => sine(f * ratio * t) * clamp(t * 89) * decay(p, tail));
    }
  };
  [146.83, 220, 164.81].forEach((note, i) => {
    horn(0.58 + 0.83 * i, note, 0.29, i === 2 ? 1.22 : 0.45, -0.5);
    bell(5.14 + 0.83 * i, note * 2, 0.22, i === 2 ? 2.2 : 1.3, 0.4);
    horn(5.17 + 0.83 * i, note * 2, 0.083, i === 2 ? 1.04 : 0.4, 0.56);
  });
  for (let i = 0; i < 17; i++) {
    const when = 3.78 + i * 0.068;
    const f = 440 + 480 * i / 17;
    voice(when, 0.12, 0.011 + 0.012 * sine(i * 0.35), 0.7 - i * 0.04,
      (t, p) => sine(t * f + 4 * p * p) * decay(p, 8));
  }
  const fleet = [293.66, 440, 587.33, 739.99, 880, 1174.66, 1318.51];
  for (let i = 0; i < 3; i++) {
    const when = 9.2 + 0.83 * i;
    const root = [146.83, 110, 73.42][i];
    horn(when + 0.06, root, 0.22, i === 2 ? 1.87 : 0.54, 0);
    fleet.forEach((f, k) => {
      const note = i === 1 ? f * 0.75 : f;
      bell(when + 0.045 * k, note, 0.066 / (1 + k * 0.16), i === 2 ? 2.7 : 1.34, -0.71 + k * 0.23);
    });
  }
  [146.83, 220, 329.63, 369.99, 554.37].forEach((f, k) =>
    tone(11.96 + k * 0.096, f, 0.091, 2.6, k * 0.3 - 0.6));
});
