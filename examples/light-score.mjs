// Light in Transit. One bar spans 1.6 seconds at 150 BPM.
// Render with node light-score.mjs NEW_SCORE.wav
import {lstatSync, statSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";

const hz = 48000;
const samples = 48 * hz;
const tau = 2 * Math.PI;
const wave = x => Math.sin(tau * x);
const clip = x => Math.max(0, Math.min(1, x));
const pitch = key => 440 * 2 ** ((key - 69) / 12);
const track = () => new Float32Array(samples);
const left = track();
const right = track();
const sendL = track();
const sendR = track();

let seed = 731024;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}

function seat(pan, gain, room) {
  const l = gain * Math.sqrt(1 - pan);
  const r = gain * Math.sqrt(1 + pan);
  return (i, value) => {
    left[i] += l * value;
    right[i] += r * value;
    sendL[i] += room * l * value;
    sendR[i] += room * r * value;
  };
}

// A body's resonances stay in place while the harmonics move with the note.
const size = 2048;
const mask = size - 1;
const banks = new Map();
function instrument(section, key) {
  const id = (section === "spiccato" ? "bow" : section) + key;
  if (banks.has(id)) return banks.get(id);
  const table = new Float32Array(size + 1);
  const f = pitch(key);
  let energy = 0;
  for (let n = 1; n <= 54 && n * f < 9400; n++) {
    const at = n * f;
    const bump = (center, width) => 1 / (1 + ((at - center) / width) ** 2);
    let weight;
    if (section === "choir") {
      weight = (0.14 + 1.4 * bump(670, 125) + 1.2 * bump(1090, 122)
        + 0.42 * bump(2740, 190)) / n ** 0.92;
    } else if (section === "horn") {
      weight = (0.5 + 1.25 * bump(520, 240) + 0.62 * bump(1070, 240)) /
        (n ** 0.87 * (1 + (at / 1800) ** 3));
    } else {
      weight = (0.59 + 0.87 * bump(410, 105) + 0.57 * bump(830, 196)
        + 0.94 * bump(2360, 580)) / (n ** 0.91 * (1 + (at / 4800) ** 2));
    }
    const phase = 0.09 * wave(0.39 * n) + 0.033 * wave(0.73 * n);
    energy += weight * weight;
    for (let i = 0; i < size; i++) table[i] += weight * wave(n * i / size + phase);
  }
  for (let i = 0; i < size; i++) table[i] /= Math.sqrt(energy);
  table[size] = table[0];
  banks.set(id, table);
  return table;
}

function read(table, position) {
  const cell = position | 0;
  const j = cell & mask;
  return table[j] + (position - cell) * (table[j + 1] - table[j]);
}

// Independent attacks, pitch excursions and bow pressure for each desk.
function part(at, key, span, gain, pan, section = "bow", attack = 0.14, rise = 0) {
  const table = instrument(section, key);
  const short = section === "spiccato";
  const vowel = section === "choir";
  const players = short ? 3 : vowel ? 7 : section === "horn" ? 3 : 5;
  const release = at >= 41.6 ? 1.44 : short ? span * 0.71 : Math.min(span * 0.36, vowel ? 0.56 : 0.23);
  for (let a = 0; a < players; a++) {
    const rank = (2 * a / (players - 1)) - 1;
    const offset = (random() + 1) * (short ? 0.004 : vowel ? 0.022 : 0.013);
    const start = Math.round((at + offset) * hz);
    const end = Math.min(start + Math.round(span * hz), samples);
    const p = pan + rank * (vowel ? 0.58 : 0.31);
    const emit = seat(p, gain * (1 + 0.1 * random()) / Math.sqrt(players), vowel ? 1.1 : short ? 0.5 : 0.83);
    const base = pitch(key + rank * (vowel ? 0.146 : 0.089) + random() * 0.042) * size / hz;
    const vibrato = (4.97 + 0.77 * random()) * size / hz;
    const depth = (short ? 0.002 : vowel ? 0.009 : 0.0055) * (1 + 0.25 * random());
    const lean = (short ? -0.008 : -0.023) + random() * 0.019;
    const ramp = 1 / (attack * (1 + random() * 0.33));
    let phase = size * (1 + random());
    let vibr = size * (1 + random());
    let bow = 0;
    let smooth = 0;
    const slow = 0.073 + random() * 0.036;
    const variation = random();
    const breath = vowel ? 0.057 : 0.039;
    for (let i = start; i < end; i++) {
      const t = (i - start) / hz;
      const x = t / span;
      const pressure = clip(t * ramp) * clip((span - t) / release);
      const arc = short ? 1.1 - 0.68 * x : (1 - rise + x * rise) * (0.89 + 0.11 * read(sines, vibr * slow + size * (1 + variation)));
      const shake = read(sines, vibr) * depth * clip(t * 4) + read(sines, vibr * 0.42) * 0.0021;
      phase += base * (1 + shake + lean * clip(1 - t * 12));
      vibr += vibrato;
      const body = read(table, phase);
      smooth += (0.148 + 0.39 * pressure * arc) * (body - smooth);
      bow += 0.41 * (random() - bow);
      emit(i, pressure * arc * (smooth + bow * (breath + (short ? 0.41 : 0.16) * clip(1 - t * 14))));
    }
  }
}

