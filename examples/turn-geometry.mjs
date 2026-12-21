import {existsSync, mkdirSync, realpathSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";

const widths = {L: 0.64, O: 0.84, K: 0.83, A: 0.84, G: 0.84, I: 0.22, N: 0.8};
const pairings = [[0, 0], [1, 1], [2, 2], [2, 3], [3, 4]];
const layers = 44;

function outline(letter, h) {
  const w = widths[letter];
  if (letter === "L") return [[0, h < 0.2 ? w : 0.22]];
  if (letter === "I") return [[0, w]];
  if (letter === "K") {
    const points = [[0, 0], [0.22, 0], [0.22, 0.32], [0.31, 0.424], [0.58, 0],
      [0.83, 0], [0.46, 0.586], [0.82, 1], [0.56, 1], [0.22, 0.60], [0.22, 1], [0, 1]];
    const hits = [];
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      const [u, v] = points[(i + 1) % points.length];
      if ((y > h) !== (v > h)) hits.push(x + (u - x) * (h - y) / (v - y));
    }
    hits.sort((a, b) => a - b);
    return Array.from({length: hits.length / 2}, (_, i) => hits.slice(i * 2, i * 2 + 2));
  }
  if (letter === "A") {
    const x = h * 0.291;
    if (h >= 0.19 && h < 0.36) return [[x, w - x]];
    return [[x, x + 0.224], [w - x - 0.224, w - x]];
  }
  if (letter === "N") {
    const slope = 0.58 * (1 - h);
    return [[0, 0.207], [slope, slope + 0.22], [w - 0.207, w]];
  }
  if (letter === "G" || letter === "O") {
    const half = (rx, ry) => rx * Math.max(0, 1 - Math.abs((h - 0.5) / ry) ** 2.6) ** (1 / 2.6);
    const outer = half(0.42, 0.5);
    const inner = half(0.195, 0.305);
    if (letter === "G" && h >= 0.52 && h < 0.67) return [[0.42 - outer, 0.42 - inner]];
    const right = letter === "G" && h >= 0.35 && h < 0.52 ? 0.406 : 0.42 + inner;
    return [[0.42 - outer, 0.42 - inner], [right, 0.42 + outer]];
  }
  throw new Error("Missing letter " + letter);
}

function slice(letter, h) {
  const merged = [];
  for (const [left, right] of outline(letter, h).sort((a, b) => a[0] - b[0])) {
    const previous = merged.at(-1);
    if (previous && left <= previous[1] + 0.002) previous[1] = Math.max(previous[1], right);
    else merged.push([left, right]);
  }
  return merged;
}

function wordAt(word, z) {
  const gap = 0.044;
  const length = [...word].reduce((sum, letter) => sum + widths[letter], gap * (word.length - 1));
  let offset = -length / 2;
  return [...word].map(letter => {
    const sample = distance => slice(letter, (z + distance) / layers);
    const center = sample(0.5);
    const start = sample(0.045);
    const end = sample(0.955);
    const intervals = center.map(([a, b], index) => {
      const bottom = center.length === start.length ? start[index] : [a, b];
      const top = center.length === end.length ? end[index] : [a, b];
      return [...bottom, ...top].map(value => value + offset);
    });
    offset += widths[letter] + gap;
    return intervals;
  });
}

export function geometry() {
  const parts = [];
  for (let z = 0; z < layers; z++) {
    const front = wordAt("LOOK", z);
    const side = wordAt("AGAIN", z);
    const low = (z + 0.045) / layers - 0.5;
    const high = (z + 0.955) / layers - 0.5;
    for (const [a, b] of pairings) {
      for (const [x0, x1, x2, x3] of front[a]) {
        for (const [y0, y1, y2, y3] of side[b]) {
          parts.push([low, high, x0, x1, y0, y1, x2, x3, y2, y3, a, b, z]);
        }
      }
    }
  }
  parts.sort((a, b) => a[12] - b[12] || a[2] - b[2] || b[4] - a[4]);
  const cameras = Array.from({length: 121}, (_, i) => {
    const p = i / 120;
    const angle = p * p * (3 - 2 * p) * Math.PI / 2;
    const arc = Math.sin(2 * angle);
    const elevation = 17 * Math.PI / 180 * arc ** 1.25;
    return [angle, elevation, 4.15 + 1.58 * arc];
  });
  return {parts, cameras, layers};
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  if (process.argv.length !== 3 || !process.argv[2]) throw new Error("Usage: node turn-geometry.mjs NEW_FOLDER");
  const result = geometry();
  const folder = resolve(process.argv[2]);
  mkdirSync(folder);
  writeFileSync(join(folder, "geometry.json"), JSON.stringify(result) + "\n", {flag: "wx"});
  process.stdout.write(`${result.parts.length} parts and ${result.cameras.length} views in ${folder}\n`);
}
