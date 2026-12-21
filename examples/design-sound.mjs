import {instruments} from "./instruments.mjs";
import {angleAt, correction, keystrokes, pace, question, venue} from "./DesignTime.ts";

if (process.argv.length !== 3 || !process.argv[2]?.toLowerCase().endsWith(".wav")) {
  throw new Error("Usage: node design-sound.mjs NEW_MIX.wav");
}

const {play, touch, room, band, roll, noise, sin, hz, decay, kick, snare, hat, shaker, bass, keys,
  string, hook, contact, drop, slide, type, chime, save} = instruments(pace.frames);
const harmony = [
  [41, [56, 60, 63, 67]], [46, [56, 60, 62, 65]], [37, [53, 56, 60, 63]], [36, [52, 58, 62, 65]],
  [41, [55, 60, 63, 68]], [44, [55, 58, 60, 63]], [46, [56, 60, 62, 65]], [36, [55, 58, 61, 64]],
  [37, [53, 56, 60, 63]], [39, [55, 58, 61, 65]], [36, [52, 55, 58, 62]], [41, [56, 60, 63, 67]],
  [46, [56, 60, 62, 65]], [39, [55, 58, 61, 65]], [44, [55, 58, 60, 63, 70]],
];

const groove = (bar, at) => bar * 64 + at + (at % 8 === 4 ? 0.47 : 0);
for (let bar = 0; bar < 14; bar++) {
  const at = n => groove(bar, n);
  const [root, chord] = harmony[bar];
  const soft = [0, 2, 5, 7, 8, 10, 13].includes(bar);
  const plays = (step) => {
    const f = at(step);
    return ![[123, 156], [160, 190], [316, 340], [440, 463], [501, 557], [672, 702], [862, 896]].some(([a, b]) => f >= a && f <= b);
  };
  for (const n of (bar % 2 ? [0, 20, 28, 38, 56] : [0, 24, 32, 44])) {
    if (!plays(n)) continue;
    kick(at(n), (soft ? 0.69 : 0.92) * (n === 0 ? 1 : 0.83));
  }
  if (bar > 0) {
    for (const n of [16, 48]) if (plays(n)) snare(at(n) + 0.31, soft ? 0.52 : 0.82);
    if (bar % 3 === 1 && plays(60)) snare(at(60) + 0.4, 0.23);
    for (let j = 0; j < 16; j++) {
      const n = j * 4;
      if (!plays(n)) continue;
      if (j % 2 === 0 || (j === 13 && !soft)) hat(at(n) + roll() * 0.25,
        (soft ? 0.69 : 0.98) * (n % 16 === 8 ? 1.04 : 0.58), n === 56 && !soft);
      if (bar > 2 && !(soft && j % 2)) shaker(at(n) - 0.35 + noise() * 0.19,
        (bar > 10 ? 1.12 : 0.78) * (j % 4 === 2 ? 0.78 : 0.46), j % 2 ? 0.48 : -0.11);
    }
  }

  const lowLine = bar % 2 === 0
    ? [[0, 0, 11, 0.99], [12, 12, 5, 0.73], [24, 7, 6, 0.78], [32, 0, 11, 1.05], [44, 12, 4, 0.72],
      [52, 10, 7, 0.76], [60, 7, 4, 0.7]]
    : [[0, 0, 17, 0.98], [20, 7, 4, 0.81], [28, 10, 9, 0.87], [38, 12, 5, 0.78],
      [48, 7, 5, 0.9], [56, 0, 7, 0.72]];
  for (const [n, offset, length, volume] of lowLine) {
    if (plays(n) && !(bar === 0 && n < 31)) bass(at(n) + 0.19, root + offset, length, volume * (soft ? 0.7 : 1), n === 0 ? -1.1 : 0);
  }
  if (plays(0)) keys(at(0), chord, bar % 2 === 0 ? 20 : 12, soft ? 0.93 : 1.08);
  for (const n of bar % 2 === 0 ? [24, 44] : [20, 40, 56]) {
    if (plays(n)) keys(at(n) + 0.1, chord.slice(1), n === 40 ? 8 : 6, n > 32 ? 0.69 : 0.78);
  }
  for (const n of [8, 12, 24, 36, 40, 56]) {
    if (plays(n) && bar > 0 && (!soft || n < 36)) {
      const muted = n % 8 !== 0;
      [chord[1], chord[2], chord[3] + 12].forEach((pitch, i) => string(at(n) + 0.2 * i, pitch,
        muted ? 2.3 : 6.9, 0.88 - i * 0.13, bar % 2 ? 0.4 : -0.46, muted));
    }
  }
}

