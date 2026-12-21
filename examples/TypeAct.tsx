import {useLayoutEffect, useRef} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame} from "remotion";

const W = 1920;
const H = 1080;
const yellow = "#ecfa2f";
const blue = "#98b1ff";
const black = "#14131a";
const ivory = "#fcf7e5";
const ink = {
  P: "M0 0H52C84 0 100 17 100 53C100 90 85 108 52 108H37V160H0ZM37 32V76H49C60 76 63 70 63 54C63 37 59 32 49 32Z",
  U: "M0 0H37V109C37 125 41 130 50 130Q63 130 63 109V0H100V110Q100 162 50 162Q0 162 0 110Z",
  S: "M98 51H62C62 35 58 29 49 29C41 29 37 34 37 41C37 51 42 55 64 65C90 77 100 88 100 113C100 145 84 162 49 162C15 162 0 145 0 108H37C37 125 40 131 51 131C59 131 63 127 63 119C63 107 59 105 36 94C10 82 1 70 1 46C1 14 18 -2 50 -2C82 -2 98 15 98 51Z",
  H: "M0 0H37V61H63V0H100V160H63V96H37V160H0Z",
  L: "M0 0H39V125H100V160H0Z",
};
type Face = "PUSH" | "PULL";
type Ctx = CanvasRenderingContext2D;
const letters: Record<Face, (keyof typeof ink)[]> = {PUSH:["P","U","S","H"], PULL:["P","U","L","L"]};
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const step = (t: number, start: number, end: number) => {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
};
const gate = (t: number, a: number, b: number, c: number, d: number) => step(t,a,b) - step(t,c,d);
const tau = Math.PI * 2;
const faceColor = (face: Face) => face === "PUSH" ? yellow : blue;
const make = (width: number, height: number) => {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const c = el.getContext("2d", {willReadFrequently:true});
  if (!c) throw new Error("Missing paper canvas");
  return c;
};
function cuts() {
  const paths = {P:new Path2D(ink.P), U:new Path2D(ink.U), S:new Path2D(ink.S),
    H:new Path2D(ink.H), L:new Path2D(ink.L)};
  const grain = make(384,360);
  const noise = grain.createImageData(384,360);
  let seed = 78982;
  for (let i=0;i<noise.data.length;i+=4) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const l = seed >>> 31 ? 255 : 0;
    noise.data[i] = noise.data[i+1] = noise.data[i+2] = l;
    noise.data[i+3] = (seed >>> 14) % 14;
  }
  grain.putImageData(noise,0,0);
  function word(c: Ctx, face: Face, x: number, y: number, width: number, height: number,
    color: string, pressure = 0) {
    const widths = [0, 1, 2, 3].map(i =>
      Math.exp(1.38 * pressure * (i-1.5)/1.5));
    const spacing = width * 0.0115;
    const unit = (width - 3 * spacing) / widths.reduce((a,b)=>a+b,0);
    let left = x;
    c.fillStyle = color;
    for (const [i,letter] of letters[face].entries()) {
      const dx = unit * widths[i];
      c.save();
      c.translate(left,y);
      c.scale(dx/100,height/160);
      c.fill(paths[letter],"evenodd");
      c.restore();
      left += dx + spacing;
    }
  }
  const stock = (face: Face) => {
    const c = make(W,H);
    c.fillStyle = faceColor(face);
    c.fillRect(0,0,W,H);
    word(c,face,58,74,1804,932,black);
    return c.canvas;
  };
  return {grain:grain.canvas, word, push:stock("PUSH"), pull:stock("PULL")};
}
type Cuts = ReturnType<typeof cuts>;

function squeeze(c: Ctx, a: Cuts, b: number) {
  const strain = gate(b,0.12,0.91,1.07,1.81)*0.32 + gate(b,1.84,2.82,3.01,3.85)*0.62
    + gate(b,3.85,4.91,5.15,6.87)*0.82;
  const area = W * strain;
  c.fillStyle = yellow;
  c.fillRect(0,0,W,H);
  const w = W-area;
  const count = 7;
  for(let n=count;n>=1;n--) {
    const x = (1-n/count) ** 1.25 * area;
    c.fillStyle = n%2 ? black : yellow;
    c.fillRect(x,0,w,H);
    a.word(c,"PUSH",x+58*w/W,74,1804*w/W,932,n%2 ? yellow : black);
  }
  c.fillStyle=yellow;
  c.fillRect(area,0,w,H);
  a.word(c,"PUSH",area+58*w/W,74,w*1804/W,932,black,strain*0.69);
}

