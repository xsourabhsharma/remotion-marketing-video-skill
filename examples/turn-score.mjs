import {lstatSync, writeFileSync} from "node:fs";

const out = process.argv[2];
if (process.argv.length !== 3 || !/\.wav$/i.test(out)) {
  throw new Error("Usage: node turn-score.mjs NEW.wav");
}
if (lstatSync(out, {throwIfNoEntry: false})) throw new Error("Refusing to overwrite " + out);

const rate = 48000, count = rate * 16, tau = 2 * Math.PI;
const left = new Float32Array(count), right = new Float32Array(count);
const hz = note => 440 * 2 ** ((note - 69) / 12);
let seed = 4749;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}

// Fractional frames let a catch rebound a few milliseconds after the hit.
function lay(frame, seconds, gain, pan, voice) {
  const start = Math.round(frame * 1600), size = Math.round(seconds * rate);
  const l = gain * Math.sqrt(1 - pan), r = gain * Math.sqrt(1 + pan);
  for (let j = 0; j < size && start + j < count; j++) {
    const v = voice(j / rate, j / size) * Math.min(1, (size - j) / 320);
    left[start + j] += l * v;
    right[start + j] += r * v;
  }
}

function strike(frame, pitch, amp, pan, length = 0.36) {
  let prev = 0;
  lay(frame, length, amp, pan, (t,u) => {
    const p = tau * pitch * t, n = noise(), edge = n - prev;
    prev = n;
    return Math.min(1, 6800*t) * (0.71 * edge * Math.exp(-215*t)
      + 0.83 * Math.sin(p) * Math.exp(-7*u) + 0.58 * Math.sin(2.713*p) * Math.exp(-10*u)
      + 0.34 * Math.sin(5.24*p) * Math.exp(-15*u)
      + 0.31 * Math.sin(0.397*p) * Math.exp(-23*u));
  });
}

// Short sliding contact, two uneven rebounds and a high, thin sympathetic ring.
function catchPlate(frame,amp,pan) {
  const s = 1+noise()*0.09;
  let prev=0;
  lay(frame,0.23,amp,pan,(t) => {
    const p = tau*t*s, hit=noise();
    prev+=0.58*(hit-prev);
    const clicks = Math.exp(-190*t)+0.48*Math.exp(-660*Math.abs(t-0.009*s))
      +0.21*Math.exp(-570*Math.abs(t-0.021*s));
    return 2.7*prev*clicks + 0.23*Math.sin(1521*p)*Math.exp(-38*t)
      + 0.19*Math.sin(3403*p)*Math.exp(-47*t) + 0.11*Math.sin(4537*p)*Math.exp(-36*t)
      + 0.52*Math.sin(228*p)*Math.exp(-128*t);
  });
}

function weight(frame, pitch, amp) {
  lay(frame, 0.77, amp, 0, t => Math.sin(tau*(pitch*t + 1.56*(1-Math.exp(-80*t))))
    * Math.exp(-8.4*t) * Math.min(1,t*1200));
}

function key(frame, note, amp, duration = 1.1, pan = 0) {
  const pitch = hz(note);
  lay(frame, duration, amp, pan, (t,u) => {
    const p = tau*pitch*t;
    return Math.min(1,260*t) * Math.exp(-4.1*u)
      * (0.72*Math.sin(p) + 0.28*Math.sin(1.003*p) + 0.4*Math.sin(2.002*p)*Math.exp(-7*u)
      + 0.19*Math.sin(3.015*p)*Math.exp(-13*u) + 0.075*Math.sin(6.04*p)*Math.exp(-33*u));
  });
}

// A bow drawn across the low strings. Each desk enters slightly late.
function bow(frame, end, notes, amp) {
  notes.forEach((note,i) => {
    const pitch = hz(note), delay = 0.6*i;
    lay(frame+delay,(end-frame-delay)/30,amp/(1+0.34*i),i%2 ? 0.43 : -0.38, (t,u) => {
      const p = tau*pitch*t + 0.065*Math.sin(28*t+i);
      return Math.sin(Math.PI*u)**0.76 * (0.72*Math.sin(p)+0.31*Math.sin(1.005*p)
        + 0.31*Math.sin(2*p)+0.11*Math.sin(3*p)+0.05*Math.sin(5*p));
    });
  });
}

// Broad bearing noise passes the lens. The brass teeth run at a separate speed.
function pass(a,b,amp,side) {
  let low = 0, high = 0;
  lay(a,(b-a)/30,amp,side,(t,u) => {
    const rise = Math.sin(Math.PI*u);
    high += (noise()-high)*(0.045+0.22*rise**3);
    low += (high-low)*0.018;
    return rise**1.8 * ((high-low)*1.1 + low*1.12);
  });
}
function roll(a,b,side) {
  pass(a,b,0.16,side);
  pass(a+6,b+1,0.115,-side);
  for (let i=0;i<18;i++) {
    const u = i/18;
    const f = a+(b-a-1.4)*(1-(1-u)**1.53);
    catchPlate(f,0.037+0.047*u,side*(1-2*u));
    strike(f,209+38*noise(),0.048+0.034*u,side*(1-2*u),0.078);
  }
}
function lock(frame,note,amp) {
  catchPlate(frame,0.29*amp,-0.2);
  catchPlate(frame+0.78,0.145*amp,0.42);
  weight(frame, hz(note-12),0.61*amp);
  strike(frame,233,0.34*amp,-0.11,0.58);
  strike(frame+0.29,607,0.17*amp,0.38,0.22);
  strike(frame+1.05,hz(note+36),0.121*amp,-0.32,1.65);
  key(frame,note,0.32*amp,2.4);
}