const sines = Float32Array.from({length: size + 1}, (_, i) => wave(i / size));

function color(at, duration, gain, pan, from, to, attack, room = 0.58) {
  const start = Math.round(at * hz);
  const end = Math.min(samples, start + Math.round(duration * hz));
  const emit = seat(pan, gain, room);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  let gust = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / hz;
    const x = t / duration;
    const k = clip((from + (to - from) * x) * 5 / hz);
    a += k * (random() - a);
    b += k * (a - b);
    c += k * 0.25 * (b - c);
    d += k * 0.21 * (c - d);
    gust += 0.0011 * (random() - gust);
    const env = Math.min(x / attack, (1 - x) / (1 - attack));
    emit(i, (b - d) * (1 + gust * 9) * env * env / Math.sqrt(k));
  }
}

// Felt on bass drum, a loose drumhead, and a lower pressure wave.
function drum(at, f, gain, pan, length = 0.71, sub = false) {
  const emit = seat(pan, gain, sub ? 0.065 : 0.48);
  const start = Math.round(at * hz);
  const end = Math.min(samples, start + Math.round(length * hz));
  let phase = 0;
  let stick = 0;
  let skin = 0;
  const tone = 1 + 0.03 * random();
  for (let i = start; i < end; i++) {
    const t = (i - start) / hz;
    const x = t / length;
    const attack = clip(t * (sub ? 56 : 580));
    const flick = Math.exp(-t * 58);
    phase += f / hz * (1 + 0.22 * (1 - x) ** 4 + (sub ? 0.45 : 1.6) * flick);
    stick += 0.34 * (random() - stick);
    skin += 0.055 * (stick - skin);
    const tap = 0.64 * (stick - skin) * flick + 2.25 * skin * Math.exp(-t * 17);
    const head = 0.58 * wave(phase * 1.533 * tone) + 0.41 * wave(phase * 2.088)
      + 0.24 * wave(phase * 2.643 * tone) + 0.15 * wave(phase * 3.67);
    const value = wave(phase) + (sub ? 0 : head * (1 - x) ** 3 + tap);
    emit(i, attack * (1 - x) ** (sub ? 2 : 3.6) * value);
  }
}

function strike(at, strength, key = 26) {
  drum(at, pitch(key) * 0.83, strength * 0.61, 0, 1.66, true);
  drum(at, 51, strength * 0.68, -0.07, 1.01);
  drum(at + 0.017, 76, strength * 0.38, 0.48, 0.87);
  drum(at + 0.032, 115, strength * 0.24, -0.54, 0.65);
  color(at, 1.14, strength * 0.54, -0.43, 1300, 130, 0.041);
  color(at, 1.38, strength * 0.47, 0.49, 2800, 130, 0.03);
  color(at, 1.92, strength * 0.19, 0.11, 8200, 530, 0.042, 0.9);
}

// Small inharmonic partials give the light a brittle edge. The escapement
// catches twice, alternating between two pieces of different lengths.
function glint(at, key, gain, pan, duration = 1.68, metal = false) {
  const emit = seat(pan, gain, metal ? 0.35 : 1.06);
  const start = Math.round(at * hz);
  const end = Math.min(samples, start + Math.round(duration * hz));
  const f = pitch(key);
  let contact = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / hz;
    const x = t / duration;
    const p = t * f;
    const decay = (1 - x) ** (metal ? 5 : 3);
    contact += 0.39 * (random() - contact);
    const shell = 0.54 * wave(p * 2.016) + 0.28 * wave(p * 3.89) + 0.24 * wave(p * 5.27);
    const touch = contact * clip(1 - t * (metal ? 79 : 40)) * (metal ? 5.4 : 0.33);
    emit(i, clip(t * (metal ? 5900 : 603)) * decay * (wave(p) + shell * decay + touch));
  }
}

