import {useLayoutEffect, useRef} from "react";
import {useCurrentFrame, useVideoConfig} from "remotion";

type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = Math.PI * 2;
const sin = Math.sin;
const ink = "#071930";
const coral = "#e8593f";
const ivory = "#ffe0a0";

const seeded = (value: number) => {
  const n = sin(value * 124.813 + 72.56) * 28511.568;
  return n - Math.floor(n);
};
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(x, 1));
  return t * t * (3 - 2 * t);
};

function mark(c: Brush, path: string, color: Paint, width = 0) {
  const shape = new Path2D(path);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(shape);
  } else {
    c.fillStyle = color;
    c.fill(shape);
  }
}

function dot(c: Brush, x: number, y: number, rx: number, ry: number, fill: Paint) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fillStyle = fill;
  c.fill();
}

function glow(c: Brush, x: number, y: number, radius: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  dot(c, x, y, radius, radius, g);
}

let texture: HTMLCanvasElement | undefined;
function paper(c: Brush) {
  if (!texture) {
    texture = document.createElement("canvas");
    texture.width = 1920;
    texture.height = 1080;
    const brush = texture.getContext("2d");
    if (!brush) throw new Error("Missing texture canvas");
    const data = brush.createImageData(1920, 1080);
    let state = 419;
    for (let i = 0; i < data.data.length; i += 4) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const gray = state >>> 24;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = gray;
      data.data[i + 3] = 255;
    }
    brush.putImageData(data, 0, 0);
  }
  c.save();
  c.globalCompositeOperation = "overlay";
  c.globalAlpha = 0.23;
  c.drawImage(texture, 0, 0, 1600, 900);
  c.restore();
}

function sky(c: Brush, t: number, horizon: number, moon: number) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  for (const [y, hex] of [[0, "#071331"], [0.43, "#104b73"], [0.78, "#488fa6"],
    [0.93, "#eca18a"], [1, "#ffcc88"]] as const) g.addColorStop(y, hex);
  c.fillStyle = g;
  c.fillRect(-100, -50, 1800, horizon + 60);
  for (let i = 0; i < 610; i++) {
    const x = seeded(i) * 1700 - 50;
    const y = seeded(i + 2111) * horizon * 0.76;
    const r = (0.33 + 1.5 * seeded(i + 891) ** 4) * (0.9 + 0.16 * sin(i + 2.5 * t));
    c.globalAlpha = 0.18 + seeded(55 + i) * 0.75;
    dot(c, x, y, r, r, "#fff5ca");
    if (i % 47 === 0) {
      mark(c, `M${x - 5} ${y}h10M${x} ${y - 6}v12`, "#fff1ca", 1.3);
      glow(c, x, y, 16, "#84e5ff80");
    }
  }
  c.globalAlpha = 1;
  const my = horizon * 0.29;
  glow(c, moon, my, 178, "#ffe6ae38");
  c.save();
  c.translate(moon, my);
  c.rotate(-0.47);
  mark(c, "M14 -60 A62 62 0 1 0 18 59 A72 72 0 0 1 14 -60", "#fff4cc");
  c.restore();
  for (let i = 0; i < 35; i++) {
    const base = horizon * (0.46 + 0.52 * seeded(i + 272));
    const x = seeded(i + 517) * 2160 - 430 + 2.8 * t;
    const length = 88 + 380 * seeded(i + 89);
    const height = (9 + 47 * seeded(i + 112)) * (1.16 - base / (horizon * 1.2));
    c.save();
    c.translate(x, base);
    c.scale(length / 360, height / 40);
    mark(c, "M0 0 Q60 -4 79 -9 Q111 -15 155 -19 Q205 -41 239 -31 Q275 -22 283 -12 L360 -8 Q201 2 0 0",
      base < horizon * 0.72 ? "#aeafce42" : "#a56c9146");
    mark(c, "M50 1 Q128 -6 345 -6 Q210 0 50 1", "#ffc0986e");
    c.restore();
  }
  for (let layer = 0; layer < 3; layer++) {
    c.beginPath();
    c.moveTo(-100, horizon);
    for (let x = -100; x < 1760; x += 8) {
      const angle = x * 0.007 + layer * 6.91;
      const height = (1.1 + sin(angle) + 0.26 * sin(2.3 * angle) + 0.16 * seeded(x)) * (38 - layer * 9);
      c.lineTo(x, horizon - height + 5 * layer);
    }
    c.lineTo(1760, horizon + 10);
    c.lineTo(-100, horizon + 10);
    c.fillStyle = ["#7a7392", "#355579", "#15395b"][layer];
    c.fill();
  }
}