function stretch(c:Ctx,a:Cuts,b:number) {
  const first = gate(b,11,11.94,12.1,12.95);
  const next = gate(b,13,13.92,14.09,14.99);
  const pull = first*0.45 + next*0.79;
  const drift = first*58 - next*89;
  const top = H*0.51*(1-pull);
  const gap = H*pull;
  const base = top+gap;
  const shift = (offset:number) => {
    const scale = 1-Math.abs(drift)/W;
    return [Math.abs(drift)*0.5+offset,scale];
  };
  const [x,w] = shift(-drift*0.5);
  const end = x+drift;
  c.fillStyle = black;
  c.fillRect(0,0,W,H);
  c.drawImage(a.pull,0,0,W,551,x,0,W*w,top+0.8);
  c.drawImage(a.pull,0,551,W,H-551,end,base-0.8,W*w,H-base+0.8);
  if(gap<0.4) return;
  c.save();
  c.translate(x,top);
  c.transform(w,0,drift/gap,1,0,0);
  c.drawImage(a.pull,0,551,W,1,0,0,W,gap);
  for (let i=1;i<=12;i++) {
    const u=i/13;
    const thickness = (0.004+0.023*Math.sin(u*Math.PI)**2)*gap;
    c.fillStyle=blue;
    c.fillRect(0,u*gap-thickness*0.5,W,thickness);
  }
  c.restore();
}

function concertina(c:Ctx, a:Cuts, b:number) {
  const strips = 16;
  const pitch = W / strips;
  const stage = gate(b,7,8.53,9.83,11);
  const tilt = stage * Math.sin((b-7)*0.9);
  const movement = (i:number) => {
    const u = i / strips;
    return step(b,7+u*1.65,9.28+u*1.65);
  };
  c.fillStyle=black;
  c.fillRect(0,0,W,H);
  c.save();
  c.translate(960,540);
  c.transform(1-0.13*stage,0.098*tilt,-0.13*tilt,1-0.38*stage,0,0);
  c.translate(-960,-540);
  for(let i=0;i<strips;i++) {
    const t=movement(i), f=Math.sin(Math.PI*t);
    const l=i*pitch;
    const left = 64*stage*Math.sin(i*0.35-1.6*b);
    const right = 64*stage*Math.sin((i+1)*0.35-1.6*b);
    const crest = left*t+right*(1-t)-121*f;
    const draw = (x:number, y:number, rise:number, width:number, paper:HTMLCanvasElement, reverse:boolean) => {
      if(width<0.06) return;
      c.save();
      c.translate(x,y);
      c.transform(1,(rise-y)/width,0,1,0,0);
      c.drawImage(paper,l,0,pitch,H,0,0,width+0.65,H);
      const shade = c.createLinearGradient(0,0,width,0);
      shade.addColorStop(0,`rgba(8,6,20,${f*(reverse ? 0.03 : 0.45)})`);
      shade.addColorStop(1,`rgba(8,6,20,${f*(reverse ? 0.21 : 0.06)})`);
      c.fillStyle = shade;
      c.fillRect(0,0,width+0.25,H);
      c.fillStyle=`rgba(255,255,238,${f*0.6})`;
      c.fillRect(reverse ? 0 : width-1.7,0,1.8,H);
      c.restore();
    };
    draw(l,left,crest,pitch*(1-t),a.push,false);
    draw(l+pitch*(1-t),crest,right,pitch*t,a.pull,true);
  }
  c.restore();
}

