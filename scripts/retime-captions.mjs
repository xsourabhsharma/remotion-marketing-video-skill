import {existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";

function check(ok, message) {
  if (!ok) throw new Error(message);
}

const time = n => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER;
const frame = n => Number.isSafeInteger(n) && n >= 0;
const toleranceMs = 1e-7;

function validate({fps, cues, cuts}) {
  check(Number.isFinite(fps) && fps > 0, "Use a positive numeric fps.");
  check(Array.isArray(cues) && cues.length, "Supply source phrase cues.");
  check(Array.isArray(cuts) && cuts.length, "Supply at least one audible range.");
  let previous = 0;
  for (const [i, cue] of cues.entries()) {
    const {startMs, endMs, text, timestampMs, confidence, pageBreakAfter} = cue ?? {};
    const label = `Source cue ${i + 1}`;
    check(time(startMs) && time(endMs) && startMs >= previous && endMs > startMs,
      label + " needs ordered, non-overlapping times in milliseconds.");
    check(typeof text === "string" && text.trim() && !/\n\s*\n|\0|-->|\r(?!\n)/.test(text.replaceAll("\r\n", "\n")),
      label + " needs subtitle text without blank lines, nulls or timing arrows.");
    check(timestampMs == null || (time(timestampMs) && timestampMs >= startMs && timestampMs <= endMs),
      label + " has a timestamp outside its interval.");
    check(confidence == null || (time(confidence) && confidence <= 1), label + " has invalid confidence.");
    check(pageBreakAfter === undefined || typeof pageBreakAfter === "boolean", label + " has an invalid page break.");
    previous = endMs;
  }
  previous = 0;
  const sourceOut = [];
  for (const [i, cut] of cuts.entries()) {
    const {fromFrame, durationInFrames, sourceInMs, playbackRate = 1} = cut ?? {};
    const label = `Cut ${i + 1}`;
    check(frame(fromFrame) && frame(durationInFrames) && durationInFrames > 0 &&
      frame(fromFrame + durationInFrames) && fromFrame >= previous, label + " needs ordered, non-overlapping program frames.");
    check(time(sourceInMs) && Number.isFinite(playbackRate) && playbackRate > 0,
      label + " needs a nonnegative sourceInMs and positive playbackRate.");
    check(Object.keys(cut).every(key => ["fromFrame", "durationInFrames", "sourceInMs", "playbackRate"].includes(key)),
      label + " has an unknown field. Use playbackRate for speed.");
    previous = fromFrame + durationInFrames;
    const out = sourceInMs + durationInFrames * 1000 / fps * playbackRate;
    check(time(out) && out > sourceInMs && time(previous * 1000 / fps), label + " exceeds the supported time range.");
    sourceOut.push(out);
  }
  return sourceOut;
}

function firstOverlap(cues, ms) {
  let low = 0;
  let high = cues.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (cues[mid].endMs <= ms) low = mid + 1;
    else high = mid;
  }
  return low;
}

export function retime(job) {
  const sourceOut = validate(job);
  const {fps, cues, cuts} = job;
  const captions = [];
  const map = [];
  const warnings = [];
  const at = f => f * 1000 / fps;
  const snap = ms => {
    const nearest = Math.round(ms * fps / 1000);
    return Math.abs(ms - at(nearest)) < toleranceMs ? at(nearest) : ms;
  };
  const firstFrame = ms => {
    const near = Math.round(ms * fps / 1000);
    return at(near) < ms ? near + 1 : near;
  };
  for (const [k, cut] of cuts.entries()) {
    const {fromFrame, sourceInMs, playbackRate = 1} = cut;
    const outMs = sourceOut[k];
    const continuous = k > 0 && cuts[k - 1].fromFrame + cuts[k - 1].durationInFrames === fromFrame &&
      Math.abs(sourceOut[k - 1] - sourceInMs) <= toleranceMs;
    const program = ms => snap(at(fromFrame) + (ms - sourceInMs) / playbackRate);
    for (let i = firstOverlap(cues, sourceInMs); i < cues.length && cues[i].startMs < outMs; i++) {
      const cue = cues[i];
      const startMs = program(Math.max(sourceInMs, cue.startMs));
      const endMs = program(Math.min(outMs, cue.endMs));
      if (endMs <= startMs) continue;
      const prior = map.at(-1);
      const joinsPrior = continuous && prior?.sourceCue === i + 1 && (prior.lastCut ?? prior.cut) === k;
      const stamp = cue.timestampMs;
      const stampIn = joinsPrior ? Math.min(sourceOut[k - 1], sourceInMs) : sourceInMs;
      const timestampMs = stamp != null && stamp >= stampIn && stamp < outMs ? program(Math.max(stamp, sourceInMs)) : null;
      if (joinsPrior) {
        const previous = captions.at(-1);
        previous.endMs = endMs;
        previous.timestampMs ??= timestampMs;
        prior.lastCut = k + 1;
        continue;
      }
      const caption = {text: cue.text, startMs, endMs, timestampMs, confidence: cue.confidence ?? null};
      if (cue.pageBreakAfter !== undefined) caption.pageBreakAfter = cue.pageBreakAfter;
      captions.push(caption);
      map.push({cue: captions.length, cut: k + 1, sourceCue: i + 1});
    }
  }
  check(captions.length, "No cue intersects the audible cuts. Check the source clock and units.");
  // A speed boundary can leave a fragment shorter than one subtitle tick.
  for (const row of map) {
    const {startMs, endMs} = captions[row.cue - 1];
    const cue = cues[row.sourceCue - 1];
    const label = `Cut ${row.cut}, source cue ${row.sourceCue}`;
    row.clipped = cue.startMs < cuts[row.cut - 1].sourceInMs - toleranceMs ||
      cue.endMs > sourceOut[(row.lastCut ?? row.cut) - 1] + toleranceMs;
    if (row.clipped) warnings.push(label + " was clipped. Listen and adjust the words before delivery.");
    row.startFrame = firstFrame(startMs);
    row.endFrameExclusive = firstFrame(endMs);
    if (row.endFrameExclusive === row.startFrame) warnings.push(label + " is too short to appear on a video frame.");
    check(Math.round(endMs) > Math.round(startMs), label + " collapses at subtitle precision. Refine the phrase or cut.");
  }
  return {captions, review: {fps, cuts, map, warnings}};
}

