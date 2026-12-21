import {existsSync, statSync, writeFileSync} from "node:fs";
import {dirname, extname, resolve} from "node:path";

const rate = 48000;
const bpm = 120;
const beat = 60 / bpm;
const samples = 12 * 4 * beat * rate;
const frames = samples / rate * 30;
const sin = x => Math.sin(x * 2 * Math.PI);
const hz = note => 440 * 2 ** ((note - 69) / 12);
const decay = (t, k) => Math.exp(-t * k);
const clamp = n => Math.min(1, Math.max(0, n));
const lane = () => new Float32Array(samples);
const pair = () => [lane(), lane()];
let kit, low, band, send, delay, duck;
let seed = 58031;
const roll = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const noise = () => 2 * roll() - 1;

// A sixteenth can lean back. Each quarter returns to the picture clock.
const hit = (bar, step, ms = 0) => (bar * 4 + step / 4) * beat + (step % 2 === 1 ? 0.016 : 0) + ms / 1000;

function voice(bus, at, duration, level, pan, room, sample, attack = 0.0006, release = 0.008, echo = 0) {
  const first = Math.round(at * rate);
  const count = Math.min(samples - first, Math.round(duration * rate));
  if (first < 0 || count < 1) throw new RangeError("Cue outside the record at " + at);
  const left = level * Math.sqrt(1 - pan);
  const right = level * Math.sqrt(1 + pan);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const envelope = Math.min(1, t / attack, (count - i) / (rate * release));
    const value = sample(t, i) * envelope;
    const n = first + i;
    const a = left * value;
    const b = right * value;
    bus[0][n] += a;
    bus[1][n] += b;
    send[0][n] += a * room;
    send[1][n] += b * room;
    if (echo) {
      delay[0][n] += a * echo;
      delay[1][n] += b * echo;
    }
  }
}

function air() {
  let bottom = 0;
  let top = 0;
  return (lowCut, highCut) => {
    const n = noise();
    bottom += lowCut * (n - bottom);
    top += highCut * (n - top);
    return top - bottom;
  };
}

function filter() {
  let a = 0;
  let b = 0;
  return (x, cutoff, loss, edge) => {
    const g = Math.tan(Math.PI * cutoff / rate);
    const v = (a + g * (x - b)) / (1 + g * (g + loss));
    const y = b + v * g;
    a = 2 * v - a;
    b = 2 * y - b;
    return y + edge * v;
  };
}

function kick(at, level) {
  const brush = air();
  const pitch = 51.6 + noise() * 0.9;
  const first = Math.round(at * rate);
  voice(kit, at, 0.42, 0.79 * level, 0, 0.028, (t, i) => {
    const turns = pitch * t + 1.45 * (1 - decay(t, 118)) + 0.67 * (1 - decay(t, 28));
    const membrane = (sin(turns) + 0.15 * sin(2.02 * turns + 0.07)) * decay(t, 13);
    const knock = 0.38 * sin(162 * t + 0.36 * (1 - decay(t, 195))) * decay(t, 51);
    const beater = (brush(0.12, 0.61) * 0.77 + 0.26 * sin(1863 * t)) * decay(t, 305);
    const n = first + i;
    duck[n] = Math.max(duck[n], level * decay(t, 16));
    return Math.tanh((membrane + knock) * 1.42) + beater;
  }, 0.0002);
}

function snare(at, level, hands = false) {
  const shell = 189 + noise() * 10 + 21 * (1 - level);
  const mesh = air();
  const fizz = air();
  voice(kit, at, 0.32, 0.52 * level, -0.054, 0.33, t => {
    const note = shell * t + 0.47 * (1 - decay(t, 160));
    const skin = sin(note) * decay(t, 22) + 0.39 * sin(note * 1.76) * decay(t, 37)
      + 0.28 * sin(note * 2.84 + 0.06) * decay(t, 70) + 0.23 * sin(note * 5.24) * decay(t, 105);
    const wire = 1.14 * mesh(0.19, 0.92) * decay(t, 20) + 1.88 * fizz(0.068, 0.36) * decay(t, 36);
    return Math.tanh(skin * 1.13 + wire) * 0.95;
  }, 0.00036);
  if (!hands) return;
  for (const [slip, pan] of [[-0.008, -0.46], [0.004, 0.42], [0.019, 0.23]]) {
    const hand = air();
    const color = 0.31 + 0.07 * noise();
    voice(kit, at + slip, 0.24, 0.36 * level, pan, 0.52,
      t => (hand(0.078, color) * 2.2 + 0.18 * sin(925 * t)) * (decay(t, 85) + 0.34 * decay(t, 19)));
  }
}

