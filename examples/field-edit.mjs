import {spawnSync} from "node:child_process";
import {existsSync, mkdirSync, realpathSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {checkedMedia, sets} from "./field-media.mjs";
import {cutList} from "../scripts/cut-list.mjs";
import {retime, subtitles} from "../scripts/retime-captions.mjs";

const rate = "30000/1001";
const fps = 30000 / 1001;
const sec = f => (f / fps).toFixed(8);
const input = (file, start) => ["-threads", "1", "-protocol_whitelist", "file", "-ss", sec(start), "-i", file];

const speech = [
  [39770, 42760, "Now, in the 1920s,\nwhen the road system was laid out,"],
  [42900, 45160, "a number of surveying benchmarks\nwere installed,"],
  [45410, 47350, "like this one right here at my feet."],
  [64370, 66020, "So in the mid-'70s,"],
  [66160, 68700, "the whole network of benchmarks\nwas resurveyed."],
  [69080, 71170, "And the surveyors couldn't\nbelieve their eyes."],
  [71170, 72620, "In fact, as the story goes,"],
  [72620, 74420, "they thought they'd done\nsomething wrong"],
  [74420, 76310, "because they found that the elevations"],
  [76310, 78710, "were very different than they were\nin the 1920s."],
  [78840, 80680, "In fact, the ground had risen"],
  [80680, 82560, "over 70 centimeters."],
];

export function survey() {
  const file = sets.survey[0][0];
  const events = [{file, reel: "YVO", start: 1181, end: 1432}, {file, reel: "YVO", start: 1932, end: 2481}];
  const cuts = [{sourceInMs: 1181 * 1000 / fps, fromFrame: 0, durationInFrames: 242},
    {sourceInMs: 1923 * 1000 / fps, fromFrame: 242, durationInFrames: 558}];
  const {captions, review} = retime({fps, cuts, cues: speech.map(([startMs, endMs, text]) => ({startMs, endMs, text}))});
  if (review.warnings.length) throw new Error(review.warnings.join("\n"));
  const {edl, report} = cutList({title: "Survey", rate, events});
  const graph = [
    "[0:v]trim=end_frame=251,setpts=PTS-STARTPTS[va]",
    "[1:v]trim=start_frame=9:end_frame=558,setpts=PTS-STARTPTS[vb]",
    "[va][vb]concat=n=2:v=1:a=0,setsar=1[vid]",
    `[0:a]atrim=end_sample=${Math.round(242 * 48000 / fps)},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=${sec(242) - 0.018}:d=0.018[aa]`,
    `[1:a]atrim=end_sample=${Math.round(558 * 48000 / fps)},asetpts=PTS-STARTPTS,afade=t=in:d=0.018,afade=t=out:st=${sec(558) - 0.084}:d=0.084[ab]`,
    "[aa][ab]concat=n=2:v=0:a=1,volume=4.5dB,alimiter=limit=0.82:level=0:latency=1[mix]",
  ];
  return {edl, report, graph, review, captions};
}

function execute(dir, args, name) {
  const result = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-n", "-v", "error", "-filter_complex_threads", "1",
    ...args, "-map_metadata", "-1", "-c:v", "libx264", "-threads:v", "2", "-preset", "veryfast", "-crf", "16",
    "-r", rate, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart",
    name + ".mp4"], {cwd: dir, encoding: "utf8", timeout: 600000, windowsHide: true});
  if (result.error || result.status !== 0) throw new Error(result.error?.message ?? result.stderr.slice(-1400));
}

