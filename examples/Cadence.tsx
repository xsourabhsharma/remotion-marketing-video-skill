import {useLayoutEffect, useRef} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame} from "remotion";
import {cycles, fps, frames, tau, wheelAt, type Count} from "./CadenceTime";

type Paint = string | CanvasGradient | CanvasPattern;
type Context = CanvasRenderingContext2D;
type Stops = (string | [number, string])[];
const W = 1920, H = 1080;
const dark = "#202420";
const front = {x: 127, y: 93, w: 1666, h: 855};
const axle = {3: 588, 4: 1332};
const line = 536;
const pin = 226;

function canvas(w: number, h: number) {
  const target = document.createElement("canvas");
  target.width = w;
  target.height = h;
  const ctx = target.getContext("2d");
  if (!ctx) throw new Error("A 2D canvas is required");
  return ctx;
}

function grain() {
  const c = canvas(255, 253);
  const img = c.createImageData(255, 253);
  let value = 38;
  for (let i = 0; i < img.data.length; i += 4) {
    value = (1664525 * value + 1013904223) >>> 0;
    const shade = (value >>> 19) & 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = shade;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return c.canvas;
}

function bearing() {
  const size = 174;
  const c = canvas(size, size);
  const image = c.createImageData(size, size);
  const sq = (x: number) => x * x;
  const pane = (x: number, y: number, a: number, b: number, w: number, h: number, power: number) =>
    1 / (1 + (Math.abs((x - a) / w) ** 10 + Math.abs((y - b) / h) ** 10) ** power);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (2 * x + 1) / size - 1, ny = (2 * y + 1) / size - 1;
    const nz2 = 1 - nx * nx - ny * ny;
    if (nz2 < 0) continue;
    const nz = Math.sqrt(nz2);
    const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz2 - 1;
    const u = Math.atan2(rx, rz), v = Math.asin(ry);
    const light = pane(u, v + 0.19 * u, -0.95, -0.71, 0.69, 0.39, 0.7)
      + 0.74 * pane(u, v - 0.06 * u, 1.38, -0.39, 0.21, 0.8, 1.1)
      + 0.39 * pane(u, v, -2.42, 0.07, 0.19, 1.2, 0.72);
    const floor = 1 / (1 + Math.exp(45 * (0.24 - v)));
    const tint = Math.max(0, 0.46 - 0.42 * nx - 0.53 * ny + 0.11 * nz);
    const base = 0.24 + 0.29 * tint + 0.18 * Math.exp(-8 * sq(v + 0.72)) -
      0.19 * pane(u, v, 0, 0.093, 0.89, 0.34, 0.42) + floor * (0.34 - 0.20 * ny);
    const edge = (1 - nz) ** 2;
    const i = 4 * (x + y * size);
    image.data[i] = 285 * base + 237 * light + 57 * edge;
    image.data[i + 1] = 213 * base + 211 * light + 68 * edge;
    image.data[i + 2] = 114 * base + 159 * light + 75 * edge;
    image.data[i + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  return c.canvas;
}

function brushes(c: Context) {
  const colors = (g: CanvasGradient, values: Stops) => {
    values.forEach((v, i) => {
      if (typeof v === "string") g.addColorStop(i / (values.length - 1), v);
      else g.addColorStop(v[0], v[1]);
    });
    return g;
  };
  const linear = (x: number, y: number, u: number, v: number, ...stops: Stops) => colors(c.createLinearGradient(x, y, u, v), stops);
  const radial = (x: number, y: number, r: number, ...stops: Stops) => colors(c.createRadialGradient(x, y, 0, x, y, r), stops);
  const metal = (x: number, y: number, angle = -0.47) =>
    colors(c.createConicGradient(angle, x, y), ["#524f44", "#eeeadd", "#938f84", "#fffdef", "#898779", "#393931",
      "#ddd9ce", "#8b897d", "#fffcf2", "#8a8879", "#524f44"]);
  const fill = (tone: Paint) => { c.fillStyle = tone; c.fill(); };
  const box = (x: number, y: number, w: number, h: number, r: number, p: Paint) => {
    c.beginPath(); c.roundRect(x, y, w, h, r); fill(p);
  };
  const circle = (x: number, y: number, r: number, tone: Paint) => {
    c.beginPath(); c.arc(x, y, r, 0, tau); fill(tone);
  };
  const arc = (x: number, y: number, r: number, width: number, paint: Paint, a = 0, b = tau) => {
    c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = width; c.strokeStyle = paint; c.stroke();
  };
  const font = (value: string, x: number, y: number, size: number, weight: number, spacing: number, color: Paint = dark,
    align: CanvasTextAlign = "left", face = "Arial, Helvetica, sans-serif") => {
    c.fillStyle = color;
    c.font = `${weight} ${size}px ${face}`;
    c.textAlign = align;
    c.letterSpacing = spacing + "px";
    c.fillText(value, x, y);
  };
  const shadow = (x: number, y: number, r: number, color: string, fn: () => void) => {
    c.save(); c.shadowOffsetX = x; c.shadowOffsetY = y; c.shadowBlur = r; c.shadowColor = color;
    fn(); c.restore();
  };
  const screw = (x: number, y: number, r: number, a: number) => {
    circle(x, y + 2, r + 4, "#fffef280"); circle(x, y, r + 3, "#746e5c");
    circle(x, y - 1, r + 1.5, "#191713"); circle(x, y + 0.4, r, metal(x, y, a));
    circle(x, y, r - 2, metal(x, y, a + 1.4));
    c.save(); c.translate(x, y); c.rotate(a);
    box(-r * 0.79, -1.4, r * 1.58, 4, 1, "#f5eee0");
    box(-r * 0.79, -2.4, r * 1.58, 3.7, 1, "#151610");
    c.restore();
  };
  return {linear, radial, metal, box, circle, arc, font, shadow, screw};
}

function base(texture: HTMLCanvasElement) {
  const c = canvas(W, H);
  const {linear, radial, metal, box, circle, arc, font, shadow, screw} = brushes(c);
  const fill = c.createPattern(texture, "repeat");
  if (!fill) throw new Error("Texture failed");
  const {x,y,w,h} = front;
  box(0, 0, W, H, 0, linear(0, 0, W * 0.72, H, "#788783", "#586862", "#414c48"));
  c.save(); c.globalAlpha = 0.089; box(0, 0, W, H, 0, fill); c.restore();
  const cord = (where: number, direction: number, band: string) => {
    c.save(); c.translate(where, y);
    const cable = (width: number, color: string, offset: number) => {
      c.beginPath(); c.moveTo(offset, 0);
      c.bezierCurveTo(offset, -110, 118 * direction + offset, -78, 92 * direction + offset, -210);
      c.lineCap = "round"; c.lineWidth = width; c.strokeStyle = color; c.stroke();
    };
    shadow(15, 13, 18, "#0c1311ad", () => cable(20, "#181a16", 0));
    cable(15, "#33352f", -2); cable(5, "#494c48", -4);
    box(-17, -57, 34, 66, 7, linear(-17, 0, 17, 0, "#151811", "#4d4d44", "#30322c", "#12130f"));
    for (let k = 0; k < 5; k++) box(-17, -51 + 5 * k, 34, 2, 1, "#0d0e0a");
    box(-17, -19, 34, 8, 1, band); c.restore();
  };
  cord(387, -1, "#c84921"); cord(480, 1, "#778e8c");
  shadow(29, 36, 62, "#0b120eab", () => box(x, y + 23, w, h, 64, "#262721"));
  shadow(10, 12, 14, "#10170fbd", () => box(x + 2, y + 20, w, h, 61, "#25251f"));
  box(x, y + 9, w, h + 11, 63, linear(x,0,x+w,0,"#817d70",[0.035,"#a4a091"],[0.57,"#939081"],[0.97,"#817e72"],"#525146"));
  box(x, y + 4, w, h + 7, 62, "#49483f");
  box(x, y + 1, w, h + 8, 62, "#a8a699");
  box(x, y, w, h + 5, 62, linear(x, y, x + w * 0.43, y + h, "#fffcf0","#e8e6d8","#c7c5b8","#868475"));
  box(x+4, y+4, w-8, h-5, 58, linear(x, y, x + w, y + h, "#f3f0e7", "#e4e2d6", "#d1cfbf"));
  for (const [a,b,t] of [[47,47,0.58],[w-47,47,2.6],[47,h-47,-0.82],[w-47,h-47,0.28]]) screw(a+x,b+y,11,t);
  font("cadence", 249, 191, 80, 700, -6.7);
  font("RHYTHM  INSTRUMENT", 586, 180, 18, 600, 2.7);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) {
    const px = 1223 + i * 17, py = 138 + r * 16;
    circle(px, py + 1.3, 4.98, "#fffcee"); circle(px, py, 4.86, "#827f71"); circle(px, py + 0.5, 3.87, "#20211b");
  }
  for (const n of [3, 4] as const) {
    const cx = axle[n];
    const r = 296;
    circle(cx, line + 2, r + 4, "#f3f0e6");
    circle(cx, line, r + 4, linear(cx - 260, line - 180, cx + 287, line + 171, "#746e61","#c4c1b4","#fffdef"));
    circle(cx, line, r, "#181a16");
    circle(cx, line + 4, r - 6, radial(cx, line - 68, 355, "#494941","#292a25","#131610"));
    arc(cx, line, r - 11, 7, "#0004");
    arc(cx, line, r - 23, 2, "#fff2");
    arc(cx, line, r - 27, 2, "#fff1");
    for (let i = 0; i < 120; i++) {
      const a = i * tau / 120;
      if (Math.abs(Math.cos(a)) > 0.967 && (Math.sign(Math.cos(a)) === (n === 3 ? 1 : -1))) continue;
      c.save(); c.translate(cx, line); c.rotate(a);
      box(311, -1.05, i % 10 ? 7 : 16, i % 10 ? 1.65 : 2.5, 0.4, "#363931"); c.restore();
    }
    const color = n === 3 ? "#dd3910" : "#105259";
    font(n === 3 ? "THREE" : "FOUR", cx - 37, 913, 23, 600, 3, dark, "center");
    for (let i = 0; i < n; i++) box(cx + 31 + i * 14, 892, 8, 21, 2, color);
    const sx = n === 3 ? 251 : 1667;
    circle(sx, 898, 18, metal(sx,898)); circle(sx, 898, 14, "#25251d"); circle(sx, 898, 8, "#141610");
  }
  return c.canvas;
}

function rotor(c: Context, f: number, n: Count, sphere: HTMLCanvasElement) {
  const {linear, radial, metal, box, circle, arc, shadow} = brushes(c);
  const {angle, sign, strike} = wheelAt(f, n);
  const cx = axle[n], cy = line;
  const red = n === 3;
  c.save(); c.translate(cx, cy);
  const ring = (dy: number, radius: number, hole: number) => {
    const p = new Path2D();
    p.arc(0, dy, radius, 0, tau);
    for (let i = 0; i < n; i++) {
      const a = angle + (i + 0.5) * tau / n;
      const x = Math.cos(a) * 157, y = Math.sin(a) * 157;
      p.moveTo(x + hole, y + dy); p.arc(x, y + dy, hole, 0, tau);
    }
    return p;
  };
  const cut = red ? 78 : 70;
  const coat: Stops = red ? ["#ff823f","#ff5d21","#ed4109","#ca3005"] : ["#619492","#286b71","#12545c","#123f47"];
  c.save();
  c.shadowColor = "#090803dd"; c.shadowBlur = 21; c.shadowOffsetX = 11; c.shadowOffsetY = 22;
  c.fillStyle = red ? "#761b05" : "#071a1f"; c.fill(ring(10, 267, cut), "evenodd"); c.restore();
  c.fillStyle = linear(-205,-201,214,217,...(red ? ["#9e2609","#ff7631","#9e2002"] : ["#0c373f","#3b777e","#092333"]));
  c.fill(ring(5,267,cut), "evenodd");
  c.fillStyle = linear(-155,-261,176,212,...(red ? ["#ffd69d","#ff7842","#a22e0c"] : ["#b5d5cc","#6ba3a0","#123139"]));
  c.fill(ring(0,267,cut - 3), "evenodd");
  const surface = ring(0, 263, cut);
  c.fillStyle = linear(-214,-236,228,245,...coat); c.fill(surface, "evenodd");
  c.save(); c.clip(surface, "evenodd");
  for (let k = 0; k < 30; k++) {
    const r = 203 + k * 1.88;
    arc(0, 0, r, 0.73, k % 3 ? "#08121219" : "#ffedbb25");
  }
  circle(0,0,263,linear(-282,-205,267,238,"#fff4e320",[0.23,"#fffdef0f"],[0.28,"#fffef30b"],
    [0.48,"#fffae700"],[0.7,"#fff8ee18"],[0.72,"#fff9ef00"],"#fff8ee00"));
  for (let i = 0; i < 60; i++) {
    c.save(); c.rotate(angle + i * tau / 60);
    box(243,-1.2,i % 5 ? 9 : 15,i % 5 ? 1.7 : 2.8,0.7,i % 5 ? "#fffbe78c" : "#fff3d7da");
    c.restore();
  }
  c.restore();
  for (let i = 0; i < n; i++) {
    const a = angle + (i + 0.5) * tau / n;
    const x = Math.cos(a) * 157, y = Math.sin(a) * 157;
    arc(x, y, cut + 1, 4, linear(x - cut,y - 51,x + cut,y + 61,"#23080088","#32160833","#fff7c99f"));
    c.save(); c.beginPath(); c.arc(x, y, cut - 1, 0, tau); c.clip();
    arc(x+4, y+9, cut-5, 19, linear(x-54,y-53,x+64,y+59,"#0102009f","#0001","#0000")); c.restore();
  }
  shadow(3,6,10,"#140e07bd",() => circle(0,0,70,metal(0,0)));
  circle(0,0,66,"#393b35");
  circle(0,0,63,metal(0,0,angle));
  for (let i = 0; i < 24; i++) arc(0,0,30+i*1.26,0.6,"#28170c49");
  circle(0,0,27,"#212520"); circle(0,0,23,metal(0,0)); circle(0,0,19,metal(0,0,angle));
  box(-7,-7,14,14,5.5,"#33312c");
  for (let i = 0; i < n; i++) {
    const a = angle + i * tau / n;
    const x = pin * Math.cos(a), y = pin * Math.sin(a);
    const contact = Math.cos(a) * sign > 0.94;
    const tint = contact ? strike : 0;
    if (tint > 0.001) {
      c.save(); c.globalAlpha = tint; circle(x,y,88,radial(x,y,88,"#ffdc7bb0","#ffcf4344","#fbe23300")); c.restore();
    }
    shadow(8,13,14,"#1c1109c0",()=>circle(x,y,33,"#321708"));
    circle(x,y,34,metal(x,y)); circle(x,y,30,"#211d16");
    c.drawImage(sphere,x-27,y-27,54,54);
    c.save(); c.translate(x,y); c.rotate(a);
    circle(-55,0,6,"#fff7e2ee");
    box(-104,-1.3,37,2.6,1.2,"#fff7e2aa");
    c.restore();
  }
  c.restore();
}

function bridge(c: Context, f: number) {
  const {linear, radial, metal, box, circle, arc, shadow, screw, font} = brushes(c);
  for (const n of [3,4] as const) {
    const {strike, sign, lift, compression} = wheelAt(f,n);
    const x = 960 - sign * 47;
    const y = line;
    const flex = 19 + compression;
    c.save(); c.translate(x,y); c.scale(sign,1);
    const tine = (width: number, color: Paint, offset: number) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round";
      c.beginPath(); c.moveTo(27, offset); c.bezierCurveTo(-27, offset, -50, lift + offset,
        -86 + flex, lift + offset); c.stroke();
    };
    shadow(7 * sign,15,10,"#171006a1",()=>tine(16,"#534e41",4));
    tine(16,linear(0,-10,0,14,"#fbfbef","#a9a590","#746e62"),0);
    tine(3,"#fffde5a0",-4);
    circle(-86+flex,lift,10,metal(-86+flex,lift));
    c.restore();
    const py = n === 3 ? 359 : 704;
    const px = 960;
    circle(px,py+2,31,"#fff9e9"); circle(px,py,31,"#69685f");
    circle(px,py,29,metal(px,py)); circle(px,py,26,"#161a16");
    const tones: Stops = n === 3 ? ["#a95126","#702618","#461608"] : ["#7d9d96","#265858","#122f32"];
    circle(px,py,21,radial(px-6,py-8,31,...tones));
    c.save(); c.globalAlpha = strike;
    circle(px,py,76,radial(px,py,76,n === 3 ? "#ff7f2bfc" : "#aef2d9f2","#fffed300"));
    circle(px,py,20,radial(px,py,21,"#fffffb","#fff9b9",n === 3 ? "#ff9432" : "#87decc"));
    c.restore();
    arc(px,py+3,19,4,"#fffee580",3.7,5.03);
    font(String(n),px,py+(n === 3 ? -56 : 82),34,700,0,dark,"center");
  }
  shadow(6,12,18,"#170e0591",()=>box(903,427,114,209,35,"#211e15"));
  box(903,424,114,205,34,linear(903,478,1016,589,"#fffef3","#bdbeaf","#8e8b80","#535448"));
  box(908,429,104,194,31,linear(931,431,978,634,"#494a42","#232921","#141911"));
  for (const y of [460,592]) screw(960,y,13,y===460 ? 0.41 : -0.99);
  for (let i = 0; i < 7; i++) {
    box(923,490+i*11,74,5,2.5,"#13140f"); box(923,494+i*11,74,2,1,"#49473d");
  }
  const until = cycles(f,frames);
  const flash = Math.exp(-until / 5);
  box(874,141,172,48,24,"#fffcef"); box(874,139,172,48,24,"#8e8e83"); box(876,141,168,44,22,"#272922");
  for (let i = 0; i < 12; i++) {
    const since = cycles(f - i * frames / 12,frames);
    const envelope = Math.exp(-since * 0.104);
    box(887+i*12.5,155,7.5,16,1.8,"#574537");
    c.save(); c.globalAlpha = Math.min(1,flash + envelope);
    shadow(0,0,8,"#ff8523",()=>box(887+i*12.5,155,7.5,16,1.8,"#ffc457")); c.restore();
  }
  font("C  /  12",960,908,19,600,2.2,dark,"center","Consolas, monospace");
}

function makeParts() {
  const texture = grain();
  return {still: base(texture), sphere: bearing(), texture};
}

function Instrument() {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const cache = useRef<ReturnType<typeof makeParts> | null>(null);
  useLayoutEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) throw new Error("Missing instrument surface");
    cache.current ??= makeParts();
    const {still, sphere, texture} = cache.current;
    c.drawImage(still, 0, 0);
    rotor(c, frame, 3, sphere);
    rotor(c, frame, 4, sphere);
    bridge(c, frame);
    const noise = c.createPattern(texture, "repeat");
    if (!noise) throw new Error("Missing surface grain");
    c.save(); c.globalAlpha = 0.042; c.fillStyle = noise; c.fillRect(0,0,W,H); c.restore();
  }, [frame]);
  return <>
    <canvas ref={ref} width={W} height={H} />
    <Audio src={staticFile("cadence.wav")} name="Three against four" />
  </>;
}

const Cadence = () => <Composition id="Cadence" component={Instrument} width={W} height={H} fps={fps} durationInFrames={frames} />;
registerRoot(Cadence);