function hat(at, level, open = false, loose = false) {
  const grit = air();
  const wash = air();
  const length = open ? 0.34 : loose ? 0.118 : 0.066;
  const color = 0.95 + roll() * 0.11;
  voice(kit, at, length, (loose ? 0.32 : 0.4) * level, loose ? 0.46 : -0.31, 0.21, t => {
    const ring = sin(t * color * 4761) * sin(t * color * 2822) + sin(t * 6167) * sin(t * color * 1463);
    const dust = grit(loose ? 0.44 : 0.62, 0.99) + 0.18 * wash(0.17, 0.85);
    return (dust + ring * 0.125) * (decay(t, 4.1 / length) + (loose ? 0 : 0.5 * decay(t, 248)));
  }, loose ? 0.006 : 0.00036, 0.006);
}

function cymbal(at, power, length, reverse = false) {
  for (const side of [-1, 1]) {
    const upper = air();
    const mid = air();
    const stick = 1 + noise() * 0.04;
    voice(kit, at, length, power * 0.23, side * 0.68, 0.53, t => {
      const age = reverse ? length - t : t;
      const edge = (sin(t * stick * 3566 + 0.14 * sin(t * 2763)) * sin(5143 * t)
        + sin(t * stick * 4091) * sin(t * 6770) + 0.78 * sin(t * 4129)) * 0.085;
      const sizzle = upper(0.51, 0.998) * 1.39 + mid(0.19, 0.59) * 0.4;
      const motion = 1 + 0.16 * sin(6.34 * age + side * 0.31) + 0.07 * sin(14.3 * age);
      return (sizzle + edge) * motion * decay(age / length, 4.3);
    }, reverse ? 0.02 : 0.0025, reverse ? 0.015 : 0.06);
  }
}

function tom(at, note, level, pan) {
  const skin = air();
  voice(kit, at, 0.39, level * 0.49, pan, 0.27, t => {
    const p = hz(note) * t + 0.44 * (1 - decay(t, 63));
    return sin(p) * decay(t, 16) + 0.44 * sin(p * 1.57) * decay(t, 43) + skin(0.04, 0.42) * 1.35 * decay(t, 164);
  });
}

function bass(at, note, steps, level, bend = 0) {
  const lp = filter();
  const fret = air();
  const f = hz(note);
  let p = 0;
  voice(low, at, steps * beat / 4, level * 0.345, 0, 0.04, t => {
    p += f * (1 + (2 ** (bend / 12) - 1) * decay(t, 37) + 0.026 * decay(t, 150)) / rate;
    const body = Math.tanh(1.8 * sin(p) + 0.53 * sin(2 * p + 0.024) + 0.27 * sin(3.01 * p));
    const edge = 0.31 * sin(4 * p) + 0.18 * sin(5 * p) + 0.16 * sin(7 * p) + 0.14 * sin(9.02 * p);
    const bite = 0.47 * fret(0.06, 0.6) * decay(t, 113) + 0.31 * sin(p * 13.93) * decay(t, 51);
    const cutoff = f * 2.7 + (520 + 1860 * level * level) * decay(t, 25);
    const tone = lp(body + edge + bite, cutoff, 0.82, 0.12);
    return Math.tanh(1.4 * tone) * (0.49 + 0.55 * decay(t, 10.5));
  }, 0.0014, Math.min(0.032, steps * 0.044));
}

const chords = {
  minor: [52, 57, 61, 68], dominant: [51, 57, 61, 68], bright: [49, 56, 59, 64],
  lift: [50, 54, 61, 64], altered: [53, 59, 62, 68], final: [51, 57, 61, 66, 68, 73],
};

