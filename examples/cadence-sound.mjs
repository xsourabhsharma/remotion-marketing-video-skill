import {writeFileSync} from "node:fs";
import {fps, frames, groups, hits, rate, tau} from "./CadenceTime.ts";

if (process.argv.length !== 3 || !process.argv[2]?.toLowerCase().endsWith(".wav")) {
  throw new Error("Usage: node cadence-sound.mjs NEW_LOOP.wav");
}
const samples = frames * rate / fps;
const tracks = [new Float64Array(samples), new Float64Array(samples)];
const sin = x => Math.sin(x * tau);
const hz = note => 440 * Math.pow(2, (note - 69) / 12);
const fade = (x, speed) => Math.exp(-x * speed);
let seed = 14835;
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return 2 * seed / 4294967296 - 1;
};

function play(frame, seconds, gain, pan, signal, attack = 0.0005) {
  const start = Math.round(frame * rate / fps);
  const n = Math.ceil(seconds * rate);
  const left = Math.sqrt(1 - pan) * gain;
  const right = Math.sqrt(1 + pan) * gain;
  for (let j = 0; j < n; j++) {
    const i = ((start + j) % samples + samples) % samples;
    const t = j / rate;
    const level = Math.min(1, t / attack, (n - j) / (rate * 0.012));
    const value = level * signal(t);
    tracks[0][i] += left * value;
    tracks[1][i] += right * value;
  }
}

function tine(frame, note, pan, weight, metal) {
  const f = hz(note);
  const ratios = metal ? [[1, 1, 2.31], [2.001, 0.5, 4.3], [3.996, 0.16, 7.3], [5.37, 0.34, 12.4],
    [8.817, 0.18, 24]] : [[1, 1, 4.2], [2.006, 0.64, 6.3], [2.983, 0.46, 9.8], [4.217, 0.21, 23.4]];
  let memory = 0;
  play(frame - 0.5, 0.14, 0.21 * weight, pan, t => {
    const sample = noise();
    memory += 0.32 * (sample - memory);
    return (memory + 0.28 * (sample - memory) + sin(t * (metal ? 822 : 487)) * 0.5)
      * Math.exp(-Math.abs(t - 0.0166) * 113);
  });
  for (const [i, [r, amount, k]] of ratios.entries()) {
    const pitch = f * r;
    play(frame, 3.22, amount * 0.201 * weight, pan + 0.024 * i, t =>
      (sin(pitch * t + 0.019 * sin(t * 3.11)) + sin(pitch * t * 1.0021) * 0.39) * fade(t, k), 0.0018);
  }
  play(frame, 0.29, 0.096 * weight, pan, t => (sin(121 * t) + 0.41 * sin(367.1 * t)) * fade(t, 22));
  play(frame + 0.67, 0.12, 0.037, pan, t => (sin(1.98 * f * t) + 0.4 * noise()) * fade(t, 52));
}

for (const count of groups) {
  const metal = count === 4;
  hits(count).forEach((frame, i) => {
    const level = i === 0 ? 1 : 0.88;
    const pitch = (metal ? [76, 74, 71, 69] : [50, 54, 57])[i];
    tine(frame, pitch, metal ? 0.45 : -0.42, level * (metal ? 0.85 : 1.16), metal);
    if (!metal) {
      const root = hz([38, 35, 31][i]);
      play(frame, 1.9, 0.23, -0.07, t => {
        const x = root * t + 1.6 * (1 - fade(t, 32));
        return Math.tanh(1.35 * (sin(x) + 0.56 * sin(2 * x) * fade(t, 7))) * fade(t, 3.2);
      });
    }
  });
}
for (const [i,side] of [-1,1].entries()) {
  let low = 0;
  let mid = 0;
  play(-1.52, 6.14, 0.017, 0.68 * side, t => {
    const random = noise();
    low += 0.008 * (random - low);
    mid += 0.19 * (random - mid);
    const turn = (t + i * 1.7) / 6;
    return (mid - low) * (0.46 + 0.21 * sin(turn) + 0.071 * sin(17 * turn))
      + 0.20 * sin(t * 49 + 0.61 * sin(turn)) + 0.078 * sin(t * 98 + 0.27 * sin(turn));
  }, 0.04);
}
for (let i = 0; i < 12; i++) {
  let state = 0;
  play(i * 15 - 0.21, 0.072, 0.028, 0.22 * sin(i / 12), t => {
    state += (noise() - state) * 0.45;
    return (state * 0.83 + sin(383 * t) * 0.42) * fade(t, 104);
  });
}
const dry = tracks.map(track => track.slice());
for (let ear = 0; ear < 2; ear++) {
  for (const [offset, gain] of [[0.037, 0.12], [0.048, 0.085], [0.077, 0.068], [0.109, 0.054], [0.156, 0.036]]) {
    let memory = 0;
    const delay = Math.round((offset + ear * 0.0087) * rate);
    for (let i = -256; i < samples; i++) {
      const x = dry[1 - ear][(i + samples - delay) % samples];
      memory += 0.22 * (x - memory);
      if (i >= 0) tracks[ear][i] += gain * memory;
    }
  }
}

const wave = Buffer.alloc(44 + 4 * samples);
wave.write("RIFF");
wave.writeUInt32LE(wave.length - 8, 4);
wave.write("WAVEfmt ", 8);
wave.writeUInt32LE(16, 16);
wave.writeUInt16LE(1, 20);
wave.writeUInt16LE(2, 22);
wave.writeUInt32LE(rate, 24);
wave.writeUInt32LE(4 * rate, 28);
wave.writeUInt16LE(4, 32);
wave.writeUInt16LE(16, 34);
wave.write("data", 36);
wave.writeUInt32LE(samples * 4, 40);
for (let i = 0; i < samples; i++) {
  tracks.forEach((track, ch) => {
    const value = Math.round(26900 * Math.tanh(track[i] * 1.62));
    if (!Number.isFinite(value)) throw new RangeError("Invalid sample " + i);
    wave.writeInt16LE(value, 44 + 4 * i + ch * 2);
  });
}
writeFileSync(process.argv[2], wave, {flag: "wx"});
process.stdout.write(samples + " samples per channel with wrapped tails.\n");
