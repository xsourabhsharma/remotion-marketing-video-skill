#!/usr/bin/env node
// A Music Box for Riemann. Render with node music-box-score.mjs NEW_OUTPUT.wav
import {lstatSync, statSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";

const hz = 48000;
const length = 36 * hz;
const tau = 2 * Math.PI;
const sample = t => Math.round(t * hz);
const clip = x => Math.max(0, Math.min(1, x));
const noteHz = n => 440 * 2 ** ((n - 69) / 12);
const lane = () => new Float32Array(length);
const left = lane();
const right = lane();
const rearL = lane();
const rearR = lane();
const keys = [67, 69, 71, 74, 76, 79, 81];
let seed = 7873;
function jitter() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}

function seat(position, gain, room) {
  const l = gain * Math.sqrt(1 - position);
  const r = gain * Math.sqrt(1 + position);
  return (i, v) => {
    left[i] += l * v;
    right[i] += r * v;
    rearL[i] += l * room * v;
    rearR[i] += r * room * v;
  };
}

// A two-pole resonator lets each normal mode ring and decay at its own rate.
function mode(body, f, level, life, phase = 0) {
  if (f > 14200) return;
  const t = tau * f / hz;
  const decay = Math.exp(-1 / (life * hz));
  const c = 2 * decay * Math.cos(t);
  const b = decay * decay;
  let prev = level * Math.sin(phase - t) / decay;
  let y = level * Math.sin(phase);
  const end = Math.min(body.length, sample(life * 8));
  for (let i = 0; i < end; i++) {
    body[i] += y;
    const next = c * y - b * prev;
    prev = y;
    y = next;
  }
}

function grain(at, span, level, pan, low, high, attack = 0.04, room = 0.32) {
  const start = sample(at);
  const end = Math.min(length, start + sample(span));
  const emit = seat(pan, level, room);
  let a = 0;
  let b = 0;
  let c = 0;
  const k = 1 - Math.exp(-tau * high / hz);
  const m = 1 - Math.exp(-tau * low / hz);
  for (let i = start; i < end; i++) {
    const n = jitter();
    a += k * (n - a);
    b += k * (a - b);
    c += m * (b - c);
    const x = (i - start) / (end - start);
    const envelope = Math.min(x / attack, (1 - x) / (1 - attack));
    emit(i, (b - c) * envelope * envelope / Math.sqrt(k));
  }
}

function excite(at, body, gain, pan, room, attack = 0.00056, release = 0.021) {
  const start = sample(at);
  const count = Math.min(body.length, length - start);
  const emit = seat(pan, gain, room);
  const rise = 1 / sample(attack);
  const fall = 1 / sample(release);
  for (let i = 0; i < count; i++) emit(start + i, body[i] * clip(i * rise) * clip((count - i) * fall));
}

function catchTooth(at, energy, pan, size = 1) {
  const wood = new Float32Array(sample(0.26));
  mode(wood, 168, 0.34, 0.026, 0.16);
  mode(wood, 301, 0.24, 0.015, -0.31);
  mode(wood, 573, 0.157, 0.014, 0.41);
  mode(wood, 1324 * size, 0.152, 0.009);
  mode(wood, 2991 * size, 0.086, 0.006);
  excite(at, wood, energy, pan, 0.27, 0.00027);
  grain(at, 0.016, energy * 0.73, pan, 1030, 5970, 0.034, 0.24);
  grain(at + 0.0066 + 0.0018 * jitter(), 0.021, energy * 0.38, pan, 440, 3608, 0.054, 0.19);
}