function keys(at, chord, length, level, reverse = false) {
  const notes = chords[chord];
  notes.forEach((midi, i) => {
    const f = hz(midi + 0.042 * noise());
    const side = (i / (notes.length - 1) - 0.5) * 1.25;
    const start = at + (reverse ? notes.length - i : i) * 0.004 + roll() * 0.004;
    const touch = level * (0.94 + 0.08 * noise());
    voice(band, start, length, 0.125 * touch, side, 0.4, t => {
      const p = f * t;
      const tremolo = 1 + 0.087 * sin(4.53 * (start + t) + side * 0.45);
      const hammer = 0.28 * decay(t, 9) * sin(p * 6.99) + 0.45 * decay(t, 3.4) * sin(p * 2.003);
      const tine = sin(p + hammer * touch * 0.22) + 0.29 * sin(p * 2.006) * decay(t, 2.8)
        + 0.14 * sin(p * 3.992) * decay(t, 6.1) + 0.066 * sin(p * 13.92) * decay(t, 23);
      return tine * tremolo * (0.65 * decay(t, 2) + 0.35 * decay(t, 6));
    }, 0.0015, Math.min(0.28, length * 0.42));
  });
}

// A short vibrating string feeds a moving wah filter. The pick direction alternates.
function strum(at, chord, duration, level, up) {
  const notes = chords[chord].slice(0, 4).map((n, i) => n + (i === 0 ? 24 : 12));
  notes.sort((a, b) => up ? b - a : a - b);
  for (const [i, note] of notes.entries()) {
    const f = hz(note + 0.036 * noise());
    const period = rate / f - 0.5;
    const size = Math.floor(period);
    const fraction = period - size;
    const wire = new Float32Array(size);
    let pick = 0;
    for (let j = 0; j < size; j++) {
      pick += (noise() - pick) * 0.55;
      wire[j] = pick + 0.22 * sin(j / size) - 0.16 * sin(j * 2 / size);
    }
    let previous = 0;
    let before = 0;
    const wah = filter();
    voice(band, at + i * 0.0052, duration, 0.135 * level, up ? 0.39 : -0.48, 0.36, (t, k) => {
      const j = k % size;
      const x = wire[j];
      const smooth = (x + previous) * 0.5;
      wire[j] = (smooth + (before - smooth) * fraction) * (duration < 0.1 ? 0.928 : 0.983);
      previous = x;
      before = smooth;
      const cutoff = 620 + 1530 * Math.sin(Math.PI * (0.12 + 0.82 * Math.min(1, t / duration)));
      return Math.tanh(1.8 * wah(x, cutoff, 0.5, 0.47)) * decay(t, 5);
    }, 0.00028, 0.02);
  }
}

function horn(at, note, length, level, pan, slide, echo = 0) {
  const f = hz(note + 0.072 * noise());
  const lip = filter();
  const bell = filter();
  const breath = air();
  const drift = roll();
  const attackSpeed = 0.68 + 0.53 * roll();
  let p = 0;
  voice(band, at, length, 0.15 * level, pan, 0.57, t => {
    const vibrato = 0.009 * sin(5.69 * t + drift) * clamp((t - 0.051) * 10);
    const relaxation = decay(length - t, 47) * (length < 0.15 ? 0.038 : 0.061);
    p += f * (1 + vibrato + (2 ** (slide / 12) - 1) * decay(t, 41 * attackSpeed) - relaxation) / rate;
    const bloom = (1 - decay(t, 54)) * (0.32 + 0.68 * decay(t, 7));
    const buzz = Math.tanh(1.58 * sin(p) + 0.46 * sin(2 * p + 0.17) + 0.46 * bloom * sin(3 * p));
    const reed = buzz + (0.58 * sin(2 * p + 0.11) + 0.29 * sin(4 * p + 0.12) + 0.18 * sin(5 * p)) * bloom;
    const tongue = breath(0.055, 0.71) * (0.62 * decay(t, 83) + 0.037);
    const source = lip(reed + tongue, 530 + 2480 * bloom, 0.76, 0.19);
    return (0.62 * source + 0.44 * bell(source, 1290 + 192 * bloom, 1.13, 0.41))
      * (0.7 + 0.46 * decay(t, 8));
  }, 0.013, Math.min(0.079, length * 0.36), echo);
}

