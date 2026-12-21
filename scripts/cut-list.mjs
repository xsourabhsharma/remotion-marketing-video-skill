import {existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const rates = new Map([["24", 24], ["25", 25], ["30", 30], ["24000/1001", 24], ["30000/1001", 30]]);
const valid = x => Number.isSafeInteger(x) && x >= 0;

function assert(ok, why) {
  if (!ok) throw new Error(why);
}

function timecode(frame, base) {
  assert(valid(frame) && frame < base * 86400, "NDF timecode must fit within one day.");
  const whole = Math.floor(frame / base);
  return [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60, frame % base]
    .map(n => String(n).padStart(2, "0")).join(":");
}

export function cutList(job) {
  const {title, rate, recordStart = 0, events} = job ?? {};
  const base = rates.get(rate);
  assert(base && valid(recordStart), "Use a supported NDF string rate and a record start frame.");
  assert(typeof title === "string" && /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/.test(title), "Use a short ASCII title.");
  assert(Object.keys(job).every(k => ["title", "rate", "events", "recordStart"].includes(k)),
    "Unexpected field. Only straight cuts at a single non-drop rate are supported.");
  assert(Array.isArray(events) && events.length > 0 && events.length < 1000, "Provide 1-999 cuts.");
  const tc = frame => timecode(frame, base);
  const lines = ["TITLE: " + title, "FCM: NON-DROP FRAME", ""];
  const rows = [];
  const sources = new Map();
  let cursor = recordStart;
  for (const [index, event] of events.entries()) {
    const {reel, file, start, end, mediaStart = 0} = event ?? {};
    const number = String(index + 1).padStart(3, "0");
    assert(typeof reel === "string" && /^[A-Z0-9]{1,8}$/.test(reel) && !["BL", "BLK"].includes(reel),
      "Use a 1-8 character media reel name at " + number);
    assert(typeof file === "string" && /^[A-Za-z0-9][A-Za-z0-9_. -]{0,194}\.[A-Za-z0-9]{2,5}$/.test(file),
      "Use a plain source filename at " + number);
    assert(Object.keys(event).every(k => ["reel", "file", "start", "end", "mediaStart"].includes(k)),
      "Unsupported effect or event field at " + number);
    assert(valid(start) && valid(end) && end > start && valid(mediaStart), "Invalid source frames at " + number);
    const prior = sources.get(reel);
    assert(!prior || (prior.file === file && prior.mediaStart === mediaStart), "Reel changed identity at " + number);
    sources.set(reel, {file, mediaStart});
    const length = end - start;
    const times = [mediaStart + start, mediaStart + end, cursor, cursor + length].map(tc);
    lines.push(`${number}  ${reel.padEnd(8)} V     C        ${times.join(" ")}`, "* FROM CLIP NAME: " + file, "");
    rows.push({number, reel, file, start, end, from: cursor - recordStart, length,
      sourceIn: times[0], sourceOut: times[1], recordIn: times[2], recordOut: times[3]});
    cursor += length;
  }
  return {edl: lines.join("\r\n") + "\r\n", report: {title, rate, recordStart, frames: cursor - recordStart, rows}};
}

function save(file, dir) {
  if (!file || !dir || !file.toLowerCase().endsWith(".json")) throw new Error("Usage: node cut-list.mjs CUTS.json NEW_FOLDER");
  const entry = statSync(file);
  assert(entry.isFile() && entry.size <= 2_000_000, "Use a small local edit description.");
  const {edl, report} = cutList(JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")));
  mkdirSync(dir);
  writeFileSync(join(dir, "picture.edl"), edl, {flag: "wx"});
  writeFileSync(join(dir, "conform.json"), JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
  process.stdout.write(`${report.rows.length} cuts, ${report.frames} frames. Picture only. Check reel names and NDF timecode on import.\n`);
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  try {
    if (process.argv.length !== 4) throw new Error("Usage: node cut-list.mjs CUTS.json NEW_FOLDER");
    save(process.argv[2], process.argv[3]);
  } catch (error) {
    process.stderr.write("Cut list failed. " + error.message + "\n");
    process.exitCode = 1;
  }
}
