type Brush = CanvasRenderingContext2D;
type Run = [number, number];
type Face = [number, number, number, number];
type Blade = {first: Face; second: Face; row: number; place: number; id: number};
const {sin, cos, min, max, abs, PI} = Math;
const rows = 32;
const unit = (n: number) => min(1, max(0, n));
const blend = (a: number, b: number, n: number) => a + (b - a) * n;
const ease = (f: number, a: number, b: number) => {
  const p = unit((f - a) / (b - a));
  return p * p * (3 - 2 * p);
};
const bump = (f: number, at: number, range: number) => Math.exp(-(((f - at) / range) ** 2));
const hash = (i: number) => (Math.imul((i * 731 + 17) ^ 3251, 1597334677) >>> 0) / 4294967296;

function surface(w: number, h: number) {
  const s = document.createElement("canvas");
  s.width = w;
  s.height = h;
  const c = s.getContext("2d", {willReadFrequently: true});
  if (!c) throw new Error("The title needs a 2D canvas.");
  return c;
}

function masks(text: string) {
  if (!/^[A-Z0-9]{1,10}$/.test(text)) throw new Error("Supply 1-10 capital letters or digits per view.");
  const ctx = surface(2000, 360);
  const font = '900 228px Impact, "Arial Black", "DejaVu Sans", sans-serif';
  ctx.font = font;
  const widths = Array.from(text, ch => ctx.measureText(ch).width);
  const width = widths.reduce((sum, w) => sum + w) + 6 * (text.length - 1);
  ctx.save();
  ctx.scale(1976 / width, 1);
  let pos = 0;
  for (let k = 0; k < text.length; k++) {
    ctx.fillText(text[k], pos, 264);
    pos += widths[k] + 6;
  }
  ctx.restore();
  const img = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  let left = img.width, right = -1, top = img.height, bottom = -1;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 127) {
    const x = (i >> 2) % img.width, y = Math.floor((i >> 2) / img.width);
    left = min(x, left); right = max(x, right);
    top = min(top, y); bottom = max(bottom, y);
  }
  if (right <= left || bottom <= top) throw new Error("Missing letter contours.");
  const line = (t: number) => {
    const y = Math.round(blend(top, bottom, t));
    const out: Run[] = [];
    let start = -1;
    for (let x = left; x <= right + 1; x++) {
      const dark = img.data[4 * (y * img.width + x) + 3] >= 128;
      if (dark && start < 0) start = x;
      if (!dark && start >= 0) {
        if (x - start > 1) out.push([(start - left) / (1 + right - left) - .5, (x - left) / (1 + right - left) - .5]);
        start = -1;
      }
    }
    return out;
  };
  return Array.from({length: rows}, (_, i) => {
    const mid = line((i + .5) / rows);
    const upper = line((i + .06) / rows);
    const lower = line((i + .94) / rows);
    if (!mid.length) throw new Error("A row contained no ink. Choose a continuous capital style.");
    const match = (set: Run[], run: Run, j: number): Run => {
      const pick = set[j];
      if (set.length !== mid.length || max(pick[0], run[0]) >= min(pick[1], run[1])) return run;
      return max(abs(pick[0] - run[0]), abs(pick[1] - run[1])) < .037 ? pick : run;
    };
    return mid.map((band, j): Face => [...match(upper,band,j), ...match(lower,band,j)]);
  });
}

// Pair adjacent spans by their rank. Each span in each view must occur at least once.
export function intersect(a: Face[][], b: Face[][]) {
  if (a.length !== b.length || !a.length) throw new Error("The two masks need the same number of rows.");
  const plates: Blade[] = [];
  for (let row = 0; row < a.length; row++) {
    const count = max(a[row].length, b[row].length);
    if (!a[row].length || !b[row].length) throw new Error("Both masks need ink at every height.");
    for (let k = 0; k < count; k++) {
      const p = (k + .5) / count;
      const first = a[row][Math.floor(p * a[row].length)];
      const second = b[row][Math.floor(p * b[row].length)];
      plates.push({first, second, row, place: p, id: plates.length});
    }
  }
  return plates;
}

export function stock(front: string, side: string) {
  const plates = intersect(masks(front), masks(side));
  const paper = surface(256, 256);
  const pix = paper.createImageData(256, 256);
  let state = 37473;
  for (let i = 0; i < pix.data.length; i += 4) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const tone = state >>> 24;
    pix.data[i] = pix.data[i + 1] = pix.data[i + 2] = tone;
    pix.data[i + 3] = 255;
  }
  paper.putImageData(pix, 0, 0);
  return {front, side, plates, paper: paper.canvas};
}