function interview(dir, sources) {
  const {edl, report, graph, review, captions} = survey();
  const write = (path, text) => writeFileSync(join(dir, path), text, {flag: "wx"});
  write("Survey.srt", subtitles(captions, "srt"));
  write("Survey.vtt", subtitles(captions, "vtt"));
  write("Survey.edl", edl);
  write("Survey.json", JSON.stringify({picture: report, sound: review}, null, 2) + "\n");
  execute(dir, [...input(sources[0], 1181), ...input(sources[0], 1923), "-i", "Survey.srt", "-filter_complex", graph.join(";"),
    "-map", "[vid]", "-map", "[mix]", "-map", "2:s:0", "-c:s", "mov_text", "-metadata:s:s:0", "language=eng",
    "-disposition:s:0", "default", "-metadata", "title=Hayden Valley | Excerpt from USGS, Mike Poland, 2020",
    "-metadata", "comment=Two excerpts from The story of Yellowstone's ups and downs. Source: U.S. Geological Survey, public domain."], "Survey");
}

export const winterCuts = {
  Breaths: [
    [2, 152, 151, 0, 173], [1, 243, 112, 0, 170], [0, 769, 149, 0, 165],
    [5, 262, 104, 0, 105], [6, 150, 90, 0, 62], [4, 411, 119, 0, 88], [3, 53, 168, 0, 66],
  ],
  Snow: [[2, 37, 102, 246, 0], [1, 264, 125, 381, 0], [0, 762, 167, 386, 0]],
};

function typeSheet(portrait) {
  const [width, height] = portrait ? [720, 1280] : [1280, 536];
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Display,Georgia,92,&H002B2013,&H00000000,&H00000000,&H00000000,0,0,0,0,100,100,-3,0,1,0,0,7,0,0,0,1
Style: Small,Arial,23,&H002B2013,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,3,0,1,0,0,7,0,0,0,1
Style: Body,Georgia,55,&H00FBF9F3,&H00000000,&H00211A16,&H80211A16,0,0,0,0,100,100,-1,0,1,0,0,7,0,0,0,1
Style: Credit,Arial,27,&H00FAF9F1,&H00000000,&H00312B29,&H80312B29,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const line = (start, end, style, text) =>
    `Dialogue: 0,0:00:${start},0:00:${end},${style},,0,0,0,,${text}\n`;
  if (!portrait) return header +
    line("00.37", "04.91", "Small", "{\\pos(730,160)\\fad(480,260)}YELLOWSTONE") +
    line("00.85", "04.91", "Display", "{\\pos(723,193)\\fad(460,260)}Two breaths") +
    line("25.38", "29.38", "Credit", "{\\pos(59,426)\\fad(410,620)}Film and field recordings\\NNational Park Service");
  return header +
    line("00.00", "03.40", "Small", "{\\pos(64,123)}YELLOWSTONE") +
    line("00.00", "03.40", "Display", "{\\pos(58,177)\\fs102}Where is\\Nthe grass?") +
    line("03.41", "07.56", "Body", "{\\pos(61,137)\\fad(105,80)}A bison's hump anchors\\Npowerful neck muscles.") +
    line("07.58", "12.96", "Body", "{\\pos(61,137)\\fad(105,130)}Its head sweeps snow\\Naside to reach food.") +
    line("09.14", "12.96", "Credit", "{\\pos(62,310)\\fad(185,160)}Source and field audio\\NNational Park Service");
}