function shimmer(c: Brush, t: number, x: number, y: number, width: number, height: number, color: string) {
  c.save();
  const alpha = c.globalAlpha;
  for (let i = 0; i < 120; i++) {
    const p = seeded(i * 21);
    const w = (0.025 + seeded(i * 8) * 0.22) * width;
    const dx = (seeded(i) - 0.5 + 0.09 * sin(t * 2 + i)) * width * (0.56 + p);
    c.globalAlpha = alpha * (1 - p) * (0.65 + 0.25 * sin(4 * t + i));
    dot(c, x + dx, y + p * height + 2 * sin(i + 1.8 * t), w, 0.65 + 2 * p, color);
  }
  c.restore();
}

function water(c: Brush, t: number, horizon: number, moon: number) {
  const g = c.createLinearGradient(0, horizon, 0, 930);
  g.addColorStop(0, "#40889c");
  g.addColorStop(0.26, "#155978");
  g.addColorStop(1, "#04142f");
  c.fillStyle = g;
  c.fillRect(-100, horizon, 1800, 1000 - horizon);
  for (let i = 0; i < 1250; i++) {
    const p = seeded(i * 9) ** 1.5;
    const x = seeded(i + 31) * 1900 - 160;
    const y = horizon + p * (955 - horizon) + p * 5 * sin(2 * t + x * 0.017 + p * 11);
    const wave = sin(2.3 * t + i * 0.34);
    c.save();
    c.translate(x + wave * (3 + p * 11), y);
    c.rotate(0.04 * p * sin(t + i));
    const w = (5 + 70 * p) * (0.35 + seeded(i + 754));
    const h = (0.7 + p * 3) * (1 + 0.32 * wave);
    dot(c, 0, 0, w, h, ["#76c7c946", "#071b3961", "#0d284d80", "#ffcf9f49", "#2a809362"][i % 5]);
    c.restore();
  }
  shimmer(c, t, moon, horizon, 115, 900 - horizon, "#fae3bb");
}

const signal = (t: number) => {
  const flash = (start: number, length: number) =>
    smooth((t - start) / 0.11) * smooth((start + length - t) / 0.19);
  return flash(0, 0.46) + flash(0.83, 0.46) + flash(1.66, 1.16);
};

function lantern(c: Brush, amount: number, toRight: boolean, reach: number, angle = 0.17) {
  if (!amount) return;
  c.save();
  c.globalAlpha = amount * 0.72;
  c.scale(toRight ? 1 : -1, 1);
  c.rotate(toRight ? angle : -angle);
  c.globalCompositeOperation = "lighter";
  const beam = c.createLinearGradient(0, 0, reach, 0);
  beam.addColorStop(0, "#fff2bfc9");
  beam.addColorStop(0.22, "#ffbd645c");
  beam.addColorStop(0.62, "#ffc27633");
  beam.addColorStop(1, "#ffbd7500");
  for (const slope of [0.14, 0.119, 0.097]) {
    mark(c, `M0 -11 L${reach} ${-reach * slope}V${reach * slope}L0 11Z`, beam);
  }
  c.globalAlpha = amount;
  glow(c, 0, 0, 238, "#ff903886");
  glow(c, 0, 0, 105, "#ff983cc9");
  glow(c, 0, 0, 45, "#ffe9a4");
  dot(c, 0, 0, 16, 17, "#fff7d8");
  c.restore();
}

function flag(c: Brush, x: number, y: number, t: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const tip = 5 + 4 * sin(t * 4);
  const bend = -8 * sin(t * 4 - 1);
  mark(c, `M0 0 Q-20 ${bend} -50 ${tip} Q-24 ${10 + bend} 0 15Z`, coral);
  c.restore();
}