function wind(at, duration, teeth, force, pan) {
  grain(at - 0.025, duration, 0.164 * force, pan, 46, 425, 0.28);
  grain(at, duration, 0.078 * force, pan, 380, 1640, 0.39);
  for (let i = 0; i < teeth; i++) {
    const x = i / (teeth - 1);
    const y = x + 0.082 * Math.sin(tau * x) + 0.023 * Math.sin(2 * tau * x);
    const t = at + duration * y + 0.0029 * jitter();
    const place = pan + 0.175 * Math.sin(Math.PI * (x - 0.5));
    const level = (0.128 + 0.049 * Math.sin(x * Math.PI)) * force * (1 + 0.383 * jitter());
    catchTooth(t, level * 0.67, place, 0.91 + 0.31 * x);
    grain(t, 0.014, level * 1.08, place, 970, 5900, 0.035, 0.23);
    const brass = new Float32Array(sample(0.094));
    mode(brass, 1134 + 174 * jitter(), 0.23, 0.006, 0.34);
    mode(brass, 2600 + 380 * jitter(), 0.21, 0.011, 0.48);
    mode(brass, 4561 + 371 * jitter(), 0.17, 0.008);
    excite(t + 0.0022, brass, level, place, 0.22, 0.00026);
  }
  catchTooth(at + duration + 0.0254, 0.129 * force, pan + 0.17, 0.67);
}

// Each spring has a fundamental, a slow beat from the plate, an octave
// and a pair of third harmonics. Higher bending modes decay much earlier.
const comb = new Map();
function spring(key) {
  if (comb.has(key)) return comb.get(key);
  const f = noteHz(key);
  const d = 2 ** ((73 - key) / 32) * (1 + 0.069 * Math.cos(key * 2.44));
  const body = new Float32Array(sample(3.82 * d));
  mode(body, f, 0.472, 0.531 * d, 0.08);
  mode(body, f * 1.0081, 0.143, 0.034 * d, 0.031);
  mode(body, f + 1.37, 0.138, 0.726 * d, -0.35);
  mode(body, f * 1.0055, 0.097, 0.169 * d, 0.26);
  mode(body, f * 2.001, 0.208, 0.552 * d, -0.44);
  mode(body, f * 2.002 + 2.13, 0.074, 0.481 * d, 0.22);
  mode(body, f * 3.002, 0.133, 0.373 * d, 0.74);
  mode(body, f * 3.002 + 4.38, 0.071, 0.505 * d, 0.53);
  mode(body, f * 6.267, 0.183, 0.118 * d, 0.28);
  mode(body, f * 4.934, 0.112, 0.048 * d, -0.41);
  mode(body, f * 2.932, 0.078, 0.077 * d, -0.15);
  mode(body, f * 6.267 + 11.32, 0.053, 0.096 * d, 0.13);
  mode(body, f * 17.54, 0.081, 0.022 * d, 0.11);
  mode(body, 2306 + 0.052 * f, 0.042, 0.119, 0.67);
  mode(body, 3410 + 0.196 * f, 0.051, 0.071, -0.12);
  for (const other of keys) {
    if (key !== other) mode(body, noteHz(other) + 0.57, 0.017, 0.661, Math.sin(other));
  }
  comb.set(key, body);
  return body;
}

function tine(at, key, level, pan, room, pin = 0.43) {
  excite(at, spring(key), level, pan, room, 0.00102, 0.18);
  if (pin) {
    grain(at - 0.037, 0.039, level * pin * 0.211, pan, 613, 3360, 0.942, 0.32);
    grain(at, 0.027, level * pin * 0.74, pan, 3720, 8764, 0.053, 0.19);
    catchTooth(at, level * pin, pan * 0.73, 0.79 + 0.008 * (key - 67));
    grain(at + 0.009, 0.081, level * pin * 0.31, pan, 170, 1037);
  }
}

