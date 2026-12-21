import {writeFileSync} from "node:fs";
import {ocean} from "./Shoal.ts";

if (process.argv.length !== 3 || !process.argv[2].toLowerCase().endsWith(".wav")) {
  throw new Error("Usage: node shoal-sound.mjs NEW_FILE.wav");
}
const sr=48000;
const n=sr*ocean.frames/ocean.fps;
const channels=[new Float64Array(n),new Float64Array(n)];
let seed=54917;
const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const tau=2*Math.PI;
const sin=x=>Math.sin(tau*x);
const env=x=>Math.min(1,Math.max(0,x));
const fade=(t,r)=>Math.exp(-t*r);
const note=x=>440*2**((x-69)/12);
function layer(f,seconds,gain,pan,attack,release,wave) {
  const start=Math.round(f*sr/ocean.fps);
  const count=Math.round(seconds*sr);
  const left=gain*Math.sqrt(1-pan);
  const right=gain*Math.sqrt(1+pan);
  for(let i=0;i<count;i++){
    const t=i/sr;
    const level=env(t/attack)*env((seconds-t)/release);
    const value=wave(t,i/count)*level;
    const k=(start+i+n)%n;
    channels[0][k]+=left*value;
    channels[1][k]+=right*value;
  }
}
function current(f,frames,gain,pan,lift) {
  let lo=0,hi=0,haze=0,bubble=0;
  layer(f,frames/ocean.fps,gain,pan,.15,.35,(t,p)=>{
    const a=Math.sin(Math.PI*p);
    const b=lift?Math.pow(a,2.8):.71+.22*sin(t*.63+pan);
    const r=rnd()*2-1;
    lo+=(r-lo)*.002;
    hi+=(r-hi)*(.024+.067*b);
    haze+=(hi-haze)*.035;
    bubble+=(haze-bubble)*.013;
    return (3.74*(haze-lo)+.42*hi+4.9*bubble)*b*(.87+.13*sin(1.16*t+.41*sin(t*1.92)+pan));
  });
}
for(const side of [-1,1]){
  current(-20,341,.105,side*.72,false);
  current(18+side*7,78,.45,side*.67,true);
  current(68+side*3,68,.23,side*.54,true);
  current(137+side*8,52,.19,side*.49,true);
  current(171+side*5,81,.58,side*.75,true);
  current(214-side*4,46,.21,side*.43,true);
}
function ping(f,key,level,pan) {
  const r=note(key);
  for(const [offset,gain,position] of [[0,1,pan],[7.4,.33,-pan],[15.2,.18,pan],[22.8,.086,-pan]]){
    layer(f+offset,2.68,level*gain,position,.013,.28,t=>{
      const a=r*t+.019*sin(t*3.12)+.021*sin(t*4.74);
      return sin(a)*fade(t,2.05)+.43*sin(2.002*a)*fade(t,4.16)+.21*sin(4.096*a)*fade(t,7.5);
    });
  }
}
ping(1,78,.102,-.25);ping(16,81,.075,.26);ping(27,76,.069,-.15);
ping(73,76,.054,.44);ping(93,85,.068,-.27);
ping(132,81,.047,.32);ping(143,80,.063,.09);ping(160,76,.051,-.52);
ping(239,81,.068,.38);ping(257,78,.087,-.2);ping(272,73,.055,.05);
function choir(f,duration,keys,volume) {
  for(const [j,pitch] of keys.entries()) for(const side of [-1,1]) {
    const base=note(pitch)*(1+side*(.0006+.00081*rnd()));
    const offset=rnd();
    const bright=base>320?.54:1;
    layer(f+1.9*j+side*1.5,duration,bright*volume,side*(.22+.36*rnd()),.53,1.28,(t,p)=>{
      const wav=base*t+offset+.057*sin(t*3.2+offset)+.018*sin(t*.83+side*.21);
      const breath=.65+.25*sin(.43*t+offset)+.1*sin(t*1.43+side);
      return (sin(wav)+.27*sin(2.003*wav)+.082*sin(3.01*wav))*breath*Math.sin(Math.PI*p)**.84;
    });
  }
}
choir(0,3.24,[42,49,61,68],.031);
choir(25,3.53,[38,45,54,61,64,69],.047);
choir(76,4.2,[33,40,52,59,61,64,71],.062);
choir(126,3.37,[31,47,54,57,62,66],.05);
choir(166,3.78,[35,42,50,57,61,66],.047);
choir(216,3.21,[38,45,52,57,64],.043);
function call(f,len,hz,pan,level) {
  let phase=0;
  layer(f,len,level,pan,.52,.8,(t,p)=>{
    const a=env(p*2.35),b=env((p-.42)*1.75);
    const frequency=hz*(1+1.15*a*a*(3-2*a)-1.25*b*b*(3-2*b)+.027*sin(1.77*t)+.011*sin(t*7));
    phase+=frequency/sr;
    return (sin(phase+.13*sin(phase*1.997))+.31*sin(2*phase)+.10*sin(3.002*phase)+.074*sin(5*phase))*
      (.8+.13*sin(.96*t)) * Math.sin(Math.PI*p)**.81;
  });
}
call(59,4.44,85,-.26,.138);
call(84,3.14,172,.43,.045);
call(141,2.67,71,.4,.101);
call(210,2.14,87,.04,.062);
for(const [f,vol] of [[31,.44],[86,1],[146,.38],[198,.8],[237,.43]]){
  layer(f,2.31,.41*vol,0,.032,.61,t=>{
    const phase=38.4*t+4.15*(1-fade(t,13))+1.94*(1-fade(t,41));
    return (sin(phase)+.36*sin(2.003*phase)*fade(t,4)+.17*sin(3.004*phase))*fade(t,2.1);
  });
}
for(let i=0;i<1530;i++){
  const f=i<790?12+69*rnd():180+63*rnd();
  const pan=(rnd()-.5)*1.7;
  const r=280+4600*rnd()**2.3;
  const k=70+140*rnd();
  layer(f,.105,.011*rnd(),pan,.001,.009,t=>sin(r*t*(1+2.1*t))*fade(t,k));
}
const dry=channels.map(track=>track.slice());
for(const ch of [0,1]){
  for(let tap=0;tap<14;tap++){
    const delay=Math.floor(sr*(.031+.84*(tap/14)**1.89+rnd()*.028));
    let low=0;
    for(let i=-400;i<n;i++){
      const x=dry[(ch+tap)%2][(i+n-delay)%n];
      low+=(x-low)*.103;
      if(i>=0)channels[ch][i]+=low*(.083-tap*.0039);
    }
  }
}
const wav=Buffer.alloc(n*4+44);
wav.write("RIFF");wav.writeUInt32LE(wav.length-8,4);wav.write("WAVEfmt ",8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);wav.writeUInt16LE(4,32);
wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(n*4,40);
for(let ch=0;ch<2;ch++)for(let i=0;i<n;i++){
  const v=Math.round(27000*Math.tanh(channels[ch][i]*1.64));
  if(!Number.isFinite(v))throw new Error("Bad signal at sample "+i);
  wav.writeInt16LE(v,44+i*4+ch*2);
}
writeFileSync(process.argv[2],wav,{flag:"wx"});
process.stdout.write(n+" samples per channel. All sounds synthesized.\n");