function twist(c:Ctx,a:Cuts,b:number) {
  const roll = step(b,15,18.93) + step(b,19,21.96) + 3*step(b,22.05,28.9);
  const split = step(b,16.45,20);
  const bind = step(b,26.95,29.65);
  const wave = gate(b,15,16.67,18.1,18.94) * 1.52
    - gate(b,19,20,21,22) * 1.65 + gate(b,22,23,26.6,28.8) * 2.3;
  const count = 1+2*split + 2*step(b,21.75,23.9) - 3*bind;
  const stripe = H/count;
  const band = stripe * (1 - 0.22*gate(b,15.3,16.2,18.2,19) - 0.06*gate(b,18.5,19.8,27,29.65));
  const gap = (1-split)*730;
  const dx = stripe + gap;
  const span = 0.82 + 0.35*step(b,19,24);
  const bend = Math.abs(wave) * 0.076;
  c.fillStyle = black;
  c.fillRect(0,0,W,H);
  const turn = step(b,23.25,28.5);
  const skew = gate(b,22,24,26.45,28.88);
  const depth = step(b,15,15.7)*(1-step(b,28.95,29.65));
  const spin = (i:number) => i*Math.PI + roll*Math.PI;
  const bands = [3,-3,2,-2,1,-1,0];
  for(const row of bands) {
    const cy = 540 + dx*(row - 0.5*bind);
    if (cy+band<0 || cy-band>H) continue;
    const torsion = spin(row) + row*skew*0.54;
    const scroll = Math.round(W*0.5*(row%2===0 ? turn : -turn))*2;
    const slice = 2;
    for(let x=0;x<W;x+=slice) {
      const u=(x+1)/W;
      const phase=tau*(u*span - 0.12*(b-15) + row*skew*0.18);
      const angle=torsion+wave*(u-0.5)*1.65+wave*0.29*Math.sin(phase);
      const normal=Math.cos(angle);
      const edge=Math.sin(angle);
      const y=cy+stripe * bend * (Math.sin(phase+1.1)+0.4*Math.sin(phase*2));
      const h = Math.abs(normal)*band;
      const top = y - h*0.5;
      const front = normal>=0;
      const sx=(x+scroll+2*W)%W;
      const paper = front ? a.pull : a.push;
      c.fillStyle = edge>0 ? ivory : "#514b44";
      const lip = 2 + 7*Math.abs(edge);
      c.fillRect(x,top-lip*0.5,slice,h+lip);
      if(h<0.9) continue;
      c.drawImage(paper,sx,0,slice,H,x,top,slice,h);
      const shade = Math.pow(Math.abs(edge),1.9)*(edge>0 ? 0.56 : 0.82);
      c.fillStyle = `rgba(10,6,24,${shade})`;
      c.fillRect(x,top,slice,h);
      const glint = Math.max(0,1-6*Math.abs(edge+0.46));
      if (glint>0.002) {
        c.fillStyle=`rgba(255,252,237,${0.26*glint*glint*depth})`;
        c.fillRect(x,top,slice,h);
      }
    }
  }
}

function finish(c:Ctx,a:Cuts,b:number) {
  const pulse = gate(b,29.72,30.5,30.54,31.43)*0.55
    + gate(b,31.47,32.5,32.6,33.5)*0.84;
  const front = step(b,29.7,31.4);
  const shear = 0.146*front - 0.23*gate(b,31.55,32.5,32.6,33.35);
  const v = gate(b,29.7,30.52,30.6,31.5)-gate(b,31.5,32.5,32.7,33.55);
  const rise = v*126;
  c.fillStyle=black;
  c.fillRect(0,0,W,H);
  for(const f of [0,1]) {
    const upper = f === 0;
    const face = upper ? "PUSH" : "PULL";
    const color = faceColor(face);
    const factor = upper ? 1 : -1;
    c.save();
    c.translate(960,540+rise);
    c.transform(1,-shear,0,1,0,0);
    c.fillStyle=color;
    c.fillRect(-960,upper ? -1000 : 0,W,1000);
    const h = 466 - 145*front + factor*rise;
    const y = upper ? -h-37 : 37;
    const offset = pulse * 85;
    a.word(c,face,-902+(upper ? offset : 0),y,1804-offset,h,black,factor*pulse);
    c.restore();
  }
}

function print(c:Ctx, a:Cuts, frame:number) {
  const b = frame / 15;
  if(b<7) squeeze(c,a,b);
  else if(b<11) concertina(c,a,b);
  else if(b<15) stretch(c,a,b);
  else if(b<29.7) twist(c,a,b);
  else finish(c,a,b);
  const stipple = c.createPattern(a.grain,"repeat");
  if(stipple) {
    c.fillStyle=stipple;
    c.fillRect(0,0,W,H);
  }
}

export function TypePicture() {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const a = useRef<Cuts | null>(null);
  useLayoutEffect(()=>{
    const c = ref.current?.getContext("2d", {willReadFrequently:true});
    if (!c) throw new Error("Missing print surface");
    a.current ??= cuts();
    print(c,a.current,frame);
  },[frame]);
  return <canvas ref={ref} width={W} height={H} />;
}

function Film() {
  return <>
    <TypePicture />
    <Audio name="Press and release" src={staticFile("type-beats.wav")} />
  </>;
}
const format = {width:W, height:H, fps:30, durationInFrames:540};
const TypeRoot = () => <>
  <Composition id="TypeAct" component={Film} {...format} />
  <Composition id="TypePicture" component={TypePicture} {...format} />
</>;
registerRoot(TypeRoot);