// The felt hammer strikes coupled, slightly detuned strings.
const felt = new Map();
function pianoBody(key) {
  if (felt.has(key)) return felt.get(key);
  const f = noteHz(key);
  const body = new Float32Array(sample(4.89));
  const stiffness = 0.000143 + 0.00000048 * (key - 45) ** 2;
  const life = 1.43 * 2 ** ((49 - key) / 31);
  const strings = key < 37 ? [0] : key < 53 ? [-2.3, 2.1] : [-2.1, 0, 2.7];
  const stretch = 2 ** (((key - 63) / 24) ** 3 / 310);
  for (let n = 1; n < 24; n++) {
    const overtone = f * n * stretch * Math.sqrt(1 + stiffness * n * n);
    const weight = Math.sin(n * Math.PI / 8.71) / Math.sin(Math.PI / 8.71) / n ** (1.42 + 0.7 * clip((key - 32) / 40));
    const shape = (1 + 0.11 * Math.sin(overtone * 0.032) + 0.12 * Math.sin(n * key * 0.64)) /
      (1 + (overtone / 3920) ** 2);
    const resonance = 0.788 * weight * shape * (n === 1 && key < 48 ? 0.71 : 1);
    const duration = life / (1 + 0.121 * (n - 1) ** 1.34);
    for (const cents of strings) {
      const tuning = 2 ** ((cents + 0.31 * Math.sin(key + n)) / 1200);
      mode(body, overtone * tuning, resonance / strings.length, duration, 0.73 * n + Math.sin(0.94 * key * n) * 0.69);
    }
    mode(body, overtone * 1.0024, resonance * (0.163 + n * 0.116), duration * 0.196, 0.29 * n);
    mode(body, overtone * 1.0047, resonance * n * 0.124, 0.038, 0.71 * n);
    const bridge = 1 / (1 + ((overtone - 2400) / 1680) ** 2);
    const bite = (0.172 + 0.049 * Math.sin(3.83 * key + n)) * bridge / Math.sqrt(n);
    mode(body, overtone * 0.9993, bite, 0.219 / (1 + 0.042 * n), 1.79 * n + 0.68 * key);
    mode(body, overtone * 1.0072, bite * 1.4, 0.034, 4.31 * n);
  }
  felt.set(key, body);
  return body;
}

function piano(at, key, gain, span = 2.9) {
  const pan = (key - 56) * 0.013;
  const source = pianoBody(key);
  const signal = new Float32Array(Math.min(sample(span), source.length));
  let filtered = 0;
  for (let j = 0; j < signal.length; j++) {
    const k = 0.136 + 0.67 * gain + 0.131 * clip(1 - j / 3100);
    filtered += k * (source[j] - filtered);
    signal[j] = filtered;
  }
  excite(at, signal, gain, pan, 0.94, 0.003, Math.min(0.76, span * 0.46));
  grain(at, 0.108, gain * 0.34, pan, 77, 471, 0.035);
  grain(at, 0.028, gain * 0.107, pan, 720, 3115, 0.07);
  grain(at + span - 0.135, 0.072, gain * 0.058, pan, 92, 610);
}

// Two tables per pitch capture the body and the edge of a moving bow.
// Their balance follows each player's pressure rather than a single filter.
const size = 2048;
const mask = size - 1;
const bows = new Map();
const sine = Float32Array.from({length: size + 1}, (_, i) => Math.sin(tau * i / size));
function read(table, position) {
  const cell = position | 0;
  const j = cell & mask;
  return table[j] + (position - cell) * (table[j + 1] - table[j]);
}

function bowedBody(key) {
  if (bows.has(key)) return bows.get(key);
  const body = new Float32Array(size + 1);
  const edge = new Float32Array(size + 1);
  const freq = noteHz(key);
  const low = key < 60;
  let energy = 0;
  for (let n = 1; n <= 54 && n * freq < 8400; n++) {
    const f = n * freq;
    const bump = (center, width) => 1 / (1 + ((f - center) / width) ** 2);
    const bodyRes = low ? 0.99 * bump(190, 56) + 0.61 * bump(470, 142) + 0.71 * bump(903, 198)
      : 0.84 * bump(441, 138) + 0.66 * bump(890, 183);
    const bridge = 1.26 * bump(low ? 1740 : 2370, low ? 590 : 630);
    const w = (0.61 + bodyRes + bridge) / (n ** 0.93 * (1 + (f / 5400) ** 2));
    const split = f / (720 + f);
    const phase = 0.53 * Math.sin(0.43 * n) - 0.42 * Math.sin(2.03 * n);
    for (let i = 0; i < size; i++) {
      const value = w * Math.sin(tau * n * i / size + phase);
      body[i] += value * (1 - split * 0.94);
      edge[i] += value * split;
    }
    energy += w * w;
  }
  for (let i = 0; i < size; i++) {
    body[i] /= Math.sqrt(energy);
    edge[i] /= Math.sqrt(energy);
  }
  body[size] = body[0];
  edge[size] = edge[0];
  bows.set(key, [body, edge]);
  return [body, edge];
}