for (const [at, note, frames, gain, bend] of [
  [1, 72, 8, 0.69, -2], [9.3, 75, 6, 0.62, 0], [19.3, 79, 15, 0.76, 1.6],
  [82, 74, 9, 0.52, -1], [92.2, 72, 9, 0.42, 0], [104, 68, 14, 0.55, 0],
  [217, 67, 7, 0.82, -1.6], [224, 70, 6, 0.71, 0], [232.4, 72, 11, 0.89, 1.7],
  [244.7, 64, 7, 0.75, 0], [256.1, 65, 21, 0.92, -1.4], [289, 72, 12, 0.58, 0],
  [373, 63, 7, 0.63, 0], [380.7, 67, 4, 0.55, 0], [384, 68, 13, 0.79, -1.85],
  [400, 72, 9.5, 0.61, 0], [420.5, 70, 6, 0.8, 0], [428.7, 65, 11, 0.7, 1.5],
  [456, 67, 13, 0.72, -1.6], [476.1, 64, 7, 0.63, 0], [484, 62, 8, 0.58, -1],
  [567, 65, 6, 0.55, 0], [576, 67, 15, 0.78, -0.6], [600.2, 63, 8, 0.67, 0],
  [704, 72, 10, 0.78, -2.5], [716.1, 75, 6, 0.78, 0], [726.2, 79, 19, 0.91, 1.6],
  [752, 77, 9, 0.78, 0], [764.1, 75, 5, 0.74, 0], [768.1, 74, 11, 0.89, -0.71],
  [780.4, 72, 5, 0.7, 0], [788.2, 68, 11, 0.88, -1.6], [804.8, 70, 8, 0.66, 0],
  [816.2, 72, 11, 0.85, 0], [828.1, 74, 5, 0.7, 0], [832, 75, 18, 0.94, -1.2],
]) hook(at, note, frames, gain, bend);

keys(158.9, [52, 56, 61, 65], 7, 0.7);
keys(186.1, [52, 58, 62, 67], 16, 0.68);
keys(335.9, [55, 58, 60, 63], 9, 0.72);
keys(512.1, [53, 56, 60, 63], 29, 0.82);
keys(679.9, [52, 58, 62, 65], 14, 0.78);
keys(896, [48, 55, 58, 63], 14, 0.59);
keys(922, harmony[14][1], 52, 0.82);
bass(922, 44, 36, 0.78, -0.45);
hook(910, 67, 8, 0.6, -1.3);
hook(921.7, 72, 20, 0.68, 0.81);
string(934, 75, 25, 0.60, -0.19);