function nature(dir, name, sources) {
  const portrait = name === "Snow";
  const shots = winterCuts[name];
  const total = shots.reduce((sum, row) => sum + row[2], 0);
  const files = [];
  const wires = [];
  const report = [];
  let cursor = 0;
  shots.forEach(([media, start, frames, x, y], i) => {
    files.push(...input(sources[media], start));
    const crop = portrait ? `crop=406:720:${x}:0,scale=720:1280:flags=lanczos` : `crop=1280:536:0:${y}`;
    const exposure = media === 2 ? 0.069 : media === 1 ? 0.022 : 0;
    const saturation = media < 3 ? 0.78 : 0.91;
    wires.push(`[${i}:v]trim=end_frame=${frames},setpts=PTS-STARTPTS,${crop},eq=contrast=1.071:brightness=${exposure}:saturation=${saturation},setsar=1[v${i}]`);
    report.push({file: sets.winter[media][0], source: [start, start + frames], program: [cursor, cursor + frames], crop});
    cursor += frames;
  });
  const title = "Typography.ass";
  writeFileSync(join(dir, title), typeSheet(portrait), {flag: "wx"});
  const w = portrait ? 720 : 1280;
  const h = portrait ? 696 : 214;
  const c0 = "0x101716@" + (portrait ? "0.97" : "0.72");
  const y = portrait ? 0 : 536 - h;
  const onset = portrait ? 102 : 725;
  wires.push(shots.map((_, i) => `[v${i}]`).join("") + `concat=n=${shots.length}:v=1:a=0[cut]`);
  wires.push(`gradients=s=${w}x${h}:r=${rate}:c0=${c0}:c1=0x101716@0:x0=0:x1=0:y0=${portrait ? 145 : h}:y1=${portrait ? h : 0}:speed=0:seed=1,trim=end_frame=1[shade]`);
  const fade = portrait ? "" : `,fade=t=out:s=${total - 29}:n=28`;
  wires.push(`[cut][shade]overlay=0:${y}:enable='gte(n,${onset})':eof_action=repeat${fade},ass=${title}[vid]`);
  const layers = portrait ? [[8, 102, 0, total, 10, 34, 8.9]] : [
    [8, 92, 0, 438, 25, 68, 7.1], [7, 34, 367, 526, 89, 93, 2.25], [4, 377, 572, 209, 42, 54, 0.73],
  ];
  layers.forEach(([media, start, from, frames, fadeIn, fadeOut, gain], i) => {
    files.push(...input(sources[media], start));
    const samples = Math.round(frames * 48000 / fps);
    const delay = Math.round(from * 48000 / fps);
    wires.push(`[${shots.length + i}:a]aresample=48000,atrim=end_sample=${samples},asetpts=PTS-STARTPTS,highpass=f=42,volume=${gain},afade=t=in:d=${sec(fadeIn)},afade=t=out:st=${sec(frames - fadeOut)}:d=${sec(fadeOut)},adelay=${delay}S:all=1[a${i}]`);
  });
  wires.push(layers.map((_, i) => `[a${i}]`).join("") +
    `amix=inputs=${layers.length}:normalize=0:duration=longest,alimiter=limit=0.82:level=0:latency=1[mix]`);
  writeFileSync(join(dir, name + ".json"), JSON.stringify({rate, frames: total, shots: report, sound:
    layers.map(([m, start, from, frames, fadeIn, fadeOut, gain]) =>
      ({file: sets.winter[m][0], start, from, frames, fadeIn, fadeOut, gain}))}, null, 2) + "\n", {flag: "wx"});
  execute(dir, [...files, "-filter_complex", wires.join(";"), "-map", "[vid]", "-map", "[mix]",
    "-metadata", "title=" + (portrait ? "Where is the grass?" : "Two breaths"),
    "-metadata", "comment=National Park Service, Yellowstone. Separate field recordings, not synchronous audio. No claim to original U.S. Government works."], name);
}

async function main() {
  const [id, path, target] = process.argv.slice(2);
  if (!["survey","snow","breaths"].includes(id) || !path || !target || process.argv.length !== 5) {
    throw new Error("Usage: node field-edit.mjs survey|snow|breaths CHECKED_MEDIA_FOLDER NEW_FOLDER");
  }
  const sources = await checkedMedia(id === "survey" ? "survey" : "winter", path);
  const dir = resolve(target);
  mkdirSync(dir);
  if (id === "survey") interview(dir, sources);
  else nature(dir, id === "snow" ? "Snow" : "Breaths", sources);
  process.stdout.write("Review the cut in " + dir + "\n");
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  try {
    await main();
  } catch (error) {
    process.stderr.write("Edit failed. " + error.message + "\n");
    process.exitCode = 1;
  }
}