function bow(at, key, span, level, pan, rise = 0, attack = 0.29, release = 0.48, solo = false, slide = 0) {
  const [body, edge] = bowedBody(key);
  const count = solo ? 2 : 6;
  for (let player = 0; player < count; player++) {
    const rank = solo ? (player ? -0.31 : 0.19) : 2 * player / (count - 1) - 1;
    const start = sample(at + (1 + jitter()) * (solo ? 0.004 : 0.016));
    const end = Math.min(length, start + sample(span));
    const emit = seat(pan + 0.33 * rank, level * (1 + 0.071 * jitter()) / Math.sqrt(count), solo ? 0.83 : 1.04);
    const base = noteHz(key + 0.098 * rank + 0.032 * jitter()) * size / hz;
    const speed = (5.07 + 0.61 * jitter()) * size / hz;
    const width = (solo ? 0.0097 : 0.0063) * (1 + 0.23 * jitter());
    const ramp = 1 / (attack * (1 + 0.25 * jitter()));
    const bend = 2 ** ((slide + 0.08 * jitter() - 0.09) / 12) - 1;
    const air = jitter() * 0.069 + 0.132;
    let vibr = size * (1 + jitter());
    let phase = size * (1 + jitter());
    let bristle = 0;
    let resin = 0;
    for (let i = start; i < end; i++) {
      const t = (i - start) / hz;
      const x = t / span;
      const slow = read(sine, vibr * air + size * 0.26);
      const shape = clip(t * ramp) * clip((span - t) / release);
      const envelope = shape * (1 - rise + x * rise) * (0.934 + 0.088 * slow);
      const vibrato = width * read(sine, vibr) * clip(t * 3.83) * (0.94 + slow * 0.16);
      const move = bend * clip(1 - t * (solo ? 6.8 : 9.7)) ** 2;
      phase += base * (1 + vibrato + move + 0.0015 * slow);
      vibr += speed * (1 + 0.047 * slow);
      bristle += 0.47 * (jitter() - bristle);
      resin += 0.09 * (bristle - resin);
      const voice = read(body, phase) + read(edge, phase) * (0.19 + 0.627 * envelope + 0.084 * slow);
      const rub = (bristle - resin) * (0.052 + 0.134 * clip(1 - t * 9));
      emit(i, envelope * (voice + rub));
    }
  }
}

// A little brass tick, then a pause where the hand changes grip.
function mechanism() {
  seed = 712;
  grain(0.014, 0.27, 0.072, -0.47, 182, 1572, 0.37);
  catchTooth(0.084, 0.249, -0.36, 0.67);
  catchTooth(0.141, 0.114, -0.39, 0.83);
  wind(0.261, 0.413, 14, 0.98, -0.31);
  wind(0.933, 0.631, 23, 1.08, -0.23);
  wind(1.836, 0.559, 16, 0.89, -0.14);
  grain(2.401, 0.49, 0.067, 0.19, 61, 679, 0.41);
  catchTooth(2.564, 0.23, 0.026, 0.48);
  catchTooth(2.611, 0.109, -0.023, 0.82);
  for (let i = 0; i < 21; i++) {
    const at = 2.749 + i * 0.374 + jitter() * 0.006;
    catchTooth(at, 0.031 + jitter() * 0.009, -0.16 + 0.081 * jitter(), i % 2 ? 1.02 : 0.72);
  }
}

function seven() {
  const position = [-0.39, -0.261, -0.14, 0, 0.128, 0.244, 0.392];
  const touch = [1.062, 0.97, 1.019, 0.946, 0.997, 0.967, 1.008];
  for (const pass of [0, 1]) {
    seed = 7021 + pass;
    keys.forEach((key, i) => {
      const at = 3 + 12 * pass + i;
      const level = touch[i] * (pass ? 0.397 + 0.006 * i : 0.397);
      tine(at, key, level, position[i] * (pass ? 1.46 : 1), pass ? 1.211 : 0.853, pass ? 0.46 : 0.51);
    });
  }
}

function chord(at, span, keys, level, lift = 0.28, attack = 0.326, release = 0.59) {
  const placement = [0.05, 0.39, -0.26, 0.19, -0.42, -0.56];
  const balance = [1.13, 0.86, 0.73, 0.6, 0.53, 0.39];
  keys.forEach((key, j) => bow(at, key, span, balance[j] * level, placement[j], lift, attack, release));
}

