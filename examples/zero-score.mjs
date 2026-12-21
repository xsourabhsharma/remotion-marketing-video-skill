// What a zero tells us. Chamber score and paper sounds at 120 BPM.
// Run node zero-score.mjs NEW_OUTPUT.wav
import {lstatSync, statSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";

const hz = 48000;
const length = 104 * hz;
const tau = 2 * Math.PI;
const sample = t => Math.round(t * hz);
const clip = x => Math.max(0, Math.min(1, x));
const noteHz = n => 440 * 2 ** ((n - 69) / 12);
const lane = () => new Float32Array(length);
const left = lane();
const right = lane();
const rearL = lane();
const rearR = lane();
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

// Precompute decaying modes once per pitch, then vary the touch. Low piano
// strings sound in pairs. Three nearly unison strings beat in the treble.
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

const library = new Map();
function sound(kind, key) {
  const id = kind + key;
  if (library.has(id)) return library.get(id);
  const f = noteHz(key);
  const body = new Float32Array(sample({piano: 4.2, string: 1.76, wood: 1.28, bell: 3.1}[kind]));
  if (kind === "piano") {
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
  } else if (kind === "string") {
    for (let n = 1; n <= 23; n++) {
      const partial = n * Math.sqrt(1 + 0.00014 * n * n);
      const amp = Math.sin(n * 0.64) * (1.13 + 0.29 * Math.cos(2.91 * n)) / n ** 1.29;
      mode(body, f * partial, amp, (key < 48 ? 0.48 : 0.36) / (1 + n * 0.19), 0.16);
      mode(body, f * partial * 1.008, amp * 0.46, 0.084 / Math.sqrt(n), 0.87);
    }
  } else {
    const partials = kind === "wood"
      ? [[1, 0.86, 0.238], [3.985, 0.24, 0.074], [9.97, 0.118, 0.032], [16.1, 0.059, 0.027]]
      : [[1, 0.77, 0.69], [1.0026, 0.22, 0.84], [2.94, 0.28, 0.203], [5.39, 0.13, 0.093], [8.97, 0.07, 0.052]];
    for (const [ratio, level, life] of partials) mode(body, f * ratio, level, life * 2 ** ((69 - key) / 48));
  }
  library.set(id, body);
  return body;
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

// Damper, fingertip, and mallet each land a little ahead of the resonant body.
function play(kind, at, key, span, gain, pan, room) {
  const body = sound(kind, key);
  const piano = kind === "piano";
  const string = kind === "string";
  const wood = kind === "wood";
  const press = 1 + 0.057 * jitter();
  const emit = seat(pan, gain * press, room);
  const attack = sample(piano ? 0.0018 : string ? 0.0028 : wood ? 0.0044 : 0.0033);
  const release = sample(Math.min(span * 0.52, piano ? 0.315 : string ? 0.08 : 0.32));
  const start = sample(at);
  const count = Math.min(sample(span), length - start, Math.floor((body.length - 2) * 0.985));
  const step = 1 + 0.00081 * jitter();
  const bend = string ? 0.012 : piano ? 0.0014 : 0.0006;
  let phase = 0;
  let soft = 0;
  const touch = (piano ? 0.186 : wood ? 0.26 : 0.287) + gain * 0.75 + 0.036 * jitter();
  for (let j = 0; j < count; j++) {
    const k = phase | 0;
    const raw = body[k] + (phase - k) * (body[k + 1] - body[k]);
    phase += step + bend * clip(1 - j / 2190);
    const pressure = clip(j / attack) * clip((count - j) / release);
    const lift = piano ? 0.159 * clip(1 - j / 3720) : 0;
    soft += (touch + lift) * (raw - soft);
    emit(start + j, pressure * soft);
  }
  grain(at, piano ? 0.086 : 0.048, gain * (piano ? 0.57 : string ? 0.53 : 0.43), pan, 118, wood ? 1120 : 490);
  grain(at, piano ? 0.035 : 0.022, gain * (string ? 0.27 : piano ? 0.167 : 0.097), pan, 1450, string ? 5600 : 3700);
  if (piano) {
    const woodwork = new Float32Array(sample(0.228));
    mode(woodwork, 106 + key * 0.23, 0.159, 0.045);
    mode(woodwork, 193 + key * 0.21, 0.111, 0.034);
    mode(woodwork, 368 + key * 0.56, 0.144, 0.024);
    const keybed = seat(pan * 0.77, gain, 0.53);
    for (let j = 0; j < woodwork.length; j++) keybed(start + j, clip(j / 137) * woodwork[j]);
    if (span > 0.5) grain(at + span - 0.145, 0.114, gain * 0.113, pan, 170, 1080);
  }
}

function piano(at, key, span, gain, pan = (key - 58) * 0.014) {
  play("piano", at, key, span + 0.117, gain * (key < 48 ? 0.77 : 0.94), pan, 1.024);
}
function pizz(at, key, gain, span = 0.59, pan = key < 49 ? 0.17 : -0.42) {
  play("string", at, key, span, gain, pan, 0.86);
}
function bar(at, key, gain, pan = 0.41, span = 0.73) {
  play("wood", at, key, span, gain * 0.86, pan, 0.79);
}
function chime(at, key, gain, pan, span = 2.48) {
  play("bell", at, key, span, gain * 0.638, pan, 1.13);
}

// A moving nib leaves dry ridges. The knots bunch up as the stroke turns.
function pen(at, span, pan, to, gain) {
  gain *= 0.43;
  grain(at, span, gain * 0.72, pan, 277, 2290, 0.27);
  grain(at + span * 0.23, span * 0.83, gain * 0.25, to, 820, 5900, 0.52);
  for (let t = 0; t < span;) {
    const x = t / span;
    const pressure = (1 + jitter() * 0.53) * Math.sin(Math.PI * x);
    grain(at + t, 0.028 + 0.016 * jitter(), gain * pressure * 0.78, pan + x * (to - pan),
      510 + 210 * jitter(), 2960 + 1310 * jitter(), 0.29);
    t += (0.013 + 0.006 * jitter()) * (1 + Math.abs(0.42 - x));
  }
}

function tap(at, f, pan, gain) {
  const click = new Float32Array(sample(0.104));
  mode(click, f, 0.37, 0.015);
  mode(click, f * 2.51, 0.23, 0.009);
  mode(click, f * 4.3, 0.16, 0.0053);
  const start = sample(at);
  const emit = seat(pan, gain, 0.32);
  for (let i = 0; i < click.length; i++) emit(start + i, click[i] * clip(i / 28));
  grain(at, 0.023, gain * 0.89, pan, 1100, 5410, 0.045);
  grain(at + 0.009, 0.034, gain * 0.48, pan, 185, 1910);
}

function paper(at, pan) {
  pen(at, 0.43, pan, -pan, 0.106);
  grain(at + 0.21, 0.57, 0.128, -pan, 122, 686, 0.27);
  grain(at + 0.24, 0.33, 0.048, pan, 470, 2801, 0.41);
  tap(at + 0.514, 209, -pan, 0.092);
}

function foley() {
  grain(0.02, 2.72, 0.177, -0.33, 42, 256, 0.46);
  for (let t = 0.04; t < 2.9;) {
    const x = t / 2.9;
    const pan = -0.74 + 1.08 * x;
    grain(t, 0.066, 0.067 * (1 - x * 0.61), pan, 263, 1150 + 580 * jitter());
    t += (0.017 + 0.009 * jitter()) * (1 + 1.3 * x * x);
  }
  tap(2.906, 248, 0.33, 0.179);
  tap(3.037, 260, 0.31, 0.084);
  for (let i = 0; i < 16; i++) {
    const pan = i % 2 ? 0.5 : -0.52;
    const accent = [2, 3, 5, 7, 11, 13].includes(i) ? 1.47 : 0.81;
    tap(8 + 0.5 * i, 645 + 125 * (i % 2) + 29 * jitter(), pan, 0.108 * accent);
    if (i % 3 === 2) tap(8.27 + 0.5 * i, 403, -pan, 0.048);
  }
  pen(15.858, 0.58, -0.26, 0.24, 0.105);
  pen(20.03, 0.89, 0.06, -0.08, 0.092);
  paper(31.61, 0.43);
  pen(34.67, 0.38, -0.21, 0.14, 0.092);
  pen(36.36, 0.47, -0.22, 0.34, 0.067);
  paper(39.41, -0.54);
  [[40, 1.26], [41.48, 0.37], [42, 1.03], [43.21, 0.48], [44.31, 0.4], [45.09, 1.29], [47.12, 0.56]]
    .forEach(([t, span], i) => pen(t, span, -0.46 + 0.083 * i, 0.08 + 0.075 * i, 0.119));
  pen(56.05, 0.71, 0, 0.49, 0.096);
  pen(60, 0.66, 0, -0.48, 0.096);
  pen(63.59, 0.74, -0.51, 0.53, 0.11);
  [73, 75, 77].forEach((at, i) => {
    const pan = -0.52 + 0.52 * i;
    pen(at - 0.351, 0.361, pan - 0.16, pan, 0.087);
    tap(at, 281 + i * 47, pan, 0.209);
  });
  [79.263, 79.497, 79.646, 79.812, 80].forEach((t, i) => tap(t, 360 + i * 80, 0.61 - i * 0.23, 0.102 + i * 0.03));
  paper(87.5, 0.47);
  pen(90.24, 0.48, -0.28, 0.16, 0.078);
  pen(93.17, 0.37, -0.18, 0.46, 0.085);
  paper(95.38, -0.38);
  tap(101.319, 223, 0.14, 0.05);
}

// Bass, fifth, inner voices and two notes for the top of the arpeggio.
const gm = [43, 50, 58, 62, 65, 69];
const eb = [39, 46, 55, 62, 65, 67];
const bb = [41, 48, 58, 62, 65, 70];
const cm = [36, 43, 51, 58, 62, 67];
const f = [41, 48, 55, 57, 60, 67];
const d = [38, 45, 54, 60, 62, 69];
const ds = [38, 45, 55, 60, 64, 69];
const g = [43, 50, 59, 62, 64, 69];
const c = [36, 43, 52, 59, 62, 67];
const em = [40, 47, 55, 62, 66, 71];
const am = [45, 52, 55, 60, 64, 71];
const bm = [47, 54, 57, 62, 66, 71];
const cm6 = [36, 43, 51, 57, 60, 67];

function answer(at, notes, level, instrument = "piano") {
  for (const [offset, key, length = 0.66, touch = 1] of notes) {
    const time = at + offset + jitter() * 0.013;
    const gain = level * touch;
    if (instrument === "piano") piano(time, key, length, gain);
    else if (instrument === "wood") bar(time, key, gain, 0.38, length);
    else pizz(time, key, gain, length);
  }
}

function spread(at, chord, duration, gain, roll = 0.029) {
  chord.forEach((key, i) => {
    const delta = roll * i + Math.abs(jitter()) * 0.008;
    piano(at + delta, key, duration - delta, gain * [1.17, 0.83, 0.72, 0.71, 0.59, 0.68, 0.61, 0.56, 0.54][i]);
  });
}

function harp(at, chord, level, pattern) {
  const shape = [
    [[0, 0], [0.258, 1], [0.52, 2], [0.761, 4], [1.253, 3], [1.518, 1]],
    [[0, 0], [0.491, 2], [0.759, 1], [1.02, 4], [1.266, 3], [1.747, 2]],
    [[0, 0], [0.337, 1], [0.672, 2], [0.998, 3], [1.335, 4], [1.664, 5]],
    [[0, 0], [0.253, 2], [0.509, 1], [0.747, 3], [1.015, 2], [1.263, 4], [1.51, 3], [1.761, 2]]
  ][pattern];
  shape.forEach(([t, i], j) => {
    const span = i === 0 ? 1.98 : Math.min(2.13 - t, 1.15 + 0.2 * jitter());
    const gain = i === 0 ? 1.17 : j % 3 === 0 ? 0.93 : 0.74;
    piano(at + t + jitter() * 0.011, chord[i], span, level * gain);
  });
}

function walking(at, chord, gain, swing) {
  pizz(at, chord[0] - 12, gain, 0.881);
  pizz(at + 0.754 + jitter() * 0.017, chord[swing ? 1 : 2], gain * 0.59, 0.38);
  pizz(at + 1.242 + jitter() * 0.018, chord[1] - 12, gain * 0.84, 0.684);
  if (swing) pizz(at + 1.749, chord[3], gain * 0.36, 0.349);
}

// The first question folds in a third. Across the paper the third opens.
const question = [
  [0.129, 74, 1.015], [0.876, 70, 0.479, 0.83], [1.25, 69, 0.871], [2, 67, 1.23],
  [2.737, 62, 0.478, 0.82], [3.23, 65, 0.72], [3.737, 67, 0.334, 0.7]
];
const curve = [
  [0.015, 67, 0.769], [0.504, 71, 0.457, 0.83], [0.762, 74, 0.659],
  [1.498, 76, 0.875], [2.252, 74, 0.62, 0.92], [2.75, 71, 0.68], [3.516, 69, 0.443, 0.72]
];

function mysteries() {
  piano(0.065, 43, 3.13, 0.267);
  piano(0.087, 50, 2.87, 0.149);
  answer(0.34, question, 0.261);
  pizz(1.016, 58, 0.134);
  pizz(1.774, 50, 0.173);
  piano(2.249, 39, 2.01, 0.231);
  piano(2.274, 55, 1.8, 0.139);
  bar(3.033, 58, 0.164, 0.32);
  bar(3.486, 55, 0.098, 0.37);
  harp(4.24, bb, 0.212, 0);
  harp(6.24, d, 0.189, 1);
  answer(4.232, [[0, 70, 0.811], [0.756, 74], [1.132, 72, 0.44], [1.765, 69, 1.18], [2.762, 66, 0.74]], 0.251);
  pizz(6.22, 38, 0.274);
  pizz(7.46, 45, 0.177);
  chime(7.531, 81, 0.076, -0.348, 1.56);

  // Small pairs and odd accents underneath the prime mosaic.
  [gm, cm, eb, f].forEach((chord, i) => {
    const at = 8 + 2 * i;
    harp(at, chord, 0.179, i % 2);
    walking(at, chord, 0.268, i % 2);
    bar(at + 0.506, chord[3], 0.112, 0.39);
    bar(at + 1.526, chord[2], 0.141, 0.31);
  });
  answer(8, question, 0.222, "wood");
  answer(12, [[0, 70, 0.757], [0.748, 74, 0.54], [1.25, 77, 0.74], [2.021, 76, 0.709],
    [2.523, 72, 0.362, 0.72], [2.756, 69, 0.714], [3.484, 67, 0.641]], 0.206);

  // The tick marks fall away. Triplets climb the line.
  [cm, d, gm, eb].forEach((chord, i) => {
    const at = 16 + 2 * i;
    harp(at, chord, 0.213, 2);
    pizz(at + 0.005, chord[0] - 12, 0.297, 1.17);
    if (i < 3) {
      pizz(at + 1.006, chord[1], 0.133);
      bar(at + 1.678, chord[4], 0.084);
    }
  });
  answer(16, [[0.14, 75, 1.197], [1.216, 74, 0.913], [2.08, 69, 0.679], [2.742, 72, 0.691],
    [3.427, 66, 0.556], [4.018, 67, 1.62], [5.446, 70, 0.529], [6.052, 74, 1.76]], 0.234);

  // Seven separate chimes. Each ring has a wood contact and a softer octave.
  [74, 77, 72, 70, 69, 74, 79].forEach((key, i) => {
    const at = 24 + i;
    const pan = -0.57 + i * 0.19;
    chime(at, key + 12, [0.235, 0.222, 0.245, 0.25, 0.253, 0.236, 0.227][i], pan, i === 6 ? 2.87 : 1.48);
    bar(at, key, 0.184, pan, 0.72);
    tap(at, 387 + i * 19, pan, 0.132);
    piano(at + 0.013, key - 12, 0.957, 0.201);
  });
  [gm, bb, d, gm].forEach((chord, i) => {
    const at = 24 + 2 * i;
    piano(at + 0.024, chord[0], 1.94, 0.252);
    pizz(at + 0.493, chord[1], 0.174);
    if (i !== 3) {
      piano(at + 0.752, chord[2], 0.956, 0.152);
      pizz(at + 1.504, chord[1] - 12, 0.207);
    }
  });

  spread(32, eb, 2.9, 0.153, 0.063);
  answer(32.33, [[0.121, 74, 0.86], [1.195, 70, 0.523], [1.768, 69, 0.943], [2.823, 67, 0.937]], 0.183);
  piano(34.707, 43, 1.597, 0.251);
  spread(36.091, cm6, 1.946, 0.184, 0.051);
  piano(37.455, 69, 1.763, 0.197);
  piano(38.093, 38, 1.23, 0.215);
  piano(38.149, 54, 1.13, 0.134);
}

function curves() {
  // The first B natural belongs to the pen tracing the new world.
  [g, em, c, ds].forEach((chord, i) => {
    const at = 40 + 2 * i;
    pizz(at, chord[0] - 12, 0.296, 1.02);
    pizz(at + 0.755, chord[1], 0.184, 0.437);
    pizz(at + 1.246, chord[2], 0.158, 0.467);
    bar(at + 1.518, chord[1], 0.123, 0.37);
    piano(at + 0.02, chord[0], 1.72, 0.187);
    piano(at + 0.186, chord[2], 1.19, 0.163);
  });
  answer(40, curve, 0.291);
  answer(44, [[0.01, 67], [0.51, 72, 0.51], [0.75, 76, 0.62], [1.493, 79, 0.743],
    [2.258, 76], [2.993, 74, 0.918]], 0.262);

  [g, c, am, d].forEach((chord, i) => {
    const at = 48 + i * 2;
    harp(at, chord, 0.193, i % 2 ? 0 : 1);
    pizz(at, chord[0] - 12, 0.241, 0.812);
    pizz(at + 1.248, chord[1] - 12, 0.216);
  });
  [67, 71, 76, 74, 72, 69].forEach((key, i) => {
    const at = 48.5 + i;
    const pan = [-0.42, 0.27, -0.12, 0.41, -0.3, 0.14][i];
    bar(at, key, 0.284, pan);
    pizz(at, key - 12, 0.196, 0.432, pan);
    tap(at, 279 + i * 28, pan, 0.16);
  });
  answer(54, [[0.055, 74, 0.604], [0.495, 72, 0.47], [0.756, 69], [1.317, 66, 0.51]], 0.229);

  // One independent voice, then two moving in opposite directions.
  [g, bm, c, am].forEach((chord, i) => {
    const at = 56 + 2 * i;
    piano(at, chord[0], 1.88, 0.278);
    pizz(at + 0.029, chord[0] - 12, 0.194);
    piano(at + 0.263, chord[1], 1.53, 0.152);
    piano(at + 1.005, chord[2], 0.895, 0.159);
    if (i > 1) pizz(at + 1.265, chord[1], 0.152);
  });
  answer(56, [[0.015, 55], [0.517, 59], [1.016, 62], [1.739, 67, 0.81], [2.521, 69], [3.233, 71]], 0.23, "string");
  answer(60, [[0.021, 52], [0.521, 55], [1.013, 59], [1.756, 62], [2.514, 64], [3.264, 69]], 0.247, "string");
  answer(60, [[0.03, 79], [0.532, 76], [1.022, 74], [1.769, 72], [2.529, 71], [3.279, 69]], 0.231, "wood");

  // Three sets of crossings on the printed axis.
  piano(72.06, 38, 1.08, 0.214);
  piano(72.522, 66, 0.56, 0.162);
  [em, c, am].forEach((chord, i) => {
    const at = 73 + i * 2;
    const key = [71, 76, 81][i];
    const pan = -0.51 + i * 0.51;
    piano(at, key, 1.348, 0.287, pan);
    bar(at, key - 12, 0.188, pan);
    pizz(at, chord[0] - 12, 0.316, 0.952);
    spread(at + 0.013, chord.slice(0, 4), 1.498, 0.166, 0.022);
    if (i !== 2) {
      piano(at + 0.77, [67, 74][i], 0.48, 0.172);
      piano(at + 1.293, chord[4], 0.52, 0.179);
      pizz(at + 1.504, chord[1], 0.178, 0.312);
    }
  });
  spread(78.251, d, 0.952, 0.216, 0.031);

  // Both questions share the open G. The piano occupies the whole keyboard.
  spread(80, [31, 43, 50, 55, 59, 62, 69, 74, 76], 3.412, 0.201, 0.024);
  chime(80.004, 86, 0.124, 0.23, 2.856);
  piano(80, 79, 2.352, 0.251, 0.38);
  pizz(80, 31, 0.367, 1.201);
  bar(80.753, 62, 0.176, 0.34);
  bar(81.237, 67, 0.174, 0.39);
  pizz(81.49, 38, 0.23);
  [em, c, ds].forEach((chord, i) => {
    const at = 82 + i * 2;
    harp(at, chord, 0.209, 3);
    walking(at, chord, 0.247, i !== 1);
    bar(at + 0.52, chord[4], 0.138);
    bar(at + 1.501, chord[3], 0.13);
  });
  answer(82, [[0.013, 78, 0.77], [0.772, 74], [1.28, 71, 0.78], [2.006, 72, 0.84],
    [2.76, 76, 0.648], [3.52, 79, 0.52], [4.03, 81, 0.87], [4.756, 79], [5.261, 76, 0.73]], 0.253);

  // A borrowed minor fourth turns the paper back to the first page.
  [g, c, cm6, ds].forEach((chord, i) => {
    const at = 88 + 2 * i;
    if (i % 2 === 0) harp(at, chord, 0.187, 0);
    else spread(at, chord, 1.853, 0.165, 0.047);
    pizz(at + 0.027, chord[0] - 12, 0.207);
    if (i < 3) bar(at + 1.51, chord[3], 0.111);
  });
  answer(88, curve, 0.232);
  answer(92, [[0, 75, 1.17], [1.03, 72, 0.713], [1.772, 69, 1.098], [2.752, 67, 0.94]], 0.227);
  piano(94.754, 54, 0.819, 0.147);

  // Coda. D and G trade places before the felt damper closes.
  piano(96, 43, 2.173, 0.244);
  piano(96.054, 50, 2.1, 0.149);
  answer(96, question.map(([t, key, ...rest]) => [t, key === 70 ? 71 : key, ...rest]), 0.228);
  answer(96.258, curve.map(([t, key, ...rest]) => [t, key - 12, ...rest]), 0.148, "wood");
  spread(98.07, c.slice(0, 4), 1.804, 0.159, 0.051);
  spread(100.019, [31, 43, 50, 59, 64, 69, 74], 2.95, 0.172, 0.048);
  chime(100.503, 79, 0.081, -0.28, 2.216);
}

// Each of the five stops has its own pitch and seat. After one lap,
// the sixth and seventh clicks return to exactly the first two notes.
function clockAndGrid() {
  chime(2.4, 86, 0.079, -0.25, 1.22);
  piano(64.018, 36, 1.981, 0.245);
  piano(64.149, 52, 1.596, 0.17);
  piano(64.287, 59, 1.313, 0.131);
  pizz(64.06, 43, 0.142, 0.811);
  piano(65.347, 55, 0.646, 0.099);
  spread(66.014, em.slice(0, 4), 1.957, 0.136, 0.046);
  for (let i = 0; i < 7; i++) {
    const at = 64.5 + i * 0.35;
    const stop = (i + 1) % 5;
    const pan = 0.48 * Math.sin(stop * tau / 5);
    const key = [79, 76, 74, 72, 67][stop];
    const pressure = [1, 0.86, 0.78, 0.82, 1.06, 0.91, 1.15][i];
    tap(at, 598 + stop * 38, pan, 0.221 * pressure);
    bar(at, key, 0.174 * pressure, pan, i === 6 ? 0.74 : 0.32);
  }
  chime(66.6, 86, 0.128, 0.24, 1.079);
  piano(66.624, 62, 0.957, 0.163);
  pizz(67.289, 47, 0.16, 0.436);
  piano(67.53, 59, 0.499, 0.136);

  // The same number of arrivals, now in even eighths across the page.
  spread(68.013, g.slice(0, 4), 2.087, 0.183, 0.041);
  pizz(68.039, 31, 0.187, 1.115);
  [67, 71, 74, 76, 79, 76, 74].forEach((key, i) => {
    const at = 68.6 + i * 0.25;
    const pan = -0.5 + i / 6;
    const touch = [1.06, 0.79, 0.89, 0.83, 1.11, 0.91, 1.14][i];
    tap(at, 363 + 21 * i, pan, touch * 0.172);
    pizz(at, key - 12, 0.172 * touch, 0.431, pan);
    chime(at, key, 0.159 * touch, pan, i === 6 ? 1.053 : 0.487);
  });
  piano(69.226, 50, 0.869, 0.122);
  piano(70.021, 38, 1.893, 0.258);
  piano(70.079, 45, 1.612, 0.15);
  answer(70.132, [[0, 74, 0.611], [0.468, 71, 0.43, 0.84], [0.917, 67, 0.51, 0.9],
    [1.401, 66, 0.437, 0.72]], 0.198);
  pen(71.711, 0.416, -0.21, 0.38, 0.086);
}

// The lid and the floor reflect before the short, diffuse chamber tail.
function chamber() {
  const walls = [1229, 1447, 1597, 1753, 1879, 2111].map(n => new Float32Array(n));
  const decay = walls.map(wall => 0.001 ** (wall.length / hz / 1.88));
  const path = new Int32Array(walls.length);
  const last = new Float64Array(walls.length);
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (let k = 0; k < walls.length; k++) {
      last[k] += 0.54 * (walls[k][path[k]] - last[k]);
      sum += last[k];
    }
    for (let k = 0; k < walls.length; k++) {
      const input = k % 2 ? rearR[i] : rearL[i];
      walls[k][path[k]] = (k < 3 ? input : -input) + decay[k] * (last[k] - sum / 3);
      path[k] = (path[k] + 1) % walls[k].length;
    }
    left[i] += 0.176 * (last[0] + last[3] - last[4]);
    right[i] += 0.176 * (last[1] - last[2] + last[5]);
    if (i > 932) {
      left[i] += 0.19 * rearR[i - 441] + 0.13 * rearL[i - 931] - 0.09 * rearR[i - 629];
      right[i] += 0.17 * rearL[i - 394] + 0.12 * rearR[i - 799] - 0.09 * rearL[i - 563];
    }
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
    const cut = clip((102 - t) / 1.33) ** 1.55;
    bassL += 0.002 * (left[i] - bassL);
    bassR += 0.002 * (right[i] - bassR);
    const l = (left[i] - bassL) * cut;
    const r = (right[i] - bassR) * cut;
    const x = 0.5 * (l * l + r * r);
    power += (x - power) * (x > power ? 0.00088 : 0.000103);
    const level = 0.773 / (1 + power * 11) ** 0.27;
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
    throw new Error("Usage: node zero-score.mjs NEW_OUTPUT.wav");
  }
  const output = resolve(name);
  if (lstatSync(output, {throwIfNoEntry: false}) || !statSync(dirname(output)).isDirectory()) {
    throw new Error("Choose a new WAV file in an existing folder.");
  }
  mysteries();
  curves();
  foley();
  clockAndGrid();
  chamber();
  writeFileSync(output, render(), {flag: "wx"});
  process.stdout.write("What a zero tells us, 104 seconds of stereo 48 kHz PCM.\n");
} catch (error) {
  process.stderr.write("Zero score failed. " + error.message + "\n");
  process.exitCode = 1;
}
