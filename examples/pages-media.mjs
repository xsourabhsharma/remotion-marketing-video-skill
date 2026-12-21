import {spawnSync} from "node:child_process";
import {mkdirSync, statSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {checkedMedia} from "./field-media.mjs";
import {bars, moments, takes, vent, wild} from "./PagesTime.ts";

if (process.argv.length !== 4) throw new Error("Usage: node pages-media.mjs CHECKED_WINTER_FOLDER NEW_FOLDER");
const [, , source, output] = process.argv;
const media = await checkedMedia("winter", source);
const target = resolve(output);
mkdirSync(target);
function decode(index, start, options) {
  const proc = spawnSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-n", "-threads", "1", "-protocol_whitelist", "file",
    "-ss", String(start), "-i", media[index], ...options], {cwd: target, windowsHide: true, maxBuffer: 2500000, timeout: 180000});
  if (proc.error || proc.status !== 0) throw new Error(proc.error?.message ?? proc.stderr.toString("utf8").slice(-1100));
  return proc.stdout;
}
for (const {source, name, from, count} of takes) {
  decode(source, from * 1001 / 30000, ["-an", "-frames:v", String(count), "-q:v", "2", "-threads:v", "1",
    "-vf", "eq=contrast=1.05:brightness=0.026:saturation=0.93", "-start_number", "0", name + "-%d.jpg"]);
  for (let i = 0; i < count; i++) {
    if (!statSync(join(target, name + "-" + i + ".jpg")).size) throw new Error("Missing frame " + name + i);
  }
}
const envelopes = {};
for (const take of [wild, vent]) {
  const count = take.frames * (48000 / moments.fps);
  const clip = decode(take.source, take.start, ["-vn", "-af", "aresample=48000,highpass=f=44,atrim=end_sample=" + count,
    "-ac", "1", "-ar", "48000", "-f", "s16le", "pipe:1"]);
  if (clip.length !== count * 2) throw new Error("Incomplete audio in " + take.name);
  writeFileSync(join(target, take.name + ".pcm"), clip, {flag: "wx"});
  const levels = Array.from({length: bars}, (_, bar) => {
    const a = Math.floor(bar * count / bars);
    const b = Math.floor((bar + 1) * count / bars);
    let sum = 0;
    for (let i = a; i < b; i++) sum += clip.readInt16LE(i * 2) ** 2;
    return Math.sqrt(sum / (b - a));
  });
  const peak = Math.max(...levels);
  if (peak === 0) throw new Error("Silent source " + take.name);
  envelopes[take.name] = levels.map(x => Number((x / peak).toFixed(5)));
}
writeFileSync(join(target, "waves.json"), JSON.stringify(envelopes) + "\n", {flag: "wx"});
process.stdout.write("Prepared " + takes.reduce((n, t) => n + t.count, 0) + " frames and two mono recordings.\n");