function line(start, notes, level, pan, solo = false) {
  let previous = notes[0][1];
  notes.forEach(([offset, key, span, accent = 1]) => {
    const bend = Math.max(-0.76, Math.min(0.84, 0.11 * (previous - key)));
    bow(start + offset, key, span + 0.18, level * accent, pan, 0.17, 0.136, 0.272, solo, bend);
    previous = key;
  });
}

function arpeggio(at, notes, gain, sustain = 2.1) {
  for (const [t, key, touch = 1] of notes) {
    piano(at + t + jitter() * 0.009, key, touch * gain, sustain * (1 + jitter() * 0.09));
  }
}

function response() {
  seed = 109;
  // The first reply comes from somewhere below the cabinet.
  arpeggio(5.363, [[0, 43], [0.141, 50, 0.76], [1.008, 59, 0.73]], 0.081, 2.868);
  bow(6.096, 50, 4.047, 0.071, 0.34, 0.72, 1.55, 0.89);
  bow(6.684, 55, 3.436, 0.059, -0.41, 0.67, 1.23, 0.818);
  arpeggio(7.288, [[0, 36], [0.181, 43, 0.71], [0.512, 52, 0.68], [1.332, 59, 0.73]], 0.114, 2.786);
  piano(9.278, 38, 0.108, 2.32);
  piano(9.442, 57, 0.092, 1.97);
  chord(9.144, 2.327, [38, 45, 55, 59], 0.064, 0.42, 0.619);
  line(8.411, [[0, 52, 0.785], [0.798, 50, 1.68, 1.1]], 0.083, 0.17, true);
}

function spiral() {
  seed = 1179;
  grain(10.153, 1.258, 0.118, -0.46, 47, 708, 0.751, 0.81);
  grain(10.414, 1.158, 0.104, 0.54, 113, 2470, 0.572, 1.07);
  grain(10.883, 2.211, 0.138, 0.1, 31, 273, 0.181);
  chord(10.931, 3.711, [40, 47, 55, 62, 66], 0.079, -0.16, 0.214, 1.2);
  piano(11.024, 40, 0.215, 3.28);
  piano(11.108, 47, 0.171, 2.74);
  const notes = [81, 79, 76, 74, 71, 69, 67, 64, 62, 59, 57, 55];
  notes.forEach((key, i) => {
    const t = 11.032 + 0.184 * i + 0.0091 * i * i;
    const pan = Math.cos(i * 0.91) * 0.65;
    const power = 1 - 0.58 * i / notes.length;
    tine(t, key, 0.121 * power, pan, 1.33, 0.068);
    if (i % 2 === 0) piano(t + 0.023, key - 12, 0.096 * power, 1.954);
  });
  line(11.1, [[0, 59, 1.17], [1.14, 57, 0.77, 0.86], [1.897, 55, 1.435, 0.81]], 0.114, 0.12, true);
  grain(13.026, 1.58, 0.092, -0.61, 101, 831, 0.761, 1.17);
  grain(13.31, 1.31, 0.067, 0.64, 485, 4201, 0.68, 1.27);
}

function returnPass() {
  seed = 1307;
  // The same seven pins cross the comb against a different harmony.
  arpeggio(15.108, [[0, 36], [0.153, 43, 0.81], [0.533, 52, 0.67], [1.258, 59, 0.64]], 0.143, 2.81);
  chord(15.061, 2.576, [36, 43, 52, 59], 0.083, 0.61, 0.533);
  arpeggio(17.084, [[0, 35], [0.153, 43, 0.87], [0.698, 50, 0.74], [1.349, 55, 0.79]], 0.155, 2.41);
  chord(16.958, 2.6, [35, 43, 50, 57, 62], 0.098, 0.42, 0.44);
  arpeggio(19.056, [[0, 33], [0.113, 40, 0.87], [0.549, 48, 0.82], [1.286, 55, 0.75]], 0.174, 2.17);
  chord(18.913, 2.643, [33, 40, 48, 55, 59, 64], 0.113, 0.43, 0.431);
  arpeggio(21.03, [[0, 38], [0.117, 45, 0.88], [0.526, 54, 0.73]], 0.189, 1.812);
  chord(20.813, 1.814, [38, 45, 54, 59, 62, 69], 0.124, 0.46, 0.331);
  line(15.566, [[0, 52, 1.26], [1.246, 50, 0.785, 0.91], [2.056, 47, 1.247],
    [3.287, 48, 0.964, 1.08], [4.243, 52, 0.76], [4.988, 55, 0.571], [5.561, 54, 0.965]], 0.131, 0.21, true);
  line(18.383, [[0, 62, 0.83, 0.71], [0.824, 60, 1.039], [1.902, 59, 0.47, 0.94], [2.346, 57, 1.439]],
    0.103, -0.27);
}