function coast(c: Brush, t: number, power: number, wide: boolean) {
  c.save();
  c.clip(new Path2D("M-1020 655V-200H600V575L423 632L114 688L-91 652L-341 662Z"));
  mark(c, "M-980 391L-561 327L-284 341L-203 330L99 366L155 417L218 441L261 506L327 524L352 560L391 569L410 593L448 616L411 661L172 685L-980 682Z", "#0b213b");
  for (let i = 0; i < 130; i++) {
    const x = seeded(i + 9) * 1000 - 674;
    const y = 395 + Math.max(x - 94, 0) * 0.84 + seeded(i + 69) * 134;
    c.save();
    c.translate(x, y);
    const k = 0.54 + 1.11 * seeded(i * 34);
    c.scale(k, k);
    mark(c, "M-56 7L-29 -29L15 -29L38 -20L65 15L57 40L-64 39Z", i % 3 ? ink : "#0c223c");
    mark(c, "M15 -29L38 -20L65 15L27 -11L-5 -16Z", ["#183855", "#205173", "#254769"][i % 3]);
    c.restore();
  }
  c.restore();
  for (let i = 0; i < 22; i++) {
    const x = -539 + seeded(i) * 389;
    const y = 361;
    const h = seeded(i + 677) * 137 + 49;
    mark(c, `M${x} ${y - h}l${-h * 0.2} ${h}h${h * 0.39}Z`, i % 2 ? ink : "#0e3048");
  }
  mark(c, "M-206 305V369H-38V297Z", "#aa8473");
  mark(c, "M-211 308L-171 253H-61L-34 309Z", "#8e2e36");
  mark(c, "M-222 310L-179 253H-160L-123 311Z", "#e46246");
  mark(c, "M-186 299V367H-144V298Z", "#c7a27e");
  mark(c, "M-131 365V310H-49V369Z", "#5a4850");
  mark(c, "M-169 363V321H-150V363Z", ink);
  mark(c, "M-119 322H-105V339H-119Z M-91 322H-77V339H-91Z", "#ffc875");
  glow(c, -105, 333, 47, "#ff8c3966");
  mark(c, "M-125 359L-97 332L-62 56H62L99 333L122 362V384H-125Z", "#f0bf8c");
  mark(c, "M-71 121H71L81 199H-81Z M-90 265H90L100 339H-100Z", coral);
  mark(c, "M-98 340L-62 55H26L10 340Z", "#3a32478a");
  mark(c, "M-98 340L-62 55H-21L-41 340Z", "#0d233e91");
  mark(c, "M-110 351H115L122 373H-118Z", "#96413c");
  mark(c, "M-117 375L126 376V390H-121Z", ink);
  for (let i = 0; i < 53; i++) {
    const y = 82 + seeded(i) * 249;
    const x = (seeded(i + 18) - 0.5) * (95 + y * 0.21);
    mark(c, `M${x} ${y}h${4 + seeded(i + 98) * 11}`, i % 2 ? "#f8ac7363" : "#521b333e", 2.3);
  }
  for (const y of [108, 181, 252, 327]) {
    c.save();
    c.translate(35, y);
    mark(c, "M-12 0V-23A12 12 0 0 1 12 -23V0Z", ink);
    mark(c, "M-7 -3V-23A7 7 0 0 1 7 -23V-3Z", y === 181 ? ink : "#ffdb7d");
    mark(c, "M-9 -18H9M0 -29V-3", "#874342", 2);
    mark(c, "M-17 1H15", "#543343", 5);
    c.restore();
  }
  mark(c, "M-93 33V45L-64 62H65L94 45V33Z", ink);
  mark(c, "M-87 47L-62 62H56L89 47Z", "#9b423d");
  mark(c, "M-56 33V-35H56V33Z", "#0f273a");
  mark(c, "M-47 26V-26H45V26Z", "#b65837");
  glow(c, 0, 0, 63, "#ffc56c");
  mark(c, "M-66 -32Q-58 -66 -17 -73L0 -89L15 -75Q56 -68 67 -32Z", "#ae3738");
  mark(c, "M-65 -33Q-51 -74 -3 -74Q-25 -64 -30 -33Z", "#692e40");
  mark(c, "M8 -73Q40 -68 58 -35H39Q31 -66 8 -73Z", "#ed7552");
  mark(c, "M0 -80V-128M-70 -33H71M-93 34H94", ink, 5);
  dot(c, 0, -123, 6, 6, ivory);
  flag(c, 1, -119, t, -1.32);
  lantern(c, 0.025 + 0.975 * power, true, wide ? 1300 : 1510, wide ? 0.47 : 0.22);
  mark(c, "M-88 33V8H88V33M-62 33V8M62 33V8M-47 31V-31M47 31V-31M-24 -31V33M24 -31V33", ink, 3.5);
  mark(c, "M-92 10H92", "#472e37", 3);
  mark(c, "M-94 8H93", "#f59d61", 2);
}