function pluck(at, note, length, level, pan, bend) {
  const f = hz(note + noise() * 0.044);
  const pickup = filter();
  const pick = air();
  const pluckPoint = 0.22 + 0.058 * noise();
  const detune = 0.997 + 0.001 * noise();
  const touch = 0.95 + 0.21 * noise();
  const phase = roll();
  let p = 0;
  voice(band, at, length + 0.119, level * (0.158 + 0.025 * touch), pan, 0.37, t => {
    const shake = 0.004 * sin(5.71 * t + phase) * clamp((t - 0.059) * 9);
    p += f * (1 + shake + (2 ** (bend / 24) - 1) * decay(t, 95)) / rate;
    const tension = decay(t, 19.2 / touch);
    const string = sin(p + 0.083 * tension * sin(2.01 * p)) + 0.43 * sin(p * detune + 0.11)
      + (0.38 + 0.32 * tension) * sin(2.001 * p + pluckPoint) + 0.15 * sin(3.006 * p - 0.08);
    const wound = tension * (0.34 * sin(4.023 * p) + 0.29 * sin(5.028 * p)
      + 0.23 * sin(6.05 * p) + 0.18 * sin(7.057 * p));
    const attack = (pick(0.09, 0.87) + 0.37 * sin(9.365 * p)) * decay(t, 136);
    const value = pickup(Math.tanh(0.98 * string + wound * touch) + attack, 1130 + 3470 * tension, 0.83, 0.38);
    return value * (0.77 * decay(t, 4.7) + 0.37 * decay(t, 18.3));
  }, 0.003 - 0.0017 * touch, 0.114, 0.175);
}

function overdub(at, note, hold, level, pan) {
  const f = hz(note + 0.094 * noise());
  const size = Math.round(rate / f);
  const string = new Float32Array(size);
  const body = filter();
  const pick = 0.14 + 0.08 * roll();
  const bright = roll();
  const l = 0.66 + 0.27 * bright;
  const felt = noise() * 0.1 + 0.46;
  let previous = 0;
  for (let i = 0; i < size; i++) {
    const x = i / size;
    const triangle = x < pick ? x / pick : (1 - x) / (1 - pick);
    previous += l * (noise() - previous);
    string[i] = triangle * 2 - 1 + previous * (0.19 + 0.25 * bright);
  }
  const loss = 1 - (1.7 + 0.85 * roll()) / f;
  const increment = size * f / rate;
  let cursor = 0;
  let last = 0;
  voice(band, at, hold, level * 0.127, pan, 0.54, (t, i) => {
    const j = i % size;
    const sample = string[j];
    string[j] = (sample + (last - sample) * felt) * loss;
    last = sample;
    cursor += increment * (1 + 0.011 * decay(t, 52) + 0.002 * sin(5.56 * t));
    const n = Math.floor(cursor);
    const a = string[n % size];
    const b = string[(n + 1) % size];
    const x = a + (b - a) * (cursor - n);
    return body(x, 840 + 3680 * decay(t, 19), 0.99, 0.42);
  }, 0.0007, Math.min(0.18, hold / 2), 0.08);
}

function hook(bar, notes, level, doubled) {
  for (const [step, note, hold, bend, harmony] of notes) {
    const at = hit(bar, step, step === 0 ? 0 : 4);
    const length = hold * beat / 4;
    const accent = (hold < 1 ? 0.77 : 0.98) + 0.062 * noise();
    pluck(at, note, length, level * accent, -0.128, bend);
    const lowPart = (step === 0 || hold > 1.6) && note >= 69;
    overdub(at + 0.002 + roll() * 0.008, note - (lowPart ? 12 : 0),
      length + (hold > 1 ? 0.25 : 0.041), 0.78 * level * accent, -0.47);
    if (hold > 2 || (doubled && step === 0)) {
      overdub(at + 0.017, note + (note < 76 ? 12 : 0), length + 0.372, 0.48 * level, 0.61);
    }
    if (doubled) horn(at + 0.01, harmony || note - 12, length * 0.96, level * 0.54, 0.39, -0.29);
    if (hold > 1.1) {
      const f = hz(note + 12.039);
      voice(band, at + 0.008, length + 0.315, 0.047 * level, 0.5, 0.54, t => {
        const p = t * f;
        return sin(p + 0.17 * sin(p * 3.006) * decay(t, 22)) * decay(t, 8);
      }, 0.0023);
    }
  }
}

