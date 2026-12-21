import {writeFileSync} from "node:fs";

const rate = 48000;
const samples = 18*rate;
const beat = rate/2;
const out = process.argv[2];
if (process.argv.length !== 3 || !/\.wav$/i.test(out)) {
  throw new Error("Usage: node type-beats.mjs NEW_OUTPUT.wav");
}
const l = new Float64Array(samples);
const r = new Float64Array(samples);
const note = n => 440*2**((n-69)/12);
const sin = x => Math.sin(x*2*Math.PI);
const decay = (t,d) => Math.exp(-t*d);
let seed = 785212;
const noise = () => {
  seed = (Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/2147483648-1;
};
function play(at,duration,volume,pan,source,attack = 0.0006) {
  const start = Math.round(at*beat);
  const length = Math.min(samples-start,Math.round(duration*rate));
  const left = volume*Math.sqrt(1-pan);
  const right = volume*Math.sqrt(1+pan);
  for (let j=0;j<length;j++) {
    const t = j/rate;
    const amp = Math.min(1,t/attack,(length-j)/(rate*0.01));
    const value = amp*source(t);
    l[start+j] += value*left;
    r[start+j] += value*right;
  }
}
function kick(at,v=1) {
  play(at,0.41,v*0.61,0,t=>{
    const ph = 47.8*t+1.4*(1-decay(t,46))+0.29*(1-decay(t,230));
    return (Math.tanh(1.72*sin(ph))+0.21*sin(2*ph)*decay(t,19))*decay(t,8.8)
      + (0.14*noise()+0.15*sin(476*t))*decay(t,223);
  });
}
function snap(at,v=1) {
  let prev=0;
  play(at,0.21,v*0.31,0.08,t=>{
    const dx=noise();
    prev += 0.4*(dx-prev);
    const flam = t<0.013 ? decay(t,161) : t<0.021 ? decay(t-0.013,180) : 0.89*decay(t-0.021,22);
    return (sin(183*t+0.25*(1-decay(t,170)))+0.36*sin(391*t))*decay(t,30)
      + (dx-0.64*prev)*flam*1.1;
  });
}
function hat(at,v=1,air=0.06,p=0.21) {
  let prev=0;
  play(at,air*1.75,v*0.106,p,t=>{
    const x=noise();
    prev += 0.68*(x-prev);
    return (1.89*(x-prev)+0.17*sin(6748*t)+0.09*sin(10461*t))*decay(t,3/air);
  });
}
function rubber(at,n,len,v,bend) {
  const hz=note(n);
  play(at,len*0.5,v*0.36,-0.03,t=>{
    const ph = t*hz + 0.004*bend*hz*(1-decay(t,34));
    const overtone = sin(2*ph)*0.43 + sin(3*ph)*0.31 + sin(4*ph)*0.11;
    return Math.tanh(1.44*(sin(ph)+overtone*decay(t,8)))*decay(t,1.8/len);
  },0.003);
}
function brass(at,notes,v,dur=0.55) {
  for (const [i,n] of notes.entries()) {
    const hz = note(n);
    play(at+i*0.003,dur,0.098*v,(i-1.5)*0.31,t=>{
      const x = hz*t-0.055*(1-decay(t,36));
      const wobble = 0.009*sin(4.92*t);
      return (sin(x+wobble+0.28*sin(x*2)*decay(t,15))
        + 0.38*sin(1.004*x-wobble)+0.22*sin(2.001*x)*decay(t,15))*decay(t,3.3/dur);
    },0.004);
  }
}
function knock(at,freq,p,v) {
  play(at,0.12,0.18*v,p,t=>((sin(freq*t)+0.62*sin(freq*1.66*t))*decay(t,57)
    +0.63*noise()*decay(t,118)));
}
function brush(at,span,dir,level) {
  let low=0, high=0;
  play(at,span*0.5,level,dir*0.32,t=>{
    const u = t*2/span, p=dir>0 ? u : 1-u;
    const x=noise();
    low += (0.022+p*0.22)*(x-low);
    high += (0.12+p*0.48)*(x-high);
    return (high-low)*Math.sin(Math.PI*u)**1.5*(0.67+0.33*sin(19*t+p*p*13));
  });
}
const chords = [[53,60,64,69],[51,58,62,67],[48,55,60,64],[50,57,60,65]];
const bars = [0,1,2,0,1,2,3,1,0];
for(const [bar,key] of bars.entries()) {
  const k=4*bar;
  const root=[29,27,24,26][key];
  if(k<32) {
    for (const q of [0,1,2,3]) {
      if([7,8,9,10,15,16,17,18,22,30].includes(k+q)) continue;
      kick(k+q,q%2 ? 0.68 : 0.97);
    }
    if (![1,2,4].includes(bar)) {
      snap(k+1,0.87);
      snap(k+3,0.94);
    }
    if (bar!==2 && bar!==4) {
      for (const offset of [0.5,1.5,1.79,2.5,3.5]) hat(k+offset,offset===1.79 ? 0.42:0.91,
        offset===2.5 ? 0.145 : 0.064,offset===1.79 ? -0.38:0.31);
    }
  }
  if (![2,4,8].includes(bar)) {
    const pattern=bar%2===0
      ? [[0,0,0.73],[0.78,12,0.31],[1.52,0,0.4],[2.28,7,0.31],[2.75,12,0.66],[3.53,7,0.23]]
      : [[0.02,0,0.39],[0.55,0,0.74],[1.76,12,0.21],[2,7,0.87],[3.26,0,0.45]];
    for (const [j,n,len] of pattern) {
      if (k+j<7 || k+j>10 && k+j<15 || k+j>=20) rubber(k+j,root+n,len,0.93,j<1 ? 1.28:-0.9);
    }
    brass(k+0.54,chords[key],0.84);
    if (k!==4 && k!==12) brass(k+2.78,chords[key],0.88,0.37);
  }
}
for (const b of [0.92,2.85,4.92,11.91,13.94,30.52,32.5]) {
  knock(b,298,b<10 ? 0.37:-0.37,1.42);
  knock(b+0.014,647,-0.1,0.65);
  brush(b-0.54,0.54,1,0.24);
}
for(let i=0;i<16;i++) {
  const at=7.6+i*0.136;
  knock(at,365+35*i,-0.73+1.46*i/15,0.92);
  hat(at+0.027,0.83,0.043,-0.64+1.28*i/15);
}
brush(7,3.86,-1,0.25);
brass(7.5,[48,55,60,64],1,1.82);
kick(11,1.14);
rubber(11,24,0.95,1.28,1.35);
brass(11,[48,55,60,64],1.12,0.63);
for (const b of [15,19,22,25.5,27.5]) {
  const dir = b===19 || b===25.5 ? -1:1;
  brush(b,2.4,dir,0.25);
  play(b,1.15,0.17,dir*0.19,t=>{
    const phase=dir===1 ? 86*t+90*t*t : 288*t-90*t*t;
    return (sin(phase)+0.24*sin(phase*2)+0.12*sin(phase*3))*Math.sin(Math.PI*t/1.15)**2;
  });
}
brass(15,chords[3],0.94,1.99);
brass(17.52,chords[1],1.04,0.91);
kick(19);
snap(19,0.85);
rubber(19,27,0.86,1.15,0.94);
for (const [i,n] of [65,67,72,74,72,65,67,60,62,69,72,77,74,69,67,65].entries()) {
  const b=20+i*0.5+(i%2 ? 0.014:0);
  play(b,0.23,0.084,i%2 ? 0.48:-0.33,t=>sin(note(n)*t+0.24*sin(2*note(n)*t)*decay(t,9))*decay(t,15));
}
for (const b of [32,33.5]) {
  kick(b,1.08);
  rubber(b,29,b===32?0.62:1.55,1.18,1.67);
}
brass(33.5,chords[0],1.13,1.16);
knock(33.5,310,0.09,1.75);
for (const [ear,channel] of [l,r].entries()) {
  const source=(ear===0?r:l).slice();
  for (const [time,volume] of [[0.019,0.072],[0.041,0.058],[0.083,0.04],[0.188,0.055],[0.376,0.038]]) {
    let smooth=0;
    const shift=Math.round((time+ear*0.0037)*rate);
    for(let i=shift;i<samples;i++) {
      smooth += 0.43*(source[i-shift]-smooth);
      channel[i] += smooth*volume;
    }
  }
}
const data=Buffer.alloc(44+samples*4);
data.write("RIFF",0);
data.writeUInt32LE(data.length-8,4);
data.write("WAVEfmt ",8);
data.writeUInt32LE(16,16);
data.writeUInt16LE(1,20);
data.writeUInt16LE(2,22);
data.writeUInt32LE(rate,24);
data.writeUInt32LE(rate*4,28);
data.writeUInt16LE(4,32);
data.writeUInt16LE(16,34);
data.write("data",36);
data.writeUInt32LE(samples*4,40);
for(let i=0;i<samples;i++) {
  const fade=Math.min(1,(samples-1-i)/7200);
  for(let ch=0;ch<2;ch++) {
    const x=ch===0?l[i]:r[i];
    if (!Number.isFinite(x)) throw new RangeError("Invalid sample "+i);
    data.writeInt16LE(Math.round(27500*fade*Math.tanh(x*1.13)),44+4*i+2*ch);
  }
}
writeFileSync(out,data,{flag:"wx"});
process.stdout.write("18 seconds stereo at 48 kHz, 120 bpm.\n");