function sloop(c: Brush, t: number, power: number, phase: number) {
  const shade = phase === 6 ? "#a6443d" : phase === 3 ? "#2d6176" : "#c1935c";
  const sail = phase === 6 ? "#e9c093" : "#93b8b5";
  const h = 326 + phase * 12;
  mark(c, `M14 -50V-${h}M-191 -49L10 -${h - 30}L171 -55`, ink, 6);
  flag(c, 17, -h + 5, t + phase, -1.76);
  mark(c, `M-181 -89L0 -${h - 58} Q-46 -170 0 -83Z`, "#467589");
  mark(c, `M32 -${h - 46}Q165 -233 187 -101L30 -83Z`, sail);
  mark(c, `M32 -${h - 46}Q112 -225 120 -94L30 -83Z`, "#0726434d");
  mark(c, "M-243 -73Q-58 -45 215 -68L164 -9H-179Z", shade);
  mark(c, "M-244 -69Q-39 -36 214 -64", ivory, 10);
  mark(c, "M-109 -81H26L51 -49H-125Z", ink);
  mark(c, "M-106 -70H-81M-69 -70H-44M-31 -70H-6", ivory, 10);
  c.save();
  c.translate(-142, -103);
  lantern(c, power, false, 657);
  c.restore();
}

function vessel(c: Brush, t: number, power: number, phase: number, wide: boolean) {
  if (phase === 2 || phase === 3 || phase === 4 || phase === 6) {
    sloop(c, t, power, phase);
    return;
  }
  const lead = phase === 0;
  const red = lead ? "#d84232" : phase === 7 ? "#496870" : phase === 5 ? "#976156" : "#225474";
  for (let i = 0; i < 25; i++) {
    const p = (t * 0.36 + i / 25) % 1;
    dot(c, 76 + p * 245 + 14 * sin(i + t) * p, -190 - p * 145 + sin(i + p * 15) * p * 28,
      12 + 61 * p, 10 + 26 * p, `rgba(135,174,190,${0.15 * (1 - p)})`);
  }
  mark(c, "M-213 -79L-191 -118H-83L-55 -185H27L68 -182L89 -110H191L201 -65Z", ink);
  mark(c, "M-221 -82V-131M-243 -132H-190M-219 -123L-80 -249L178 -111M-79 -249L51 -170", ink, 3.6);
  mark(c, "M-80 -108V-273M-130 -210H-30M-117 -177H-53", ink, 7);
  flag(c, -80, -267, 1.26 * t, -1.3);
  for (let i = 1; i <= 5; i++) {
    const x = -81 + i * 25;
    const y = -249 + i * 13.4;
    mark(c, `M${x} ${y}l15 8l${-13 + sin(i + t * 4) * 3} 13Z`, i % 2 ? "#ffcf79" : "#e8553b");
  }
  mark(c, "M46 -89L53 -201H95L110 -92Z", "#12283c");
  mark(c, "M51 -176L96 -176L100 -149L49 -149Z", red);
  mark(c, "M48 -196H99M138 -55V-147M114 -143H161", ink, 8);
  mark(c, "M-154 -89L-132 -164H7L29 -120H75V-75Z", "#e3a977");
  mark(c, "M-4 -163H46L63 -119L72 -84H4Z", "#8f625e");
  mark(c, "M-144 -162H53V-172H-145Z", ink);
  for (let i = 0; i < 5; i++) {
    const x = -126 + i * 29;
    mark(c, `M${x} -153h23v32h-23Z`, ink);
    mark(c, `M${x + 5} -149h15v24h-15Z`, i === 3 ? "#e3954b" : "#ffdf8a");
    glow(c, x + 12, -136, 33, "#ffaa4948");
  }
  mark(c, "M-267 -98Q-118 -69 227 -84L186 -11L-202 4Z", red);
  mark(c, "M-267 -98Q-112 -72 227 -84L217 -68Q-64 -54 -255 -80Z", "#ffe0a0");
  mark(c, "M-228 -44Q-106 -13 201 -32L181 5H-194Z", "#10243e");
  mark(c, "M-257 -87Q-141 -58 222 -75M-258 -111H-149M84 -111H209M194 -112V-82M161 -112V-82M124 -112V-82", ink, 4);
  for (const x of [-137, 111, 166]) {
    mark(c, `M${x - 7} -109l7 44L${x + 7} -109`, "#14223a", 5);
    dot(c, x, -57, 18, 22, ink);
    dot(c, x, -57, 9, 11, red);
  }
  dot(c, 44, -98, 23, 23, "#b43932");
  mark(c, "M25 -98A19 19 0 0 1 63 -98A19 19 0 0 1 25 -98", ivory, 9);
  mark(c, "M44 -121V-111M44 -85V-75M21 -98H31M57 -98H67", red, 8);
  for (let i = 0; i < 4; i++) dot(c, -88 + i * 30, -47, 6.1, 6.1, ivory);
  c.save();
  c.translate(-110, -193);
  mark(c, "M-23 1L-13 -18H17L22 -1L20 16H-16Z", ink);
  dot(c, -14, -2, 11, 16, "#df7843");
  c.translate(-14, -2);
  lantern(c, power, false, lead ? 1300 : 650, lead && wide ? 0.47 : 0.17);
  c.restore();
}