function reverseChord(at, length, level) {
  for (const [i, note] of chords.minor.entries()) {
    const f = hz(note + noise() * 0.09);
    voice(band, at - length, length, 0.091 * level, i % 2 ? 0.58 : -0.56, 0.21, t => {
      const age = length - t;
      const p = age * f;
      return (sin(p) + 0.38 * sin(p * 2.004) + 0.31 * sin(p * 4.006)) * decay(age / length, 4.2);
    }, 0.012, 0.046);
  }
}

function breakbeat(bar, kicks, hats, weight, hands = true) {
  for (const [step, power] of kicks) kick(hit(bar, step, step ? -3 : 0), power * weight);
  for (const step of bar === 10 ? [4] : [4, 12]) snare(hit(bar, step, step === 4 ? 11 : 15), weight * (step === 4 ? 1 : 0.9), hands);
  for (const [i, step] of hats.entries()) {
    const accent = step % 4 === 2;
    const power = accent ? 1 : step % 2 ? 0.44 : 0.68;
    hat(hit(bar, step, i ? noise() * 4 : 0), power * weight, accent && step === 14);
  }
}

function riff(bar, notes, volume = 1) {
  for (const [step, midi, duration, strength, bend] of notes) {
    bass(hit(bar, step, step ? 6 : 4), midi, duration, strength * volume, bend);
  }
}

// Bass tuples give sixteenth, MIDI pitch, length in sixteenths, level and optional scoop in semitones.
const rootRiff = [[0,30,2.68,1],[3,42,0.69,0.78],[5,37,1.48,0.9],[7,40,0.73,0.72],
  [8,42,1.35,0.95,-2],[10,30,1.6,0.96],[13,33,0.67,0.81],[14,36,0.79,0.6],[15,37,0.9,0.72]];
const answerRiff = [[0,35,1.7,1],[2,35,0.73,0.6],[3,47,0.69,0.83],[6,42,1.8,0.86],
  [9,39,0.76,0.73],[10,35,1.58,1,3],[13,35,0.73,0.72],[14,33,1.29,0.86]];
// The hook uses the same grid, pitch and length, followed by a bend and optional harmony note.
const question = [[0,73,1.75,-1.6],[3,69,0.68,-0.25],[4,71,2.48,-1.95],[8,68,0.74,0.18],
  [9,69,1.52,-0.65],[12,66,2.35,2]];
const answer = [[2,66,0.67,-0.43],[3,68,0.79,-0.39],[4,69,1.51,-0.34],[7,73,1.7,-1.9],[10,71,3.46,0.22]];
const beatA = [[0,1],[3,0.65],[7,0.76],[8,0.89],[10,0.75],[15,0.54]];
const beatB = [[0,1],[2,0.64],[6,0.92],[9,0.83],[10,0.64],[14,0.83]];
const ticks = [0,2,3,4,6,8,10,11,12,14];
const skips = [0,2,4,5,6,8,9,10,12,14,15];