function clock(at, n, gain) {
  const pan = n % 2 ? 0.31 : -0.38;
  const key = (n % 2 ? 83 : 79) + 0.24 * random();
  glint(at, key, gain * 0.51, pan, 0.074, true);
  glint(at + 0.012, key + 13, gain * 0.27, pan, 0.081, true);
  color(at, 0.053, gain * 1.81, pan, 4900, 1620, 0.041, 0.32);
  drum(at, n % 2 ? 265 : 234, gain * 0.46, pan, 0.102);
}

function tide(start, end, level) {
  level *= 0.66;
  color(start, end - start, level, -0.68, 91, 2310, 0.953);
  color(start, end - start, level, 0.68, 111, 2460, 0.953);
  color(start, end - start, level * 1.44, 0.11, 32, 212, 0.91);
}

// Chords read from bass to first violin. The second desk enters from the
// other side and answers the ascending fifth with the third of the chord.
const minor = [26, 38, 45, 53, 64, 69];
const horizon = [22, 41, 46, 53, 62, 69];
const sea = [19, 38, 46, 53, 58, 69];
const glass = [24, 36, 43, 52, 62, 67];
const dominant = [21, 40, 45, 52, 61, 69];
const major = [26, 38, 45, 54, 64, 69];
const sky = [19, 38, 47, 54, 62, 69];
const cloud = [23, 42, 47, 54, 62, 69];
const landing = [21, 40, 45, 52, 62, 69];

function strings(at, chord, seconds, gain, attack = 0.108, lift = 0, choir = 0, horn = 0) {
  const positions = [0.18, 0.4, -0.07, 0.22, -0.25, -0.54];
  chord.forEach((key, i) => part(at, key, seconds, gain * [1.14, 0.85, 0.73, 0.55, 0.54, 0.43][i],
    positions[i], "bow", attack, lift));
  if (choir) [3, 4, 5].forEach((i, j) => {
    part(at, chord[i], seconds + 0.16, gain * choir, (j - 1) * 0.21, "choir", attack + 0.16, lift);
  });
  if (horn) [1, 2, 3].forEach((i, j) => {
    part(at, chord[i], seconds, gain * horn, (j - 1) * 0.22, "horn", attack, lift);
  });
}

function theme(at, phrases, level) {
  for (const [beat, key, beats, gain = 1] of phrases) {
    const start = at + beat * 0.4;
    const span = beats * 0.4;
    part(start, key, span + 0.148, level * gain, -0.26, "bow", 0.089, 0.13);
    part(start + 0.02, key - 12, span + 0.134, level * gain * 0.72, 0.24, "horn", 0.105);
    if (beats > 1) part(start + 0.05, key - 12, span + 0.18, level * gain * 0.6, 0.015, "choir", 0.18);
  }
}

// The uneven bow accents recur in the drum line, then migrate up an octave.
function pulse(at, chord, amount, dense = false) {
  const pattern = [1, 0.41, 0.63, 0.89, 0.48, 0.62, 0.91, 0.44];
  const order = [1, 2, 1, 3, 2, 1, 3, 2];
  pattern.forEach((accent, i) => {
    const start = at + i * 0.2 + 0.005 * random();
    const key = chord[order[i]];
    const a = accent * amount * (1 + 0.08 * random());
    part(start, key, 0.17 + 0.035 * accent, a, 0.38, "spiccato", 0.016);
    if (accent > 0.8) part(start, chord[0], 0.29, a * 1.18, 0.12, "spiccato", 0.018);
    if (dense) {
      part(start, key + 12, 0.158, a * 0.78, -0.38, "spiccato", 0.021);
      const high = [5, 4, 3, 4, 5, 4, 5, 3][i];
      part(start + 0.103, chord[high], 0.136, a * 0.72, -0.28, "spiccato", 0.016);
    }
  });
}