// LOOK. A row of short, changing resonances becomes a three-note figure.
[0,3.5,6,10,12.4,14.6,19,23,26,27.8,29.4,32,34].forEach((f,i) => {
  catchPlate(f,i%3===0?0.225:0.147,i/10-0.6);
  strike(f,hz([62,69,65,74,69,65][i%6]),i%3===0?0.211:0.12,i/10-0.6,0.21);
  strike(f+0.39,931+noise()*115,0.061,0.3,0.081);
});
weight(0,66,0.41);
weight(19,78,0.27);
bow(2,44,[45,50],0.096);
lock(45,38,0.98);
bow(46,114,[50,57,65,76],0.119);
for (const [f,n] of [[48,57],[56,64],[64,65],[76,69],[90,57],[101,64],[110,65]]) {
  key(f,n,0.138,1.21,(n-63)/19);
}
strike(78,347,0.17,-0.4);
catchPlate(78,0.142,-0.44);
key(78,34,0.24,2.1);
pass(76,112,0.092,-0.43);
bow(93,149,[46,53,62,64],0.127);
roll(111,150,0.69);
[112,126,135,141].forEach((f,i) => weight(f,68-i*4,0.31-i*0.033));

// AGAIN. A low shelf of sound falls away for the dry macro cut.
lock(150,41,1.15);
bow(150,193,[48,57,60,67],0.114);
key(153,60,0.14,1.72,-0.32);
key(161,69,0.115,1.51,0.32);
key(172,67,0.13,1.21,0.07);
strike(193,227,0.21,-0.1,0.12);
catchPlate(193,0.228,0.14);
strike(193.53,806,0.096,0.26,0.1);
pass(193,205,0.072,0.15);
pass(205,246,0.08,-0.5);
[206,208.5,211,215,217,221,226,229.5,236,241,248].forEach((f,i) => {
  const pitch = hz([81,86,88,77,81,74,76,81,72,69,64][i]);
  strike(f,pitch,0.084+0.02*noise(),Math.sin(i*2.3)*0.79,0.49+i*0.08);
  key(f+0.13, [69,74,76,65,69,62,64,69,60,57,52][i],0.045,0.78,0.1);
});

bow(243,300,[33,45,52,62],0.135);
roll(254,300,-0.6);
[256,271,282,290].forEach((f,i) => key(f,[45,52,57,64][i],0.18,0.84));
lock(300,38,1);
bow(301,354,[50,57,65],0.125);
[318,320,326,334,339,342].forEach((f,i) => {
  catchPlate(f,0.081,i/6-0.4);
  strike(f, hz([74,81,77,76,69,74][i]),0.108,(i%2?1:-1)*0.48,0.194);
});
key(319,57,0.138);
key(334,64,0.142);
pass(344,400,0.155,-0.42);
pass(357,403,0.128,0.39);
bow(341,400,[34,46,53,62,64],0.137);
key(345,34,0.23,1.96);
key(368,45,0.19,1.64);
key(382,52,0.135,1.02);
lock(400,38,1.08);
bow(400,474,[50,57,64,66],0.087);
[57,62,66,76].forEach((n,i) => key(401+i*1.21,n,0.132-i*0.016,2.5,i/4-0.42));
strike(405.2,1174.66,0.067,0.38,1.85);

// Crossed, damped reflections. Keep the center close and the tails wider.
for (const [a,b] of [[1399,1753],[3323,3929],[5381,6271]]) {
  let x=0,y=0;
  for (let i=b;i<count;i++) {
    x+=0.29*(left[i-a]-x);
    y+=0.29*(right[i-b]-y);
    left[i]+=0.167*y;
    right[i]+=0.167*x;
  }
}

const wav=Buffer.alloc(44+count*4);
wav.write("RIFF",0);
wav.writeUInt32LE(wav.length-8,4);
wav.write("WAVEfmt ",8);
wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20);
wav.writeUInt16LE(2,22);
wav.writeUInt32LE(rate,24);
wav.writeUInt32LE(rate*4,28);
wav.writeUInt16LE(4,32);
wav.writeUInt16LE(16,34);
wav.write("data",36);
wav.writeUInt32LE(count*4,40);
// Reserve intersample headroom for the very short contact transients.
const drive=1.525;
function sample(channel,i,fade) {
  const value = i>0 && i<count-1
    ? 0.75*channel[i]+0.125*(channel[i-1]+channel[i+1]) : channel[i];
  return Math.round(32767*0.68*fade*Math.tanh(drive*value));
}
for (let i=0;i<count;i++) {
  const fade=Math.min(1,(count-i-1)/(rate*0.4));
  wav.writeInt16LE(sample(left,i,fade),44+4*i);
  wav.writeInt16LE(sample(right,i,fade),46+4*i);
}
writeFileSync(out,wav,{flag:"wx"});