type Stock = ReturnType<typeof stock>;
type Metal = [CanvasGradient, CanvasGradient, CanvasGradient];
function materials(c: Brush, w: number, h: number, f: number, dark: boolean): Metal {
  const move = sin(f * .039) * .28 + .36 * sin(f * .014);
  const make = (colors: string[], shift: number, tilt: number) => {
    const g = c.createLinearGradient(w * (shift - .42), .15 * h, w * (shift + 1.49), .15 * h + w * tilt);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  if (dark) return [
    make(["#543222","#ff8144","#ffd59c","#d85719","#ffab6b","#fa622f","#7c220d","#fdb293","#97340b"], move, .32),
    make(["#0f2e80","#4a9bec","#b9e4ff","#254ac9","#1d60ed","#76baff","#072573","#478aef"], -move, -.21),
    make(["#292e37","#acbbcf","#fcffff","#6c7481","#d1def2","#f9faf8","#656b72","#515761"], move, -.65),
  ];
  return [
    make(["#ad2306","#e4330b","#ff6b31","#f24008","#ed3102","#ff5017","#ff9360","#cf250b","#912603"], move, .28),
    make(["#13246a","#0b3cca","#326bfd","#1337d4","#1241ed","#457cf9","#223ab0","#081c69"], -move, -.22),
    make(["#626261","#b1b1a9","#fffef4","#a8a99d","#dadbcf","#f6f4eb","#b3b6af","#a4a297"], move, -.51),
  ];
}

// Orthographic view. At the two stops the horizontal coordinate is exactly
// the first mask's x or the second mask's y. The top bevel stays inside.
function sculpture(c: Brush, model: Stock, metal: Metal, frame: number, yaw: number, lift: number,
  size: number, height: number, centerX: number, centerY: number, spread: number, assembled: number, dark: boolean) {
  const ca = cos(yaw), sa = sin(yaw), co = cos(lift), si = sin(lift);
  const width = size / (ca + sa);
  const topView = lift > .0001;
  const paint = model.plates.map(plate => {
    const {first, second, row, place, id} = plate;
    const y = (row + .5) / rows - .5;
    const seed = hash(id + 3);
    const wind = sin(frame * .083 - 4.1 * place + 5 * y);
    const gap = (1 - assembled) * (1 - ease(frame, 3 + row * .48 + 5 * place, 17 + row * .64 + 7 * place));
    const helix = row * .154 + place * 1.8 - (frame - 240) * .087;
    const xy = spread * (.40 * y + .122 * wind + .16 * sin(helix));
    const dx = (xy + gap * (.051 * wind - .11 * y)) * size;
    const dy = (spread * (.97 * y + .33 * cos(helix) + .09 * sin(11 * place - row * .2)) +
      gap * (.72 * y + .018 * sin(row))) * height;
    const z = (ca * (second[0] + second[1]) - sa * (first[0] + first[1])) * .5 * width;
    const order = co * z - si * (y * height + dy);
    return {plate, dx, dy, order, seed};
  });
  paint.sort((a,b) => a.order - b.order || b.plate.row - a.plate.row);
  const p = new Float64Array(16);
  const set = (idx: number, x: number, y: number, z: number, dx: number, dy: number) => {
    p[idx * 2] = centerX + dx + width * (ca * x + sa * y);
    p[idx * 2 + 1] = centerY + (dy + height * z) * co + width * (ca * y - sa * x) * si;
  };
  const face = (a: number, b: number, j: number, k: number, tone: number, shade: number) => {
    c.beginPath();
    c.moveTo(p[2*a],p[2*a+1]); c.lineTo(p[2*b],p[2*b+1]);
    c.lineTo(p[2*j],p[2*j+1]); c.lineTo(p[2*k],p[2*k+1]); c.closePath();
    c.fillStyle = metal[tone]; c.fill();
    if (abs(shade) > .015) {
      c.fillStyle = shade > 0 ? "rgb(255,251,220)" : "rgb(12,6,13)";
      c.globalAlpha = abs(shade); c.fill(); c.globalAlpha = 1;
    }
  };
  for (const {plate, dx, dy, seed} of paint) {
    const {first: a, second: b, row, place} = plate;
    const high = (row + .041) / rows - .5;
    const low = (row + .959) / rows - .5;
    set(0,a[0],b[0],high,dx,dy); set(1,a[1],b[0],high,dx,dy);
    set(2,a[1],b[1],high,dx,dy); set(3,a[0],b[1],high,dx,dy);
    set(4,a[2],b[2],low,dx,dy); set(5,a[3],b[2],low,dx,dy);
    set(6,a[3],b[3],low,dx,dy); set(7,a[2],b[3],low,dx,dy);
    const key = .75 * place + .22 * row / rows;
    const sweep = bump(key, -.22 + 1.44 * ((frame % 80) / 80), .077);
    const shine = (seed - .5) * .1 - .14 * row / rows + .21 * sweep;
    if (topView) face(0,1,2,3,2, shine * 1.1 + .17 * sin(.2 * frame + key * 7) - .13);
    if (ca > .0001) face(3,2,6,7,0,shine - .21 * sa);
    if (sa > .0001) face(0,3,7,4,1,shine - .15 * ca);
    c.beginPath();
    c.moveTo(p[0],p[1]); c.lineTo(p[6],p[7]); c.lineTo(p[4],p[5]);
    c.lineWidth = max(.6, height / rows * .068);
    c.strokeStyle = dark ? "rgba(255,248,225,.65)" : "rgba(255,241,199,.58)";
    c.stroke();
    c.beginPath(); c.moveTo(p[8],p[9]); c.lineTo(p[14],p[15]); c.lineTo(p[12],p[13]);
    c.lineWidth = max(.6, height / rows * .094); c.strokeStyle = "rgba(22,8,2,.37)"; c.stroke();
  }
}

function pool(c: Brush, x: number, y: number, w: number, h: number, opacity: number, warm: boolean) {
  c.save();
  c.translate(x,y); c.scale(w,h);
  const spot = c.createRadialGradient(0,0,0,0,0,1);
  const rgb = warm ? "111,45,11" : "21,26,57";
  spot.addColorStop(0, "rgba(" + rgb + "," + opacity + ")");
  spot.addColorStop(.47, "rgba(" + rgb + "," + opacity * .54 + ")");
  spot.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = spot; c.fillRect(-1,-1,2,2); c.restore();
}

export function drawTurn(c: Brush, model: Stock, frame: number) {
  const w = c.canvas.width, h = c.canvas.height;
  const f = frame;
  const portrait = unit((h / w - .5625) / 1.215);
  const dark = f >= 193 && f < 290;
  const yaw0 = ease(f,78,150) - ease(f,207,299) + ease(f,344,400);
  const yaw = yaw0 * PI / 2;
  const opened = max(0, sin(PI * yaw0));
  const macro = 1 - ease(f, 0, 45);
  const plunge = f >= 193 ? 1 - ease(f,193,240) : 0;
  const flare = ease(f,206,247) * (1 - ease(f,250,297));
  const signed = ease(f,398,435);
  const lift = .369 * opened + .20 * macro + .22 * flare + .19 * plunge;
  const zoom = 1 + 2.22 * macro ** 2 + 2.28 * plunge ** 2;
  const length = blend(model.front.length, model.side.length, yaw0);
  const aim = min(h * (.385 + .045 * portrait), w / (max(2.15, length * .48)) * (1 + .75 * portrait));
  const titleH = min(aim, h * .345) * (1 - .2 * signed) * (1 - flare * .17);
  const endLength = max(model.front.length, model.side.length);
  const cover = max(1.36, min(endLength * .65, model.side.length * .84));
  const titleW = min(w * .862, titleH * blend(max(1.36,length * .65), cover, signed)) * (1 - .247 * flare);
  const x = w * (.5 + .68 * macro ** 2 - .41 * plunge ** 2);
  const y = h * (.495 - .12 * macro + .12 * plunge) + signed * titleH * .568;
  const bg = c.createLinearGradient(0,0,w*.57,h);
  if (dark) {
    bg.addColorStop(0, "#17191c"); bg.addColorStop(.7,"#0a0b0d"); bg.addColorStop(1,"#202327");
  } else {
    bg.addColorStop(0,"#e4e0d6"); bg.addColorStop(.29,"#f8f5eb"); bg.addColorStop(.7,"#f3f0e6"); bg.addColorStop(1,"#dcd6c8");
  }
  c.fillStyle = bg; c.fillRect(0,0,w,h);
  const metal = materials(c,w,h,f,dark);
  if (!dark) {
    const floor = y + titleH * zoom * .61;
    const band = titleW * zoom;
    pool(c,x + .026 * w, floor, band * .62, .09 * h, .13, yaw0 < .5);
    pool(c,x,floor - .026*h, band * .47, .025 * h, .088, false);
  }
  c.save();
  c.translate(x,y);
  c.rotate((-.045 * opened + .11 * macro - .40 * plunge - .08 * flare) * (1 + .8 * portrait));
  c.translate(-x,-y);
  sculpture(c,model,metal,f,yaw,lift,titleW*zoom,titleH*zoom,x,y,flare,1-macro,dark);
  c.restore();
  if (signed > 0) {
    c.save();
    const height = min(h * .345, w / max(2.15, model.front.length*.48) * (1 + .75 * portrait)) * .80;
    const sw = min(w*.862, height * max(1.36, min(endLength*.65, model.front.length*.84)));
    const ny = y - titleH * .569 - .568 * height + height * (1 - signed);
    c.beginPath();
    c.rect(0,0, w, y - .569*titleH);
    c.clip();
    sculpture(c,model,metal,f,0,0,sw,height,w*.5,ny,0,1,false);
    c.restore();
  }
  const pattern = c.createPattern(model.paper,"repeat");
  if (pattern) {
    c.save(); c.fillStyle = pattern; c.globalAlpha = dark ? .032 : .043;
    c.fillRect(0,0,w,h); c.restore();
  }
}