function ensemble(at, amount, alternate) {
  const times = alternate ? [0, 0.2, 0.59, 0.802, 1.01, 1.39] : [0, 0.4, 0.61, 0.91, 1.2, 1.299];
  times.forEach((t, i) => {
    const level = amount * [1, 0.43, 0.81, 0.35, 0.85, 0.38][i];
    const pan = [-0.13, -0.46, 0.43, 0.6, -0.51, -0.62][i];
    const f = [54, 118, 76, 138, 83, 111][i];
    drum(at + t, f, level, pan, 0.47 + 0.24 * (i === 0));
    if (i === 2 || i === 4) {
      drum(at + t + 0.015, f * 1.46, level * 0.61, -pan, 0.47);
      color(at + t, 0.32, level * 0.49, pan, 3760, 449, 0.02);
    }
  });
}

function score() {
  // Eclipse, rim flash and the number cascade.
  color(0, 1.49, 0.034, -0.35, 610, 980, 0.57);
  part(0.13, 81, 1.49, 0.012, 0, "bow", 0.58, 0.8);
  tide(0.95, 1.64, 0.28);
  strike(1.6, 0.44);
  strings(1.61, minor, 1.75, 0.09, 0.28, 0.7);
  [93, 88, 86, 81, 76, 74, 69, 64, 62, 57, 52, 50].forEach((key, i) =>
    glint(1.615 + 0.141 * i - 0.003 * i * i, key, 0.092, -0.69 + i * 0.129, 0.92));
  [0, 0.4, 0.602, 0.7].forEach((t, i) => drum(2.4 + t, 128 - 12 * i, 0.11 + 0.044 * i, 0.52 - 0.32 * i));
  tide(2.48, 3.24, 0.4);
  strike(3.2, 1.24);
  strings(3.2, minor, 3.23, 0.159, 0.071, 0, 0.61, 0.63);
  theme(3.2, [[0, 62, 2], [2, 69, 2.5], [4.5, 65, 1], [5.5, 64, 0.5], [6, 62, 2]], 0.187);
  drum(4.802, 65, 0.42, 0.31, 1.06);
  glint(4.815, 81, 0.063, -0.41, 2.56);

  // Granulation, spectral lines, flare.
  strings(6.4, horizon, 3.32, 0.109, 0.16, 0.25, 0.42);
  strings(9.6, sea, 3.36, 0.105, 0.2, 0.31, 0.49);
  for (let b = 0; b < 4; b++) {
    const at = 6.4 + 1.6 * b;
    pulse(at, b < 2 ? horizon : sea, 0.113 + b * 0.017, b === 3);
    drum(at, 59, 0.38, 0.04, 0.94);
    drum(at + 0.606, 81, 0.164, 0.48, 0.56);
    drum(at + 1.203, 98, 0.213, -0.46, 0.52);
  }
  color(6.405, 2.91, 0.164, -0.44, 141, 1906, 0.31);
  for (let i = 0; i < 83; i++) {
    const t = 6.46 + 1.51 * (random() + 1);
    color(t, 0.032 + 0.019 * random(), 0.056 + 0.033 * random(), random() * 0.74,
      3420 + random() * 1860, 680, 0.05, 0.18);
  }
  [74, 77, 81, 82, 86, 89, 93].forEach((key, i) =>
    glint(9.612 + [0, 0.6, 1, 1.6, 1.998, 2.296, 2.496][i], key, 0.037, -0.74 + i * 0.25));
  tide(11.405, 12.84, 0.39);
  strike(12.8, 0.84, 24);
  strings(12.8, glass, 1.81, 0.142, 0.061, 0.14, 0.45, 0.79);
  strings(14.4, dominant, 1.58, 0.171, 0.113, 0.38, 0.65, 0.77);
  theme(12.8, [[0, 67, 1.5], [1.5, 72, 1.5], [3, 76, 1], [4, 73, 2], [6, 76, 1.3]], 0.137);
  pulse(12.8, glass, 0.195, true);
  pulse(14.4, dominant, 0.195, true);
  ensemble(12.8, 0.38, true);
  ensemble(14.4, 0.44, false);
  tide(15.04, 16, 0.58);

  // A single ray hangs in the gap as the escapement speeds up.
  glint(16.048, 86, 0.032, -0.18, 2.29);
  color(16.043, 1.24, 0.052, 0.28, 6831, 2844, 0.15, 1.03);
  part(16.056, 74, 2.81, 0.047, 0.11, "bow", 0.14, 0.19);
  [0, 0.4, 0.7, 0.95, 1.15, 1.305, 1.431, 1.526].forEach((t, i) =>
    clock(17.6 + t, i, 0.115 + i * 0.012));
  tide(17.73, 19.24, 0.29);
  part(17.81, 38, 1.51, 0.131, 0.22, "bow", 0.52, 0.97);

  // The pursuit. A different line takes over every two bars.
  [minor, minor, horizon, glass, sea, horizon, glass, dominant].forEach((chord, i) => {
    const at = 19.2 + 1.6 * i;
    if (i === 0 || i === 4) strike(at, 0.64, chord[0] + (i === 4 ? 12 : 0));
    if (i === 2 || i === 6) drum(at, 31, 0.39, 0, 1.59, true);
    strings(at, chord, 1.69, i < 4 ? 0.095 : 0.128, 0.072, 0.26, i < 4 ? 0 : 0.64, 0.35);
    pulse(at, chord, i < 4 ? 0.231 : 0.184, true);
    ensemble(at, 0.414, i % 2);
    if (i < 4) {
      [0, 0.401, 0.802, 1.2].forEach((t, n) => clock(at + t, n, 0.119));
      const chase = [74, 69, 77, 76][i];
      [0, 0.593, 1.207].forEach((t, n) => {
        const step = n === 1 ? -12 : 0;
        part(at + t, chase + step, 0.244, 0.119, -0.34, "spiccato", 0.047);
        glint(at + t + 0.018, chase + step, 0.051, 0.49, 0.41);
      });
      if (i % 2) [1.1, 1.21, 1.31, 1.409, 1.505].forEach((t, n) =>
        drum(at + t, 178 - n * 20, 0.11 + n * 0.043, 0.57 - n * 0.29, 0.24));
    } else glint(at, chord[4] + 24, 0.043, i % 2 ? 0.49 : -0.44);
  });
  tide(24.38, 25.638, 0.39);
  theme(25.6, [[0, 74, 3], [3, 69, 1], [4, 70, 2], [6, 72, 2], [8, 76, 3],
    [11, 79, 1], [12, 76, 2.5], [14.5, 73, 0.98]], 0.152);
  tide(30.74, 31.983, 0.52);

  // Open the interval in D major after the silent beat.
  glint(33.603, 81, 0.027, 0.22, 2.17);
  part(33.6, 74, 1.83, 0.055, -0.33, "bow", 0.61, 0.48);
  strings(33.6, landing, 1.72, 0.153, 0.66, 0.99, 0.84);
  tide(33.59, 35.24, 0.47);
  [0, 0.195, 0.399, 0.51, 0.607, 0.71].forEach((t, i) =>
    drum(34.4 + t, 126 - i * 9, 0.078 + 0.041 * i, 0.56 - 0.212 * i, 0.53));
  strike(35.2, 1.28);
  // The cascade turns around. The first violins catch the last pitch.
  [50, 54, 57, 64, 66, 69, 74, 78].forEach((key, i) =>
    glint(35.216 + i * 0.109, key, 0.078, 0.59 - 0.147 * i, 1.47));
  color(35.202, 2.29, 0.161, -0.59, 8990, 4600, 0.015, 0.82);
  color(35.214, 2.71, 0.124, 0.52, 8200, 4050, 0.022, 0.91);
  [major, cloud, sky, landing].forEach((chord, i) => {
    const at = 35.2 + i * 1.6;
    strings(at, chord, 1.78, 0.173, 0.079, 0.08, 0.91, 0.69);
    pulse(at, chord, 0.178, true);
    ensemble(at, i === 0 ? 0.34 : 0.458, i % 2);
    glint(at, chord[4] + 24, 0.06, i % 2 ? 0.54 : -0.56, 2.05);
  });
  theme(35.2, [[0, 74, 2], [2, 81, 2.5], [4.5, 78, 1], [5.5, 76, 0.5], [6, 74, 2],
    [8, 71, 1.5], [9.5, 74, 1.5], [11, 78, 1], [12, 76, 2.5], [14.5, 73, 1.35]], 0.194);
  drum(38.4, 42, 0.62, 0, 1.55, true);
  part(38.4, 79, 1.75, 0.057, 0.26, "bow", 0.21);
  part(40, 81, 1.81, 0.062, 0.26, "bow", 0.19, 0.53);
  tide(40.42, 41.64, 0.33);
  strike(41.6, 0.86);
  strings(41.6, major, 4.28, 0.147, 0.088, -0.22, 0.86, 0.68);
  part(41.6, 74, 4.13, 0.145, -0.26, "bow", 0.112);
  part(41.63, 66, 4.54, 0.097, 0.3, "choir", 0.16);
  [74, 81, 88, 90, 93, 98].forEach((key, i) =>
    glint(41.61 + [0, 0.6, 1.2, 1.6, 2.4, 3.2][i], key, 0.049 - i * 0.005, -0.46 + i * 0.18, 2.74));
}

