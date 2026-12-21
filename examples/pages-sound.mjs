import {readFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {instruments} from "./instruments.mjs";
import {moments as cue, wild, vent, brief, follow, writing, second} from "./PagesTime.ts";

if (process.argv.length !== 4 || !process.argv[3].toLowerCase().endsWith(".wav")) {
  throw new Error("Usage: node pages-sound.mjs PREPARED_PAGES_FOLDER NEW_MIX.wav");
}
const {play, touch, room, band, sin, hz, decay, kick, snare, hat, shaker, bass, keys, string, hook,
  contact, drop, slide, type, chime, save} = instruments(cue.frames);

function field(take, at, duration, scale) {
  const data = readFileSync(join(resolve(process.argv[2]), take.name + ".pcm"));
  if (duration > take.frames || data.length !== 3200 * take.frames) throw new Error("Unexpected recording length");
  play(room, at, duration / cue.fps, take.gain * scale, 0,
    (t, p, i) => data.readInt16LE(i * 2) / 32768, 0.065, 0.32);
}

function paper(at, duration, gain, pan) {
  const low = band();
  const high = band();
  play(touch, at, duration / cue.fps, 0.19 * gain, pan, (t, p) => {
    const tension = 0.14 + 0.86 * Math.sin(Math.PI * p ** 1.4) ** 2;
    const fibers = low(0.015, 0.23) + high(0.22, 0.54) * 0.24;
    return (fibers + 0.11 * sin(t * (115 - 30 * p))) * tension * (0.78 + 0.22 * sin(21 * t + 0.55 * sin(43 * t)));
  });
}

function stamp(at, weight, pan) {
  contact(at, weight * 1.27, pan, 0.64);
  const grit = band();
  play(touch, at, 0.43, 0.37 * weight, pan, t => {
    const body = sin(75 * t + 0.54 * (1 - decay(t, 124))) + 0.40 * sin(162 * t) + 0.29 * sin(314 * t);
    return (0.78 * body + 0.91 * grit(0.009, 0.48)) * decay(t, 23);
  });
  contact(at + 1.42, 0.4 * weight, pan * 0.64, 0.92);
}

const chords = [
  [38, [54, 57, 61, 64]], [35, [54, 57, 61, 62]], [31, [50, 54, 57, 59]],
  [33, [52, 55, 59, 61]], [38, [54, 57, 61, 64]], [35, [50, 54, 57, 61]],
];
function bar(at, chord, strength, busy) {
  const [root, tones] = chords[chord];
  keys(at, tones, 21, 0.97 * strength);
  keys(at + 37.7, tones.slice(1), 8, 0.72 * strength);
  for (const [n, offset, duration, level] of [[0, 0, 18, 1], [22.8, 12, 6, 0.69], [37.8, 7, 8, 0.76], [53, 12, 4, 0.48]]) {
    if (!busy && n > 25) continue;
    bass(at + n, root, duration, strength * level, n === 0 ? -0.83 : 0);
  }
  for (const n of busy ? [0, 23, 30, 49] : [0, 30]) kick(at + n, (n === 0 ? 0.86 : 0.59) * strength);
  for (const n of [15, 45]) {
    if (busy) snare(at + n + 0.65, 0.65 * strength);
    else contact(at + n + 0.45, 0.65 * strength, -0.26, 0.93);
  }
  for (let i = 0; i < 8; i++) {
    const n = i * 7.5 + (i % 2 ? 0.36 : 0);
    if (busy && i % 2) hat(at + n, 0.84 * strength, i === 7, -0.35);
    if (busy || i % 2) shaker(at + n, (i % 2 ? 0.79 : 0.49) * strength, i % 2 ? 0.48 : -0.32);
    if (i % 3 === 1 || (busy && i === 6)) {
      tones.slice(1).forEach((note, j) => string(at + n + j * 0.24, note + 12, i === 4 ? 3 : 9,
        strength * (0.94 - j * 0.19), i === 4 ? 0.38 : -0.43, i === 4));
    }
  }
}

field(vent, 0, 50, 0.88);
for (const [at, chord, level, busy] of [
  [26, 0, 0.77, false], [86, 5, 0.7, false], [146, 2, 1.01, true], [206, 3, 0.91, true],
  [453, 5, 0.81, false], [513, 2, 0.94, true], [573, 3, 0.73, false], [633, 4, 0.94, true],
]) bar(at, chord, level, busy);
for (const [at, note, duration, level] of [
  [25, 69, 7, 0.68], [33.8, 73, 6, 0.64], [41, 76, 14, 0.74],
  [145.8, 69, 7, 0.73], [154, 71, 8, 0.77], [161.6, 74, 19, 0.85], [191, 71, 8, 0.68],
  [206.2, 69, 14, 0.59], [243.8, 67, 7, 0.66], [251.6, 69, 6, 0.53], [266, 66, 19, 0.73],
  [453, 66, 6, 0.53], [460.7, 69, 6, 0.64], [468.1, 73, 17, 0.72],
  [529, 71, 7, 0.78], [536.2, 69, 8, 0.82], [551, 67, 15, 0.68],
  [648.5, 69, 7, 0.76], [656.1, 73, 7, 0.76], [663.4, 76, 15, 0.8],
  [678.3, 78, 9, 0.79], [693, 76, 16, 0.8], [709, 74, 9, 0.7],
  [763.3, 69, 7, 0.66], [771, 73, 7, 0.63], [778.3, 74, 29, 0.78],
]) hook(at, note, duration, level, -0.85);
keys(266, chords[0][1], 31, 0.98);
bass(266, 38, 22, 0.85, -0.71);
string(283.7, 69, 22, 0.73, 0.33);
keys(693, chords[2][1], 16, 0.91);
bass(693, 43, 18, 0.9);
keys(708, chords[3][1], 12, 0.83);
bass(708, 45, 12, 0.82);
keys(778.2, [50, 57, 61, 66, 76], 48, 1.02);
bass(778.3, 38, 25, 0.73);
string(787, 69, 25, 0.92, -0.31);

slide(11, 35, 1.07, -0.23);
for (const [i, at] of [39, 46, 53].entries()) {
  contact(at, 0.89, i * 0.33 - 0.33, 0.8 + 0.24 * i);
  paper(at - 8, 8, 0.73, i * 0.4 - 0.4);
}
type(writing, brief, -0.11);
contact(cue.send, 1, 0.45);
drop(cue.send + 0.4, 478, 183, 0.92, 0.39);
slide(145, 23, 1.14, -0.33);
for (let i = 0; i < 8; i++) paper(146 + i * 2.5, 10, 0.45, 0.37 - i * 0.1);
stamp(176, 0.95, 0);
contact(cue.open, 0.92, 0.38, 1.26);
paper(216, 31, 1.06, -0.24);
paper(224, 25, 0.75, 0.27);
stamp(252, 0.87, -0.21);
slide(272, 30, 0.74, -0.24);
contact(cue.listen, 1.12, -0.21);
field(wild, cue.listen, wild.frames, 1.04);
slide(405, 39, 0.54, 0.36);
contact(cue.next, 1.01, 0.28, 1.2);
drop(cue.next + 0.39, 277, 660, 0.82, 0.17);
slide(458, 30, 0.94, 0.36);
slide(505, 25, 1.06, -0.28);
field(vent, cue.steam, vent.frames, 0.54);
contact(528, 0.91, -0.27);
drop(532, 496, 312, 0.68);
contact(cue.edit, 0.83, 0.25);
type(second, follow, 0.15);
contact(cue.print, 1.11, 0.39);
for (const [i, at] of [676, 688, 701].entries()) {
  paper(at - 7, 8, 0.93, 0.42 * (i - 1));
  stamp(at, 0.85, 0.35 * (i - 1));
}
stamp(cue.cancel, 1.32, -0.14);
paper(749, 24, 1.03, -0.39);
slide(748, 25, 1.21, 0.4);
chime(778.4, hz(81), 0.37, 0.1);
save(process.argv[3]);