function arrange() {
  reverseChord(3.89, 0.76, 0.96);
  reverseChord(11.89, 0.58, 0.91);
  reverseChord(17.92, 0.82, 1.14);
  cymbal(3.264, 0.58, 0.572, true);
  cymbal(4, 0.79, 1.46);
  cymbal(7.633, 0.44, 0.34, true);
  cymbal(11.426, 0.64, 0.43, true);
  cymbal(12, 0.95, 1.6);
  cymbal(17.06, 0.85, 0.88, true);
  cymbal(18, 1, 1.81);
  cymbal(22, 0.38, 1.45);
  keys(0.006, "minor", 1.38, 1.05);
  hook(0, [[2,73,1.75,-1.8],[5,69,0.66,-0.2],[6,71,2.6,-1.7]], 0.86, false);
  strum(hit(0, 10), "minor", 0.15, 0.7, false);
  keys(hit(0, 13), "minor", 0.31, 0.74, true);
  hat(hit(0, 14), 0.47, true);

  keys(2, "dominant", 0.79, 1.04);
  riff(1, [[0,35,3.23,0.87],[5,39,1.51,0.72],[7,40,0.73,0.78],[8,37,3.1,1,4],[12,44,1.09,0.75]]);
  kick(2, 0.75);
  snare(2.516, 0.63);
  kick(3, 0.84);
  keys(3, "altered", 0.76, 1.06, true);
  for (const s of [2, 5, 6, 9, 10, 11, 13]) hat(hit(1, s), 0.44 + s * 0.024);
  hook(1, [[5,66,0.64,-1],[6,68,1.53,-1],[9,69,0.75,-0.5],[10,71,1.6,-0.75],[12,74,1.46,-1.5]], 0.89, false);
  snare(3.517, 0.87, true);
  snare(3.67, 0.38);
  snare(3.748, 0.59);

  for (const bar of [2, 6, 9]) {
    const strength = bar === 9 ? 1.04 : 1;
    breakbeat(bar, beatA, ticks, strength);
    riff(bar, rootRiff);
    snare(hit(bar, 6, -8), 0.29);
    snare(hit(bar, 11, 4), 0.22);
    keys(hit(bar, 0), "minor", 0.38, 0.87);
    keys(hit(bar, 7, -9), "minor", 0.23, 0.83, true);
    strum(hit(bar, 2, -5), "minor", 0.113, 0.81, false);
    strum(hit(bar, 5), "minor", 0.062, 0.57, true);
    strum(hit(bar, 10, -4), "minor", 0.164, 0.86, false);
    strum(hit(bar, 14), "minor", 0.141, 0.81, true);
    hook(bar, question, strength, bar !== 2);
    if (bar === 9) {
      horn(hit(bar, 4, 15), 76, 0.22, 0.34, -0.42, -0.67);
      horn(hit(bar, 12, 9), 73, 0.21, 0.43, 0.38, 0.38);
    }
    if (bar >= 6) {
      for (const n of [1,3,5,7,8,9,11,13,15]) hat(hit(bar, n, 6), n % 4 === 3 ? 0.83 : 0.46, false, true);
      tom(hit(bar, 13), 52, 0.36, 0.33);
      tom(hit(bar, 14, 11), 47, 0.44, -0.18);
    }
  }

  for (const bar of [3, 7]) {
    breakbeat(bar, beatB, skips, 0.98, bar === 7);
    riff(bar, answerRiff);
    keys(hit(bar, 1), "dominant", 0.24, 0.96);
    keys(hit(bar, 6, 12), "dominant", 0.55, 0.78, true);
    strum(hit(bar, 3), "dominant", 0.086, 0.8, true);
    strum(hit(bar, 9), "dominant", 0.074, 0.78, false);
    strum(hit(bar, 13), "dominant", 0.19, 0.82, true);
    snare(hit(bar, 7, 2), 0.35);
    tom(hit(bar, 11, -9), 54, 0.33, 0.26);
    if (bar === 3) {
      hook(bar, [[6,66,0.79,-0.4],[7,68,1.28,-0.6],[10,63,1.84,1]], 0.79, false);
      keys(hit(bar, 14), "bright", 0.24, 0.84);
    } else {
      hook(bar, answer, 1.1, true);
      for (const n of [1,3,7,11,13,15]) hat(hit(bar, n, 4), 0.76, false, true);
      snare(hit(bar, 13), 0.26);
      tom(hit(bar, 14), 52, 0.58, 0.28);
      tom(hit(bar, 15), 45, 0.69, -0.13);
    }
  }

  keys(8, "bright", 1.19, 1.03);
  kick(8, 0.82);
  riff(4, [[0,33,4.3,0.9],[6,40,1.23,0.78],[8,45,1.3,0.68],[11,37,1.46,0.67],[14,35,1.47,0.76]]);
  for (const step of [2,6,10,14]) hat(hit(4, step), 0.63, false, true);
  strum(8.756, "bright", 0.24, 0.98, true);
  strum(9.141, "bright", 0.079, 0.77, false);
  keys(hit(4, 10), "dominant", 0.45, 1.02, true);
  snare(9.517, 0.67);
  hat(9.74, 0.68, true);

  breakbeat(5, [[0,1],[3,0.72],[6,0.88],[8,0.95],[11,0.77]], [0,2,4,6,7,8,10], 0.96);
  riff(5, [[0,35,2.42,1],[3,47,0.8,0.78],[6,42,1.6,0.82],[8,37,2.36,0.93],[11,44,0.85,0.83]]);
  keys(10.019, "dominant", 0.48, 0.91);
  keys(10.889, "altered", 0.61, 1.08, true);
  strum(10.247, "dominant", 0.134, 0.94, false);
  strum(10.639, "dominant", 0.11, 0.79, true);
  hook(5, [[6,66,1.47,-0.75],[8,68,0.86,-0.3],[9,71,0.79,-1],[10,74,1.8,-1.2]], 0.92, true);
  snare(11.286, 0.41);
  snare(11.426, 0.49);
  tom(11.599, 55, 0.62, -0.3);
  tom(11.677, 51, 0.69, 0.08);
  tom(11.756, 45, 0.73, 0.34);

  kick(16, 0.98);
  bass(16.003, 38, 1.27, 0.98);
  keys(16, "lift", 0.28, 1.14);
  hook(8, [[0,73,1.34,-0.5]], 1, true);
  keys(16.777, "altered", 0.75, 0.81, true);
  strum(17.013, "altered", 0.145, 1, false);
  riff(8, [[8,37,2.46,0.81],[11,39,0.78,0.78],[12,40,1.6,0.83],[14,41,1.06,0.97]]);
  hook(8, [[10,68,0.9,-1.7],[12,71,1.27,-0.4],[14,74,0.9,-0.8]], 0.94, false);
  snare(17.387, 0.31);
  snare(17.51, 0.84, true);
  snare(17.647, 0.41);
  hat(17.742, 0.96, true);

  breakbeat(10, [[0,1],[2,0.58],[6,0.84],[8,1]], [0,2,3,4,6,7,8], 1.02);
  riff(10, [[0,35,1.84,1],[2,47,0.77,0.77],[3,42,0.71,0.8],[6,39,1.75,0.89],[8,37,3,0.97,-1]]);
  keys(20, "dominant", 0.45, 1.03);
  keys(20.759, "altered", 0.62, 1.11, true);
  strum(20.255, "dominant", 0.14, 0.9, false);
  hook(10, [[2,66,0.71,-0.4],[3,68,0.87,-0.5],[4,69,1.65,-0.32],[6,71,1.41,-0.18],[8,74,3.6,-1]], 1.12, true);

  kick(22, 0.92);
  bass(22.004, 30, 5.3, 0.91);
  keys(22, "final", 1.58, 1.12);
  strum(22, "minor", 0.34, 0.79, true);
  hook(11, [[0,73,1.55,-1.1],[2,78,2.92,-1.02,69]], 0.86, true);
}