function clock(ms, sep) {
  const t = Math.round(ms);
  const two = n => String(n).padStart(2, "0");
  return [Math.floor(t / 3600000), Math.floor(t / 60000) % 60, Math.floor(t / 1000) % 60]
    .map(two).join(":") + sep + String(t % 1000).padStart(3, "0");
}

export function subtitles(captions, format) {
  check(format === "vtt" || format === "srt", "Choose vtt or srt.");
  const vtt = format === "vtt";
  const sep = vtt ? "." : ",";
  const lines = captions.map(({text, startMs, endMs}, i) => {
    const timing = `${clock(startMs, sep)} --> ${clock(endMs, sep)}`;
    const plain = text.trim().replaceAll("\r\n", "\n");
    const escaped = plain.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return (vtt ? "" : `${i + 1}\n`) + timing + "\n" + (vtt ? escaped : plain) + "\n\n";
  });
  return (vtt ? "WEBVTT\n\n" : "") + lines.join("");
}

function srtMs(stamp) {
  const [hours, minutes, seconds, ms] = stamp.split(/[:,]/).map(Number);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}

export function retimeSrt(edit, source) {
  check(edit && typeof edit === "object" && !Array.isArray(edit), "Supply an edit object with fps and cuts.");
  check(!Object.hasOwn(edit, "cues"), "Remove JSON cues when using --srt. Choose one subtitle source.");
  check(Object.keys(edit).every(key => key === "fps" || key === "cuts"), "With --srt, use only fps and cuts in the edit.");
  const normalized = source.replace(/^\uFEFF/, "").replaceAll("\r\n", "\n");
  check(!/[\r\0\uFEFF]/.test(normalized), "Use UTF-8 SRT with LF or CRLF, no nulls and an optional initial BOM.");
  const lines = normalized.split("\n");
  const cues = [];
  let i = 0;
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    const label = "SRT block " + (cues.length + 1) + " at line " + (i + 1);
    check(/^\d+$/.test(lines[i++].trim()), label + " needs a numeric index.");
    const timing = /^(\d{2}:[0-5]\d:[0-5]\d,\d{3})[ \t]+-->[ \t]+(\d{2}:[0-5]\d:[0-5]\d,\d{3})$/.exec(lines[i++]?.trim());
    check(timing, label + " needs HH:MM:SS,mmm --> HH:MM:SS,mmm without positioning fields.");
    const start = i;
    while (i < lines.length && lines[i].trim()) i++;
    check(i > start, label + " needs subtitle text.");
    const text = lines.slice(start, i).join("\n");
    check(!text.includes("-->"), label + " contains another timing arrow. Separate blocks with a blank line.");
    check(!/<[a-z!/?]|\{\s*(?:\\|[a-z]:)|&(?:[a-z][a-z0-9]*|#\d+|#x[0-9a-f]+);/i.test(text),
      label + " needs plain text without tags, formatting codes or HTML entities.");
    cues.push({startMs: srtMs(timing[1]), endMs: srtMs(timing[2]), text});
  }
  check(cues.length, "The SRT has no numbered subtitle blocks.");
  return retime({...edit, cues});
}

function localPath(file) {
  check(!/^(?:[\\/]{2}|[a-z][\w+.-]+:)/i.test(file), "Use local files and a local output folder.");
  return resolve(file);
}

function localText(file, extension) {
  const path = realpathSync(localPath(file));
  check(path.toLowerCase().endsWith(extension) && statSync(path).isFile(), "Supply a local " + extension + " file.");
  return new TextDecoder("utf-8", {fatal: true, ignoreBOM: extension === ".srt"}).decode(readFileSync(path));
}

function main(args) {
  const usage = "Usage: node retime-captions.mjs EDIT.json NEW_FOLDER [--srt=SOURCE.srt]";
  if (args.length === 1 && args[0] === "--help") {
    process.stdout.write(usage + "\nUse fps, cuts and cues in the edit. With --srt, include only fps and cuts.\n" +
      "Supply numbered, non-overlapping plain UTF-8 SRT blocks with HH:MM:SS,mmm clocks and blank lines between blocks.\n");
    return;
  }
  const [file, folder, option] = args;
  check(file && folder && !folder.startsWith("--") &&
    (args.length === 2 || (args.length === 3 && /^--srt=.+$/.test(option))), usage);
  const dir = localPath(folder);
  const edit = JSON.parse(localText(file, ".json"));
  const {captions, review} = option ? retimeSrt(edit, localText(option.slice(6), ".srt")) : retime(edit);
  mkdirSync(dir);
  const save = (name, data) => writeFileSync(join(dir, name), data, {flag: "wx"});
  save("captions.json", JSON.stringify(captions, null, 2) + "\n");
  save("review.json", JSON.stringify(review, null, 2) + "\n");
  for (const format of ["srt", "vtt"]) save("captions." + format, subtitles(captions, format));
  if (review.warnings.length) process.stderr.write("Check review.json before delivery. Warnings: " + review.warnings.length + "\n");
  process.stdout.write(`Mapped ${captions.length} captions to ${dir}\n`);
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`Caption retime failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
