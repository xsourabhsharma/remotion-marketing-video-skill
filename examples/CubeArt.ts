import {layout, triangular} from "./CubeMap";

type Pen = CanvasRenderingContext2D;
type Piece = ReturnType<typeof layout>[number];
const pieces = layout(5);
const pi = Math.PI;
const {cos, sin, min, max} = Math;
const ink = "#242324", red = "#c23622", blue = "#185799";
const serif = '"Bodoni MT", Georgia, serif';
const book = '"Cambria Math", Cambria, Georgia, serif';
const sans = '"Segoe UI", Arial, sans-serif';
const stains = ["#efe1bd", "#8548b6", "#119487", "#2377cc", "#ffa620", "#ef4930", "#b3272c"];
const marks = [ink, "#733aa0", "#006b62", blue, "#aa5400", red, "#a32029"];
const clip = (a: number) => min(1, max(0, a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(f: number, a: number, b: number) {
  const t = clip((f - a) / (b - a));
  return t * t * (3 - 2 * t);
}
const arrive = (f: number, a: number, b: number) => 1 - (1 - clip((f - a) / (b - a))) ** 4;
const span = (f: number, a: number, b: number) => smooth(f, a, a + 10) * (1 - smooth(f, b - 8, b));

function layer(w: number, h: number) {
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  const g = sheet.getContext("2d");
  if (!g) throw new Error("Cannot prepare the wood textures");
  return g;
}

function timber(tint: string, side: number, random: () => number) {
  const g = layer(192, 192);
  g.fillStyle = "#49281f";
  g.beginPath();
  g.roundRect(0, 0, 192, 192, 10);
  g.fill();
  g.fillStyle = tint;
  g.beginPath();
  g.roundRect(1, 1, 190, 190, 9);
  g.fill();
  g.save();
  g.clip();
  const o = random() * 33;
  const phase = random() * 6;
  for (let i = -25; i < 223; i++) {
    const level = random();
    g.strokeStyle = i % 3 ? "rgba(84,27,6,.092)" : "rgba(255,239,199,.19)";
    g.lineWidth = .22 + level ** 3 * 1.65;
    const slope = random() * .55;
    g.beginPath();
    for (let j = 0; j <= 192; j += 6) {
      const p = j / 45;
      const ring = i + o / 6 + 6 * sin(i * .044 + p * .53 + phase) +
        2.2 * sin(i * .098 - p) + p * slope + random() * .83;
      if (side === 1) g.lineTo(ring, j);
      else g.lineTo(j, ring);
    }
    g.stroke();
  }
  for (let j = 0; j < 2900; j++) {
    g.fillStyle = j % 2 ? "#612a0c21" : "#fff0cc28";
    g.fillRect(random() * 192, random() * 192, .5 + random() * 2.5, random() * 1.4);
  }
  const wash = g.createLinearGradient(38, 0, 112, 192);
  wash.addColorStop(0, ["#fff9df62", "#fff2c524", "#49241e3d"][side]);
  wash.addColorStop(.18, ["#ffefbb29", "#7136240b", "#3c172451"][side]);
  wash.addColorStop(.76, ["#df572409", "#41161527", "#3612206b"][side]);
  wash.addColorStop(1, ["#56250d13", "#391c2349", "#371a2870"][side]);
  g.fillStyle = wash;
  g.fillRect(0, 0, 192, 192);
  const rim = g.createLinearGradient(0, 0, 160, 155);
  rim.addColorStop(0, "#fffde7ec");
  rim.addColorStop(.31, "#ffebbd86");
  rim.addColorStop(.54, "#e9935724");
  rim.addColorStop(.9, "#5320175c");
  g.strokeStyle = rim;
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(3, 3, 186, 186, 8);
  g.stroke();
  g.strokeStyle = "#fff8cc7c";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(6, 164);
  g.lineTo(6, 13);
  g.quadraticCurveTo(6, 6, 14, 6);
  g.lineTo(179, 6);
  g.stroke();
  g.restore();
  return g.canvas;
}

export function makeTable() {
  let seed = 31271;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const paper = layer(1920, 1080);
  const light = paper.createRadialGradient(560, 260, 60, 560, 260, 1650);
  light.addColorStop(0, "#fffdf3");
  light.addColorStop(.69, "#f7f0e0");
  light.addColorStop(1, "#e8ddc8");
  paper.fillStyle = light;
  paper.fillRect(0, 0, 1920, 1080);
  const grain = paper.getImageData(0, 0, 1920, 1080);
  for (let i = 0; i < grain.data.length; i += 4) {
    const dust = (random() + random() - 1) * 6;
    for (let j = 0; j < 3; j++) grain.data[i+j] += dust;
  }
  paper.putImageData(grain, 0, 0);
  const wood = stains.map(tint => [0,1,2].map(side => timber(tint, side, random)));
  return {wood, paper: paper.canvas, mask: layer(640, 360)};
}
type Table = ReturnType<typeof makeTable>;

function words(c: Pen, s: string, x: number, y: number, size: number, fill = ink,
  align: CanvasTextAlign = "left", face = serif, style = "normal", tracking = -.038) {
  c.save();
  c.textAlign = align;
  c.textBaseline = "middle";
  c.font = style + " " + size + "px " + face;
  c.letterSpacing = size * tracking + "px";
  c.fillStyle = fill;
  c.fillText(s, x, y);
  c.restore();
}
function math(c: Pen, s: string, x: number, y: number, size: number, fill = ink, align: CanvasTextAlign = "left") {
  words(c, s, x, y, size, fill, align, book, "normal", -.022);
}
function label(c: Pen, s: string, x: number, y: number, size: number, fill = ink, align: CanvasTextAlign = "center") {
  words(c, s, x, y, size, fill, align, sans, "600", -.025);
}
function brush(c: Pen, x: number, y: number, w: number, t: number, col = red) {
  if (t <= 0) return;
  c.save();
  c.beginPath();
  c.rect(x - 4, y - 28, w * t + 10, 64);
  c.clip();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, 3);
  c.bezierCurveTo(.12*w, -14, .7*w, -18, w, 1);
  c.bezierCurveTo(.81*w, 1, .56*w, -7, .24*w, 7);
  c.quadraticCurveTo(3, 22, 0, 3);
  c.fillStyle = col;
  c.fill();
  c.restore();
}
function reveal(c: Pen, t: number, draw: () => void) {
  if (t <= 0) return;
  c.save();
  c.globalAlpha *= t;
  c.translate(0, 19 * (1 - t));
  draw();
  c.restore();
}

type Brick = {
  x: number; y: number; size: number; yaw: number; pitch: number; ground: number;
  order: number; stain: number; id: number; cover: number;
};
type Tray = Brick[];
function place(tray: Tray, b: Piece, cx: number, cy: number, size: number, yaw: number, pitch: number,
  i: number, j: number, h: number, stain = b.k, cover = 0) {
  const u = cos(yaw), v = sin(yaw);
  const level = i*v + j*u;
  const ground = cy + size * level * sin(pitch);
  tray.push({x: cx + size * (i*u - j*v), y: ground - size*h*cos(pitch),
    size, yaw, pitch, ground, order: size * (level*cos(pitch) + h*sin(pitch)),
    stain, id:b.id, cover});
}
function cube(tray: Tray, k: number, cx: number, cy: number, size: number, yaw: number, pitch: number,
  lift: (z: number) => number) {
  const mid = (k-1)/2;
  for (const b of pieces) if (b.k === k) {
    const h = k-1-b.z;
    place(tray, b, cx, cy, size, yaw, pitch, b.x-mid, b.y-mid, 1 + h + lift(h),
      k, h===k-1 ? 0 : .25 * clip(lift(h+1)-lift(h)));
  }
}

function lightTable(c: Pen, a: Table, tray: Tray) {
  const g = a.mask;
  g.setTransform(1/3, 0, 0, 1/3, 0, 0);
  for (const wide of [true, false]) {
    g.clearRect(0, 0, 1920, 1080);
    g.fillStyle = "#451b09";
    g.beginPath();
    for (const b of tray) {
      const dz = max(0, b.ground - b.y - b.size*cos(b.pitch));
      if (!wide && dz > b.size * .22) continue;
      const t = b.size * (wide ? .55 : .52);
      const x = b.x + (wide ? (.27 * dz + .21 * t) : 1);
      const y = b.ground + (wide ? (.13 * dz + .34*t) : 3);
      const dx = t*cos(b.yaw), dy = t*sin(b.yaw), p = sin(b.pitch);
      g.moveTo(x-dx+dy, y-(dy+dx)*p);
      g.lineTo(x+dx+dy, y+(dy-dx)*p);
      g.lineTo(x+dx-dy, y+(dy+dx)*p);
      g.lineTo(x-dx-dy, y+(dx-dy)*p);
      g.closePath();
    }
    g.fill();
    c.save();
    c.filter = wide ? "blur(22px)" : "blur(5px)";
    c.globalAlpha = wide ? .23 : .46;
    c.drawImage(g.canvas, 0, 0, 1920, 1080);
    c.restore();
  }
  tray.sort((p,q) => p.order - q.order);
  c.save();
  c.imageSmoothingQuality = "medium";
  for (const b of tray) {
    const u = b.size * .995;
    const dx = u*cos(b.yaw), dy = u*sin(b.yaw), p = sin(b.pitch), h = u*cos(b.pitch);
    const x = b.x - (dx-dy)/2, y = b.y - (dx+dy)*p/2;
    const faces = a.wood[b.stain];
    const shade = ((b.id * 181) % 29) * .0021;
    if (h > .35) {
      if (dx > .25) {
        c.setTransform(dx, dy*p, 0, h, x-dy, y+dx*p);
        c.drawImage(faces[1], 0, 0, 1, 1);
      }
      if (dy > .25) {
        c.setTransform(dy, -dx*p, 0, h, x-dy+dx, y+(dx+dy)*p);
        c.drawImage(faces[2], 0, 0, 1, 1);
      }
    }
    c.setTransform(dx, dy*p, -dy, dx*p, x, y);
    c.drawImage(faces[0], 0, 0, 1, 1);
    c.fillStyle = "rgba(56,17,9," + (shade + b.cover) + ")";
    c.fillRect(.01, .01, .98, .98);
  }
  c.restore();
}

function title(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const shut = smooth(f, 27, 75);
  const size = mix(99, 111, shut);
  cube(tray, 5, 1360, 799, size, .53 + .32 * smooth(f, -24, 112), .53 + .066 * shut,
    z => z * .33 * (1 - smooth(f, 26 + z * 5, 51 + z * 6)));
  lightTable(c, a, tray);
  words(c, "The hidden", 102, 407, 157);
  words(c, "square", 85, 602, 274, red, "left", serif, "italic", -.054);
  brush(c, 130, 768, 638, arrive(f, 14, 57));
}

function layers(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const lift = smooth(f, 98, 142);
  cube(tray, 3, 501, 824, 134, .45 + .24 * smooth(f, 90, 224), .55 + lift * .045,
    z => z * 1.04 * lift);
  lightTable(c, a, tray);
  words(c, "Three layers.", 1000, 322, 124);
  reveal(c, smooth(f, 117, 132), () => {
    label(c, "Each holds 3 × 3 blocks.", 1005, 461, 56, ink, "left");
  });
  reveal(c, smooth(f, 146, 159), () => {
    math(c, "3³ = 3 × 9", 1004, 625, 108, blue);
  });
  reveal(c, smooth(f, 169, 181), () => {
    math(c, "= 27", 1140, 775, 128, blue);
  });
}

function five(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const locations = [166, 424, 743, 1122, 1603];
  const t = smooth(f, 205, 342);
  for (let k = 1; k <= 5; k++) {
    const x = locations[k-1], start = 210 + 9 * (k-1);
    const drop = smooth(f, start, start + 19);
    const bounce = span(f, start + 18, start + 36);
    cube(tray, k, x, 709, 70, .49 + .16*t, .51, () => (1-drop) * 1.18 + .079*bounce);
    reveal(c, smooth(f, start + 8, start + 20), () => {
      math(c, k + "³ = " + k ** 3, x, 916, 72, marks[k], "center");
    });
  }
  lightTable(c, a, tray);
  words(c, "Can 225 blocks make a square?", 960, 150, 114, ink, "center");
}

const stops = [330, 360, 405, 465, 525, 600];
function build(c: Pen, a: Table, f: number) {
  const k = stops.findIndex(end => end > f);
  const start = stops[k-1], end = stops[k];
  const length = end - start;
  const size = triangular(k), old = size-k;
  const settle = smooth(f, start, start + length*.44);
  const side = mix(max(1, old), size, settle);
  const unit = min(114, 680 / side) + 2.67 * smooth(f, 555, 600);
  const turn = smooth(f, 545, 600);
  const yaw = .41 * (1-turn);
  const pitch = mix(.89, pi/2, turn);
  const mid = (side - 1) / 2;
  const tray: Tray = [];
  for (const b of pieces) if (b.k <= k) {
    place(tray, b, 1328, 540 + unit*cos(pitch), unit, yaw, pitch, b.col-mid, b.row-mid, 1);
    if (b.k !== k) continue;
    const index = b.id - old*old - 1;
    const delay = index / max(1, k**3-1) * (length - 29);
    const move = smooth(f, start + delay + 5, start + delay + 25);
    if (move === 1) continue;
    const dest = tray.pop()!;
    const d = (k-1)/2;
    const s = min(107, 365/k);
    const drop = (1 - arrive(f, start, start + 10)) * .62;
    place(tray, b, 380, 799, s, .68, .59, b.x-d, b.y-d, k-b.z+drop);
    const item = tray[tray.length-1];
    const arc = sin(move*pi);
    item.x = mix(item.x, dest.x, move);
    item.y = mix(item.y, dest.y, move) - 219*arc;
    item.ground = mix(item.ground, dest.ground, move);
    item.order = mix(item.order, dest.order, move) + 430*arc;
    item.size = mix(item.size, dest.size, move);
    item.yaw = mix(item.yaw, dest.yaw, move) + .24*arc;
    item.pitch = mix(item.pitch, dest.pitch, move);
  }
  lightTable(c, a, tray);
  const caption = 1 - smooth(f, 580, 600);
  reveal(c, caption, () => {
    words(c, "One layer deep.", 100, 122, 90);
    math(c, k + "³ = " + k ** 3, 101, 251, 108, marks[k]);
  });
}

function bracket(c: Pen, x: number, y: number, length: number, tone: string) {
  c.beginPath();
  c.moveTo(x+2, y+9);
  c.lineTo(x+2, y);
  c.lineTo(x+length-2, y);
  c.lineTo(x+length-2, y+9);
  c.strokeStyle = tone;
  c.lineWidth = 3;
  c.stroke();
}

function edge(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  for (const b of pieces) {
    const ping = 613 + (b.k-1)*9;
    const bump = (b.row===0 || b.col===0) ? span(f, ping-9, ping+13) : 0;
    place(tray, b, 1328, 540 - 7*bump, 48, 0, pi/2, b.col-7, b.row-7, 1);
  }
  lightTable(c, a, tray);
  words(c, "Count one edge.", 98, 270, 111);
  for (let k = 1; k <= 5; k++) {
    const left = triangular(k)-k;
    const t = smooth(f, 602+(k-1)*9, 614+(k-1)*9);
    reveal(c, t, () => {
      bracket(c, 968+48*left, 156, 48*k, marks[k]);
      label(c, String(k), 968+48*(left+k/2), 109, 53, marks[k]);
      const x = 132 + (k-1)*147;
      if (k > 1) math(c, "+", x-72, 439, 68, ink, "center");
      math(c, String(k), x, 439, 92, marks[k], "center");
    });
  }
  reveal(c, smooth(f, 650, 664), () => {
    label(c, "15 blocks on each side.", 102, 570, 52, ink, "left");
  });
  reveal(c, smooth(f, 672, 686), () => {
    math(c, "15² = 225", 96, 763, 146, red);
    brush(c, 371, 858, 290, arrive(f, 687, 709));
  });
}

function border(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const apart = smooth(f, 726, 765);
  for (const b of pieces) {
    const right = b.col >= 10;
    const x = 968 - apart*68 + (right ? 72*apart : 0);
    const y = 180 - apart*24 + (b.k===5 && !right ? 72*apart : 0);
    place(tray, b, x+24, y+24, 48, 0, pi/2, b.col, b.row, 1,
      b.k===5 && !right && f >= 751 ? 6 : b.k);
  }
  lightTable(c, a, tray);
  words(c, "Split the border.", 93, 294, 109);
  reveal(c, smooth(f, 739, 758), () => {
    label(c, "Both strips are 5 wide.", 100, 426, 53, ink, "left");
  });
  reveal(c, smooth(f, 759, 780), () => {
    math(c, "15 = 1 + 2 + 3 + 4 + 5", 99, 601, 71, red);
    bracket(c, 1452, 135, 240, red);
    label(c, "5", 1572, 91, 53, red);
    label(c, "15", 1762, 516, 57, red);
  });
  reveal(c, smooth(f, 780, 799), () => {
    math(c, "10 = 4 + 3 + 2 + 1", 99, 740, 71, marks[6]);
    label(c, "10", 1140, 1001, 55, marks[6]);
    label(c, "5", 843, 828, 53, marks[6]);
  });
}

function strips(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const open = smooth(f, 840, 879);
  const expand = smooth(f, 881, 925);
  const pitch = pi/2;
  const off = smooth(f, 840, 860);
  const unit = mix(48, 54, open);
  const center = (g: number) => 268 + 346*g;
  for (const b of pieces) {
    if (b.k !== 5) {
      if (off < 1) place(tray, b, 924-1490*off, 180, 48, 0, pitch, b.col, b.row, 1);
      continue;
    }
    const tall = b.col >= 10;
    const u = tall ? b.row : b.col;
    const v = tall ? 12-b.col : b.row-12;
    const start = tall ? 1572 : 1140;
    const length = tall ? 15 : 10;
    const yaw = tall ? (1-open)*pi/2 : 0;
    const h = u - (length-1)/2;
    const clearance = tall ? 0 : 82*sin(pi*open);
    const left = mix(start, 960, open) + unit*(h*cos(yaw)-v*sin(yaw)) - clearance;
    const y = mix(tall ? 516 : 828, tall ? 366 : 732, open) + unit*(h*sin(yaw)+v*cos(yaw));
    const g = tall ? [1,3,6,10,15].findIndex(n=>u<n) : [4,7,9,10].findIndex(n=>u<n);
    const offset = tall ? u - g*(g+1)/2 : u - g*(9-g)/2 + g+1;
    const dock = smooth(f, 956+g*6, 981+g*6);
    const x = mix(left, center(g) + unit*(offset-2), expand);
    const row = mix(y, 529 + unit*v, dock);
    const stack = smooth(f, 1061+(4-g)*9, 1090+(4-g)*9);
    const diameter = mix(unit, 101, stack);
    const tilt = mix(pitch, .58, stack);
    const spin = mix(yaw, .68, stack);
    const lift = sin(stack*pi);
    const cx = stack ? mix(center(g), 1361, stack) : x;
    const cy = stack ? mix(529, 800, stack) : row;
    place(tray, b, cx, cy, diameter, spin, tilt, stack ? offset-2 : 0, stack ? v : 0,
      1+(4-g)*stack, tall ? 5 : 6);
    const cell = tray[tray.length-1];
    cell.y -= (220-52*g)*lift;
    cell.order += 430*lift;
  }
  lightTable(c, a, tray);
  reveal(c, span(f, 869, 976), () => {
    words(c, "Pair the lengths in reverse order.", 960, 100, 92, ink, "center");
  });
  reveal(c, span(f, 976, 1067), () => {
    words(c, "Each pair makes a 5 × 5 layer.", 960, 178, 103, ink, "center");
  });
  for (let j = 0; j < 5; j++) {
    const x = center(j);
    reveal(c, span(f, 896+j*4, 969+j*6), () => {
      label(c, String(j+1), x+(j-4)*27, 186, 53, red);
      label(c, String(4-j), x+(j+1)*27, 933, 53, marks[6]);
    });
    reveal(c, span(f, 972+j*6, 1061), () => {
      math(c, (j+1) + " + " + (4-j), x, 771, 69, ink, "center");
    });
  }
  reveal(c, smooth(f, 1114, 1124), () => {
    words(c, "At step k", 101, 172, 119);
    label(c, "Both strips are k wide.", 107, 296, 49, ink, "left");
    math(c, "1 + (k − 1) = k", 103, 428, 77);
    math(c, "2 + (k − 2) = k", 103, 538, 77);
    math(c, "⋯", 276, 620, 77);
    math(c, "k + 0 = k", 103, 701, 77);
  });
  reveal(c, smooth(f, 1121, 1133), () => {
    label(c, "k layers, each k by k", 107, 832, 51, ink, "left");
    math(c, "k × k × k = k³", 102, 947, 82, red);
  });
}

function identity(c: Pen, a: Table, f: number) {
  const tray: Tray = [];
  const p = smooth(f, 1200, 1319);
  const size = 46;
  for (const b of pieces) {
    const bounce = span(f, 1204 + 6*b.k, 1227 + 6*b.k);
    place(tray, b, 1388, 570, size, .17 + .12*p, 1.19-.14*p, b.col-7, b.row-7, 1+.51*bounce);
  }
  lightTable(c, a, tray);
  words(c, "The hidden square", 92, 233, 102);
  math(c, "1³ + 2³ + ⋯ + n³", 98, 418, 93);
  math(c, "= (1 + 2 + ⋯ + n)²", 94, 551, 93, red);
  reveal(c, smooth(f, 1220, 1237), () => {
    math(c, "1³ + 2³ + 3³ + 4³ + 5³", 103, 735, 68);
    math(c, "= 15² = 225", 102, 855, 91, red);
    brush(c, 403, 929, 170, arrive(f, 1243, 1268));
  });
}

export function paintSquare(c: Pen, a: Table, f: number) {
  c.save();
  c.drawImage(a.paper, 0, 0);
  if (f < 90) title(c, a, f);
  else if (f < 210) layers(c, a, f);
  else if (f < 330) five(c, a, f);
  else if (f < 600) build(c, a, f);
  else if (f < 720) edge(c, a, f);
  else if (f < 840) border(c, a, f);
  else if (f < 1200) strips(c, a, f);
  else identity(c, a, f);
  c.restore();
}