// A dark dotted-eighth repeat, then a short room with unequal left and right paths.
function roomTone(side) {
  const direct = send[side];
  const other = send[1 - side];
  const space = lane();
  const delaySamples = Math.round(beat * 0.75 * rate);
  const echo = lane();
  let repeat = 0;
  for (let i = delaySamples; i < samples; i++) {
    const k = i - delaySamples;
    repeat += 0.15 * (delay[1 - side][k] + 0.24 * echo[k] - repeat);
    echo[i] = repeat;
    space[i] = repeat;
  }
  for (const [index, size] of [1069, 1523, 2029, 2423, 3083].entries()) {
    const n = size + (index * 67 + 103) * side;
    const path = new Float32Array(n);
    const returnGain = 0.54 - 0.038 * index;
    let dark = 0;
    let sub = 0;
    for (let i = 0; i < samples; i++) {
      const j = i % n;
      const tap = path[j];
      dark += 0.35 * (tap - dark);
      sub += 0.022 * (dark - sub);
      const reflection = dark - sub;
      path[j] = direct[i] + 0.36 * other[i] + echo[i] * 0.38 + reflection * returnGain;
      space[i] += (index % 2 === 0 ? 0.167 : -0.166) * reflection;
    }
  }
  return space;
}

function mix(side) {
  const room = roomTone(side);
  const channel = lane();
  const tone = filter();
  let sub = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const opening = clamp((t - 1.68) / 2.32);
    const pull = clamp((t - 8) / 0.38) * clamp((10 - t) / 0.48);
    const cutoff = (1180 + 14300 * opening ** 2) * (1 - 0.862 * pull);
    const dry = kit[side][i] + low[side][i] * (1 - 0.54 * duck[i]) + band[side][i] * (1 - 0.21 * duck[i]);
    const ahead = t < 4 ? 4 - t : t < 12 ? 12 - t : t < 18 ? 18 - t : 1;
    const pause = clamp((ahead - 0.056) / 0.085) + clamp(1 - ahead / 0.007);
    const combined = tone(dry * pause + room[i], cutoff, 1.37, 0);
    sub += 0.0023 * (combined - sub);
    channel[i] = combined - sub;
  }
  return channel;
}