function boat(c: Brush, t: number, x: number, y: number, size: number, power: number, phase: number) {
  const bob = sin(t * 2.3 + phase);
  const surface = y + 10 * bob * size;
  c.save();
  c.globalAlpha = 0.6;
  shimmer(c, t, x, surface, 375 * size, 184 * size, "#170f23");
  shimmer(c, t, x - 125 * size, surface, (85 + 53 * power) * size, 238 * size, "#ffa662");
  c.restore();
  c.save();
  c.translate(x, surface);
  c.scale(size, size);
  c.rotate(0.034 * sin(2.3 * t + phase + 1.5));
  vessel(c, t, power, phase, size < 1);
  c.restore();
  for (let i = 0; i < 85; i++) {
    const p = (seeded(i) + t * 0.39) % 1;
    const x1 = x + size * (-232 + p * 570 + 12 * sin(t + i));
    const y1 = surface + size * (6 * sin(8 * p + 1.66 * t) + seeded(i + 72) * 24);
    dot(c, x1, y1, (4 + seeded(i + 29) * 28) * size, size * 2.8, i % 2 ? "#70bbbcbf" : "#e5dfbf91");
  }
}

function scene(c: Brush, t: number) {
  c.save();
  c.scale(1.2, 1.2);
  c.lineJoin = "round";
  c.lineCap = "round";
  const opening = t < 3.875;
  const wide = t >= 8.5;
  const horizon = opening ? 668 : wide ? 516 : 495;
  const moon = opening ? 1237 : wide ? 1170 : 344;
  sky(c, t, horizon, moon);
  water(c, t, horizon, moon);
  if (opening || wide) {
    const x = opening ? 446 - t * 9 : 318;
    const y = opening ? 241 : 303;
    const size = opening ? 1.2 : 0.637;
    const power = opening ? signal(t - 0.56) : 0.045 + smooth((t - 11.45) / 1.1) * 0.64;
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    coast(c, t, power, wide);
    c.restore();
    if (wide) {
      for (let k = 0; k < 105; k++) {
        const sx = k * 5.22;
        const edge = 722 + 10 * sin(sx / 133) + 4 * sin(sx * 0.062 + t * 2);
        dot(c, sx, edge, 4 + 24 * seeded(k), 1.6, k % 4 ? "#50a6b592" : "#ffeac299");
      }
    }
    shimmer(c, t, x + size * 381, y + size * 646, size * 165, 224, "#67a6a5");
  }
  if (wide) {
    const fleet = [[921, 541, 0.108], [1403, 558, 0.157], [605, 576, 0.177],
      [1055, 576, 0.198], [1250, 621, 0.23], [764, 637, 0.252], [1491, 682, 0.35]];
    for (const [i, [x, y, size]] of fleet.entries()) {
      const phase = i + 1;
      const age = t - 9.11 - 0.31 * seeded(i);
      const power = Math.min(1, signal(age) + 0.4 * smooth((age - 2.61) / 0.4));
      boat(c, t, x - 4 * (t - 9), y, size, power, phase);
    }
    boat(c, t, 1125 - 11 * (t - 8.5), 780, 0.56, 0.82 * smooth((t - 11.88) / 0.4), 0);
  } else if (!opening) {
    boat(c, t, 1018 - (t - 3.875) * 36, 693, 1.52, signal(t - 5.09), 0);
  }
  const edge = c.createRadialGradient(800, 485, 270, 800, 485, 1010);
  edge.addColorStop(0, "#01091b00");
  edge.addColorStop(1, "#01091b72");
  c.fillStyle = edge;
  c.fillRect(0, 0, 1600, 900);
  paper(c);
  c.restore();
}

export const Reply = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c) throw new Error("Reply needs a 2D canvas.");
    scene(c, frame / fps);
  }, [frame, fps]);
  return <canvas ref={canvas} width={1920} height={1080} style={{display: "block", width: "100%"}} />;
};