// The hall has eight unequal paths. A Householder reflection scatters the
// returns, with faster decay above the band of the violins.
function hall() {
  const paths = [1709, 2027, 2311, 2791, 3011, 3347, 3671, 4021].map(n => new Float32Array(n));
  const feedback = paths.map(path => 0.001 ** (path.length / hz / 2.87));
  const damped = new Float64Array(paths.length);
  const cursor = new Int32Array(paths.length);
  let lowL = 0;
  let lowR = 0;
  for (let i = 0; i < samples; i++) {
    let sum = 0;
    const reset = i === 16 * hz || i === 33.5 * hz;
    for (let j = 0; j < paths.length; j++) {
      if (reset) {
        paths[j].fill(0);
        damped[j] = 0;
      }
      damped[j] += 0.58 * (paths[j][cursor[j]] - damped[j]);
      sum += damped[j];
    }
    lowL += 0.018 * (sendL[i] - lowL);
    lowR += 0.018 * (sendR[i] - lowR);
    for (let j = 0; j < paths.length; j++) {
      const input = j % 2 ? sendR[i] - lowR * 0.82 : sendL[i] - lowL * 0.82;
      const polarity = j & 2 ? 1 : -1;
      paths[j][cursor[j]] = polarity * input + feedback[j] * (damped[j] - 0.25 * sum);
      cursor[j] = (cursor[j] + 1) % paths[j].length;
    }
    left[i] += 0.187 * (damped[0] - damped[3] + damped[4] + damped[7]);
    right[i] += 0.187 * (damped[1] + damped[2] - damped[5] + damped[6]);
  }
}