function openSky() {
  seed = 59303;
  grain(21.034, 1.438, 0.137, -0.71, 69, 1160, 0.758, 0.93);
  grain(21.242, 1.312, 0.129, 0.71, 151, 2571, 0.745, 0.97);
  grain(21.883, 2.454, 0.167, 0.04, 32, 397, 0.172, 0.63);
  // The little backward answer now becomes a line for the whole desk.
  line(21.944, [[0, 71, 1.334], [1.316, 69, 0.63, 0.92], [1.967, 67, 1.095, 1.06],
    [3.036, 76, 0.682], [3.718, 74, 0.485, 0.93], [4.171, 69, 1.459, 1.09]], 0.169, -0.27);
  line(21.976, [[0, 55, 0.948], [0.931, 59, 1.061], [1.992, 60, 1.291],
    [3.236, 59, 0.766], [3.99, 57, 1.611]], 0.15, 0.26, true);
  bow(23.988, 79, 2.275, 0.041, 0.29, 0.56, 0.43, 0.67);
  bow(25.95, 78, 1.963, 0.049, 0.29, 0.71, 0.32, 0.46);
  const chords = [[28, 40, 47, 55, 62, 66], [24, 36, 43, 52, 59, 64], [26, 38, 45, 55, 62, 66]];
  chords.forEach((harmony, i) => {
    const at = 22 + 2 * i;
    chord(at - 0.062, i === 2 ? 1.979 : 2.368, harmony, [0.129, 0.142, 0.161][i], 0.052, 0.177, 0.42);
    arpeggio(at, [[0, harmony[1]], [0.067, harmony[2], 0.92], [0.522, harmony[3], 0.71],
      [0.784, harmony[4], 0.78], [1.012, harmony[3], 0.84], [1.38, harmony[2], 0.69]], 0.164, 1.676);
  });
  // Reflections multiply and spread. More pins, less energy per pin.
  for (let i = 0; i < 49; i++) {
    const x = i / 48;
    const at = 22.067 + 5.26 * (1.61 * x - 0.61 * x * x) + 0.006 * jitter();
    const oct = i % 14 < 7 ? 0 : 12;
    const key = keys[i % 7] + oct;
    const pan = Math.sin(i * 0.877 + x) * (0.33 + 0.53 * x);
    tine(at, key, (0.074 - 0.038 * x) * (1 + 0.23 * jitter()), pan, 1.38, 0.017);
  }
  grain(25.515, 2.224, 0.133, -0.72, 125, 3063, 0.769);
  grain(25.746, 1.912, 0.151, 0.63, 76, 1798, 0.827);
}