slide(0, 32, 0.68, 0.38);
slide(5, 26, 0.82, -0.49);
contact(1, 0.65, 0.27);
contact(pace.attach, 1.1, -0.31, 0.74);
drop(pace.attach + 2, 410, 742, 0.83, -0.26);
type(keystrokes, question, -0.128);
type(correction, venue, 0.19);
contact(pace.send, 1.07, 0.38, 0.73);
drop(pace.send + 0.42, 689, 188, 1.24, 0.31);
slide(157.1, 24, 1.44, 0.3);
slide(172, 44, 0.82, -0.45);
for (let i = 0; i < 44; i++) {
  const p = i / 43;
  const at = 175 + 39 * (1 - (1 - p) ** 1.57);
  contact(at, 0.29 + p * 0.3, 1.31 * (p - 0.5), 0.53 + p * 1.83);
}
contact(215, 1.24, 0.12, 0.63);
chime(215.2, hz(72), 0.65, 0.06);
slide(210, 15, 0.72, 0.46, true);
slide(235, 49, 0.66, -0.26);
drop(276, 628, 449, 0.78, -0.45);
slide(295, 33, 0.72, -0.36);
contact(pace.drag, 1.06, -0.23);
drop(pace.drag + 0.35, 370, 686, 0.76, -0.23);
slide(337, 36, 0.66, -0.26);
for (let i = 1; i < 120; i++) {
  const a = angleAt(i);
  if (Math.floor(angleAt(i - 1) / 3) !== Math.floor(a / 3)) {
    const big = Math.floor(a / 3) % 5 === 0;
    contact(pace.drag + i, big ? 0.78 : 0.32, i / 100 - 0.64, big ? 0.82 : 1.32);
  }
}
for (const side of [-1, 1]) {
  const friction = band();
  play(touch, pace.drag, 4, 0.095, side * 0.53, (t, p) => {
    const speed = Math.sin(Math.PI * p);
    return (friction(0.013, 0.155) * 0.58 + sin(50 * t - 19 * Math.sin(1.57 * t) + 0.21 * side) * 0.35) * speed ** 1.4;
  });
}
slide(413, 42, 0.69, 0.32);
contact(pace.release, 1.14, 0.33, 0.71);
drop(pace.release + 0.6, 256, 532, 0.91, 0.33);
chime(pace.release, hz(79), 0.43, 0.3);
slide(471, 36, 0.72, 0.46);
contact(pace.select - 3, 0.81, 0.17, 1.13);
contact(pace.select, 0.94, 0.16, 1.24);
contact(pace.enter, 1.03, 0.36, 0.72);
drop(pace.enter + 0.3, 433, 812, 0.62, 0.23);
slide(566, 36, 0.68, 0.26);
contact(pace.open, 1.1, 0.29);
for (const [i, pitch] of [493, 586, 685].entries()) {
  drop(pace.open + i * 1.8, pitch * 0.6, pitch, 0.6, (i - 1) * 0.47);
}
contact(pace.choose, 1.05, 0.34);
slide(677, 31, 1.39, 0.4);
slide(695, 31, 1.13, -0.51, true);

for (const side of [-1, 1]) {
  const air = band();
  play(room, 669, 7.92, 0.186, side * 0.72, (t, p) => {
    const gust = Math.sin(p * Math.PI) ** 0.56 * (0.68 + 0.32 * sin(t * 0.29 + side * 0.08));
    return (air(0.001, 0.039) * 1.43 + sin(49.7 * t + side * 0.27) * 0.061) * gust;
  });
}
for (const frame of [697, 870]) {
  const rattle = band();
  play(room, frame, 1.09, 0.229, frame === 697 ? -0.47 : 0.53, (t, p) =>
    (1.78 * rattle(0.006, 0.064) + 0.25 * sin(86 * t - 15 * t * t)) * Math.sin(Math.PI * p) ** 2);
}
for (let i = 0; i < 10; i++) {
  const at = 702 + 13.2 * i + i * i * 0.59;
  const k = 0.25 + 0.43 * Math.sin(Math.PI * i / 9);
  const pan = 0.48 - 0.113 * i;
  for (const offset of [0, 2.32]) {
    const thud = band();
    play(room, at + offset, 0.46, 0.119 * k, pan, t => (sin(71 * t) * 0.79 + sin(263 * t) * 0.27 +
      thud(0.011, 0.35) * 1.23) * decay(t, 14));
  }
}
for (const [f, pan] of [[691, -0.4], [692.4, 0.4]]) {
  play(room, f, 6.64, 0.063, pan, (t, p) => {
    const line = 62 * t + 0.09 * t - 1.1 * t * t;
    return (sin(line) + 0.26 * sin(2.017 * line) + 0.09 * sin(6.01 * line) +
      0.042 * sin(17.44 * line + sin(4.07 * t))) * (0.65 + 0.35 * sin(t * 0.25)) * Math.sin(Math.PI * p);
  });
}
slide(862, 38, 1.29, 0.29);
contact(896.1, 0.88, -0.19, 0.74);
const nib = band();
play(touch, 900, 1.02, 0.096, 0, (t, p) => nib(0.12, 0.61) *
  (0.46 + 0.34 * sin(8.3 * t + sin(t * 3)) + 0.2 * sin(27 * t)) * Math.sin(Math.PI * p));
drop(928, 650, 950, 0.56, 0.14);
chime(927.7, hz(75), 0.57, 0.24);

save(process.argv[2]);