function render() {
  const out = Buffer.alloc(44 + samples * 4);
  out.write("RIFF", 0);
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(hz, 24);
  out.writeUInt32LE(hz * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);

  let power = 0;
  let bassL = 0;
  let bassR = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / hz;
    const cut = t < 16 ? clip((16 - t) * 37) :
      t < 32 ? clip((t - 16) * 29) * clip((32 - t) * 30) :
      clip((t - 33.55) * 22) * clip((47.93 - t) / 1.76);
    bassL += 0.002 * (left[i] - bassL);
    bassR += 0.002 * (right[i] - bassR);
    const l = (left[i] - bassL) * cut;
    const r = (right[i] - bassR) * cut;
    const x = 0.5 * (l * l + r * r);
    power += (x - power) * (x > power ? 0.00088 : 0.000103);
    const level = 0.635 / (1 + power * 12) ** 0.27;
    const peak = Math.max(Math.abs(l), Math.abs(r)) * level;
    const gain = peak > 0.55 ? level * (0.55 + 0.142 * Math.tanh((peak - 0.55) / 0.142)) / peak : level;
    if (!Number.isFinite(gain)) throw new Error("Invalid sample at " + i);
    out.writeInt16LE(Math.round(l * gain * 32767), 44 + i * 4);
    out.writeInt16LE(Math.round(r * gain * 32767), 46 + i * 4);
  }
  return out;
}

try {
  const [name, ...other] = process.argv.slice(2);
  if (!name || other.length || extname(name).toLowerCase() !== ".wav") {
    throw new Error("Usage: node light-score.mjs NEW_SCORE.wav");
  }
  const output = resolve(name);
  if (lstatSync(output, {throwIfNoEntry: false}) || !statSync(dirname(output)).isDirectory()) {
    throw new Error("Choose a new WAV file in an existing folder.");
  }
  score();
  hall();
  writeFileSync(output, render(), {flag: "wx"});
  process.stdout.write("Light in Transit, 48 seconds of stereo 48 kHz PCM.\n");
} catch (error) {
  process.stderr.write("Light score failed. " + error.message + "\n");
  process.exitCode = 1;
}