function resolution() {
  seed = 818;
  // A breath before the home chord. The upper voice resolves after the bass.
  grain(28.028, 0.803, 0.164, 0, 35, 361, 0.638);
  grain(28.342, 1.891, 0.147, -0.581, 92, 2315, 0.146, 0.781);
  grain(28.409, 1.796, 0.124, 0.57, 317, 3861, 0.102, 0.808);
  chord(28.463, 4.387, [31, 43, 50, 59, 64, 71], 0.154, 0.137, 0.31, 1.927);
  bow(28.518, 55, 4.008, 0.141, 0.28, -0.014, 0.238, 1.98, true, -0.49);
  line(28.444, [[0, 69, 0.811, 0.91], [0.794, 67, 2.23, 1.04]], 0.13, -0.24);
  arpeggio(28.504, [[0, 31], [0.052, 43, 0.92], [0.086, 50, 0.84], [0.142, 59, 0.77],
    [0.193, 62, 0.69], [0.259, 69, 0.67], [0.747, 67, 0.82]], 0.221, 4.176);
  tine(28.5, 79, 0.31, -0.13, 1.27, 0.49);
  tine(29.264, 86, 0.136, 0.37, 1.4, 0.059);
  tine(29.986, 83, 0.126, -0.39, 1.4, 0.088);
  tine(30.749, 79, 0.147, 0.217, 1.16, 0.141);

  bow(28.531, 79, 3.512, 0.046, 0.374, 0.27, 0.353, 1.368);
  bow(28.675, 74, 3.649, 0.052, -0.421, 0.24, 0.301, 1.538);
  piano(29.392, 71, 0.116, 2.605);
  piano(30.051, 67, 0.114, 2.688);
  // The reply fits inside a single turn of the key.
  tine(32.053, 74, 0.182, 0.026, 0.76, 0.41);
  piano(32.076, 43, 0.119, 2.762);
  piano(32.194, 50, 0.084, 2.365);
  tine(32.626, 71, 0.149, -0.103, 0.62, 0.43);
  tine(33.294, 67, 0.194, -0.316, 0.57, 0.37);
  grain(34.512, 0.621, 0.037, -0.23, 91, 1324, 0.487);
  catchTooth(35.024, 0.152, -0.211, 0.62);
  catchTooth(35.049, 0.049, -0.194, 1.06);
  const key = new Float32Array(sample(0.32));
  mode(key, 1211, 0.036, 0.049);
  mode(key, 3726, 0.024, 0.026);
  excite(35.024, key, 1, -0.21, 0.34, 0.00087);
}

// The hall has eight unequal paths. A Householder reflection scatters the
// returns, with faster decay above the band of the violins.
function hall() {
  const paths = [1709, 2027, 2311, 2791, 3011, 3347, 3671, 4021].map(n => new Float32Array(n));
  const feedback = paths.map(path => 0.001 ** (path.length / hz / 2.37));
  const damped = new Float64Array(paths.length);
  const cursor = new Int32Array(paths.length);
  let lowL = 0;
  let lowR = 0;
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let j = 0; j < paths.length; j++) {
      damped[j] += 0.58 * (paths[j][cursor[j]] - damped[j]);
      sum += damped[j];
    }
    lowL += 0.018 * (rearL[i] - lowL);
    lowR += 0.018 * (rearR[i] - lowR);
    for (let j = 0; j < paths.length; j++) {
      const input = j % 2 ? rearR[i] - lowR * 0.82 : rearL[i] - lowL * 0.82;
      const polarity = j & 2 ? 1 : -1;
      paths[j][cursor[j]] = polarity * input + feedback[j] * (damped[j] - 0.25 * sum);
      cursor[j] = (cursor[j] + 1) % paths[j].length;
    }
    left[i] += 0.174 * (damped[0] - damped[3] + damped[4] + damped[7]);
    right[i] += 0.174 * (damped[1] + damped[2] - damped[5] + damped[6]);
  }
}

function render() {
  const out = Buffer.alloc(44 + length * 4);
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
  for (let i = 0; i < length; i++) {
    const t = i / hz;
    const cut = clip((35.938 - t) / 0.719) ** 1.29;
    bassL += 0.002 * (left[i] - bassL);
    bassR += 0.002 * (right[i] - bassR);
    const l = (left[i] - bassL) * cut;
    const r = (right[i] - bassR) * cut;
    const x = 0.5 * (l * l + r * r);
    power += (x - power) * (x > power ? 0.00088 : 0.000103);
    const level = 0.839 / (1 + power * 13.8) ** 0.27;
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
    throw new Error("Usage: node music-box-score.mjs NEW_OUTPUT.wav");
  }
  const output = resolve(name);
  if (lstatSync(output, {throwIfNoEntry: false}) || !statSync(dirname(output)).isDirectory()) {
    throw new Error("Choose a new WAV file in an existing folder.");
  }
  mechanism();
  seven();
  response();
  spiral();
  returnPass();
  openSky();
  resolution();
  hall();
  writeFileSync(output, render(), {flag: "wx"});
  process.stdout.write("A Music Box for Riemann, 36 seconds of stereo 48 kHz PCM.\n");
} catch (error) {
  process.stderr.write("Music box failed. " + error.message + "\n");
  process.exitCode = 1;
}