function finish() {
  const channels = [mix(0), mix(1)];
  const wave = Buffer.alloc(44 + samples * 4);
  wave.write("RIFF");
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write("WAVEfmt ", 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(2, 22);
  wave.writeUInt32LE(rate, 24);
  wave.writeUInt32LE(rate * 4, 28);
  wave.writeUInt16LE(4, 32);
  wave.writeUInt16LE(16, 34);
  wave.write("data", 36);
  wave.writeUInt32LE(wave.length - 44, 40);
  // A linear slowdown in speed gives a quadratic playhead. The last chord stays on time.
  const brake = 0.39;
  const read = (data, n, pointer, fade) => (data[n] + ((data[n + 1] ?? 0) - data[n]) * (pointer - n)) * fade;
  let detector = 0;
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    const stopping = t >= 21 && t < 22;
    const p = clamp((t - 21) / brake);
    const pointer = stopping ? rate * (21 + brake * (p - 0.5 * p * p)) : i;
    const n = Math.floor(pointer);
    const fade = stopping ? clamp((1 - p) * 1.9) : clamp((23.69 - t) / 0.43);
    const l = read(channels[0], n, pointer, fade);
    const r = read(channels[1], n, pointer, fade);
    const power = (l * l + r * r) * 0.5;
    detector += (power - detector) * (power > detector ? 0.0018 : 0.00018);
    const gain = 0.898 / Math.max(1, (detector / 0.072) ** 0.16);
    for (let k = 0; k < 2; k++) {
      const value = Math.round(25100 * Math.tanh((k ? r : l) * gain));
      if (!Number.isFinite(value)) throw new Error("Invalid sample " + i);
      wave.writeInt16LE(value, 44 + i * 4 + k * 2);
    }
  }
  return wave;
}

try {
  if (process.argv.length !== 3 || extname(process.argv[2]).toLowerCase() !== ".wav") {
    throw new Error("Usage: node groove.mjs NEWFILE.wav");
  }
  const output = resolve(process.argv[2]);
  if (existsSync(output) || !statSync(dirname(output)).isDirectory()) throw new Error("Choose a new WAV in an existing folder.");
  kit = pair();
  low = pair();
  band = pair();
  send = pair();
  delay = pair();
  duck = lane();
  arrange();
  writeFileSync(output, finish(), {flag: "wx"});
  process.stdout.write(samples + " stereo samples at " + rate + " Hz. " + frames + " frames at 30 fps.\n");
} catch (error) {
  process.stderr.write("Groove failed. " + error.message + "\n");
  process.exitCode = 1;
}
