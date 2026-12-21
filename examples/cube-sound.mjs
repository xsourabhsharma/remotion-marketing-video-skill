import {existsSync, statSync} from "node:fs";
import {dirname, extname} from "node:path";
import {instruments} from "./instruments.mjs";

const target = process.argv[2];
if (process.argv.length !== 3 || extname(target).toLowerCase() !== ".wav" || !statSync(dirname(target)).isDirectory()) {
  throw new Error("Usage: node cube-sound.mjs NEW_OUTPUT.wav");
}
if (existsSync(target)) throw new Error("Choose a fresh path for the cube score.");

const band = instruments(1320);
const {play, room, hz, sin, decay, band: noiseBand, contact, slide, keys, bass, kick, shaker, string} = band;
function maple(frame, key, volume = 1, pan = 0, sustain = 1) {
  const f = hz(key);
  const noise = noiseBand();
  play(room, frame, 1.27 * sustain, .184 * volume, pan, t => {
    const x = t * f + .029 * (1 - decay(t, 314));
    const strike = noise(.031, .75) * decay(t, 155);
    const ring = sin(3.993*x) * .29 * decay(t, 21) + sin(9.71*x) * .091 * decay(t, 34);
    return (sin(x) + .07*sin(2.004*x)) * decay(t, 5.45/sustain) + ring + .66*strike;
  }, .00061);
  play(room, frame + 5.7, 1.1, .027 * volume, -pan, t => sin(t*f*.998) * decay(t, 5.94), .012);
}

function tap(frame, level, pan, tune = 1) {
  const hiss = noiseBand();
  contact(frame, level, pan, tune);
  play(room, frame, .18, .116*level, pan, t => {
    const x = t * tune;
    return (sin(364*x) + .51 * sin(621*x)) * decay(t, 53)
      + .47 * sin(971*x) * decay(t, 70) + .35 * hiss(.042, .76) * decay(t, 82);
  });
}

// Each bar lasts sixty frames. Leave space around the two explanations.
const chords = [
  [38,54,61,64,69], [43,54,59,62,69], [47,57,62,66,69], [45,55,59,64,69],
  [38,54,61,64,69], [42,52,57,61,66], [43,54,59,62,69], [45,55,59,61,64],
  [47,54,57,62,66], [45,55,59,61,66], [38,54,61,64,69], [43,54,59,62,69],
  [40,55,59,62,66], [45,55,59,61,64], [47,54,57,62,66], [42,52,57,61,66],
  [43,54,59,62,69], [40,55,59,62,66], [45,55,59,61,64], [45,52,55,61,66],
  [38,54,61,64,69], [38,54,57,64,69],
];
chords.forEach(([root,...notes], i) => {
  const frame = i*60;
  const moving = i>=3 && i<10 || i>=14 && i<19;
  const weight = moving ? .87 : .64;
  keys(frame, notes, moving ? 30 : 52, .94, .5);
  bass(frame, root, moving ? 14 : 25, weight);
  if (i===21) return;
  string(frame + 7.9, notes[1], 19, .79, -.42);
  string(frame + 22.9, notes[2], 17, .67, .32);
  keys(frame + 38.1, [notes[1],notes[2],notes[3]], 15, .48, .43);
  if (moving) {
    kick(frame, .62);
    kick(frame + 37.8, .33);
    bass(frame + 23, root + 12, 5.7, .48);
    bass(frame + 37.8, root + 7, 10.4, .66);
    for (let e = 0; e < 8; e++) {
      shaker(frame + e*7.5 + (e%2)*.46, e%2 ? .88 : .43, e%2 ? .24 : -.28);
    }
    for (const offset of [15,45]) {
      tap(frame + offset, .42, -.26, .65);
      string(frame + offset + .24, notes[0], 9.4, .85, .29, true);
    }
  } else if (i>0) {
    bass(frame + 31, root+7, 11, .44);
    string(frame + 46, notes[3], 13, .59, -.31);
  }
});

const motif = [74, 76, 78, 81, 83];
function figure(start, beats, notes, level, pan) {
  beats.forEach((off, i) => maple(start + off, notes[i], level*(i%3 ? .82 : 1), pan + .05*i, 1.18));
}
figure(0, [0, 8, 15, 30, 38], motif, 1.14, -.21);
slide(15, 20, .9, -.53);
for (let n=0; n<5; n++) {
  const time = 51+6*n;
  tap(time, .95, .36, .94-.057*n);
  maple(time, [83,81,78,76,74][n], .83, .32);
}
kick(75, .85);
slide(94, 37, 1.18, -.42);
for (const t of [98,117,136]) {
  figure(t, [0,3,6], [66,69,74], .48, -.48);
}
figure(150, [0, 12, 24, 37.5], [78,76,73,69], .93, -.16);
for (let i=0; i<5; i++) {
  const land = 229+9*i;
  tap(land, 1.02, -.73+.365*i, 1.5-.18*i);
  maple(land, motif[i], .89, -.7+.35*i);
}
figure(270, [0, 15, 23, 30, 45], [81,78,76,74,73], .92, -.33);
const starts = [330,360,405,465,525,600];
for (let k = 1; k <= 5; k++) {
  const begin = starts[k-1], time = starts[k]-begin;
  const count = k**3;
  slide(begin+3, time-8, .92, -.2);
  maple(begin, motif[k-1]-12, .88, -.61);
  for (let j=0; j<count; j++) {
    const at = begin + 25 + j / Math.max(1, count-1) * (time-29);
    const accent = j % (k*k) === 0;
    tap(at, accent ? .75 : .49/Math.sqrt(k), .15+.52*(j%k)/k, .87+.074*k+.014*(j%7));
    if (accent) maple(at, motif[(k-1+j/(k*k))%5], .72, .34, .78);
  }
}
for (let i=0; i<5; i++) {
  maple(613+i*9, motif[i], 1.07, .14+i*.11);
  tap(613+i*9, .49, .14+i*.11);
}
figure(660, [0, 8, 15, 24, 30], [78,81,83,86,90], .83, -.32);
slide(687, 16, .68, -.32);
slide(726, 34, 1.24, .46);
tap(765, 1.06, .62, .68);
figure(764, [0,15,30,38], [71,74,76,78], .78, .21);
slide(840, 36, 1.66, .23);
slide(882, 37, 1.24, -.08, true);
figure(848, [0,8,15,22,30], [83,81,78,76,74], .85, .31);
figure(900, [0,8,15,22,30], motif, .83, -.42);
for (let i=0; i<5; i++) {
  const pan = -.68+.34*i;
  tap(981+6*i, .98, pan, .78+i*.12);
  maple(981+6*i, motif[i], .96, pan);
  slide(1053+9*i, 32, .48, -pan);
  tap(1090+9*i, 1.11, .47, .76+.082*i);
  maple(1090+9*i, motif[4-i], 1, .34);
}
figure(1140, [0,15,23,30,45], [73,76,78,81,85], .83, -.31);
figure(1200, [0,9,15,30,38], motif, 1, -.39);
keys(1245,[50,57,66,69,76],43,1.09,.56);
maple(1245,86,1.14,.08,2.25);
slide(1245,16,.82,-.34);
band.save(target);
