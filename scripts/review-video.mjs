import {spawnSync} from "node:child_process";
import {existsSync, mkdirSync, realpathSync, statSync, writeFileSync} from "node:fs";
import {basename, extname, join, resolve} from "node:path";
import {pathToFileURL} from "node:url";

const usage = "node review-video.mjs INPUT NEW_FOLDER [START_SECONDS END_SECONDS [COUNT]]";
const formats = "mov,matroska,webm,avi,mpegts,mxf,ogg,mp4,m4a,3gp,3g2,mj2";
const local = ["-v", "error", "-protocol_whitelist", "file", "-format_whitelist", formats];

function run(command, args, binary = false) {
  const exe = process.platform === "win32" ? command + ".exe" : command;
  const result = spawnSync(exe, args, {
    windowsHide: true, timeout: 45000, encoding: binary ? "buffer" : "utf8", maxBuffer: 4 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw new Error(`${command}: ${result.error.message}. Check the full FFmpeg installation.`);
  if (result.status !== 0) throw new Error(`${command}: ${result.stderr.toString().trim() || result.signal || result.status}`);
  return result.stdout;
}

export function reviewRange(video, format, startArg, endArg) {
  // Input -ss counts from the file start. A stream duration counts from its own first frame.
  const seconds = value => Number(value.toFixed(6));
  const offset = Number(video.start_time) - Number(format?.start_time ?? 0);
  const videoStart = Number.isFinite(offset) ? seconds(Math.max(0, offset)) : 0;
  const span = Number(video.duration);
  const videoEnd = span > 0 ? seconds(videoStart + span) : Number(format?.duration);
  if (!Number.isFinite(videoEnd) || videoEnd <= videoStart) {
    throw new Error("No usable picture interval. Check the video and container timestamps.");
  }
  const start = startArg === undefined ? videoStart : Number(startArg);
  const end = endArg === undefined ? videoEnd : Number(endArg);
  if (![start, end].every(Number.isFinite) || start < videoStart || start >= videoEnd || start >= end || end > videoEnd + 0.000001) {
    throw new Error(`Choose a finite interval inside the video track (${videoStart} to ${videoEnd} seconds from file start).`);
  }
  return {duration: seconds(videoEnd - videoStart), videoStart, videoEnd, start, end};
}

function sample(input, video, seconds, videoStart) {
  const [num, den] = String(video.avg_frame_rate).split("/").map(Number);
  const period = num > 0 && den > 0 ? den / num : 1 / 24;
  const seekTimes = [seconds, seconds - period, seconds - Math.max(1, period * 2)];
  const scale = "scale=w='max(2,round(320*min(1,dar))*2)':h='max(2,round(320*min(1,1/dar))*2)':out_range=full";
  const output = ["-map", `0:${video.index}`, "-frames:v", "1", "-vf", scale + ",setsar=1,format=yuvj420p",
    "-q:v", "2", "-c:v", "mjpeg", "-f", "image2pipe", "pipe:1"];
  const seeks = new Set(seekTimes.map(t => Math.max(videoStart, t).toFixed(6)));
  for (const seek of seeks) {
    const jpeg = run("ffmpeg", [...local, "-nostdin", "-ss", seek, "-i", input, ...output], true);
    if (jpeg.length) return {jpeg, seekSeconds: Number(seek)};
  }
  // A delayed transport stream can lack a seekable keyframe. Decode against the original PTS.
  if (videoStart > 0) {
    for (const seek of seeks) {
      const pts = (Number(video.start_time) + Number(seek) - videoStart).toFixed(6);
      const jpeg = run("ffmpeg", [...local, "-nostdin", "-copyts", "-i", input, "-ss", pts, ...output], true);
      if (jpeg.length) return {jpeg, seekSeconds: Number(seek)};
    }
  }
  throw new Error(`No decoded picture near ${seconds}s. Check the video track or choose an earlier range.`);
}

function review(args) {
  if (![2, 4, 5].includes(args.length)) throw new Error(usage);
  const [file, destination, startArg, endArg, countArg = "12"] = args;
  if (!file || !destination || args.slice(2).some(v => !v.trim())) throw new Error(usage);
  const input = realpathSync(file);
  if (!statSync(input).isFile() || !/^\.(mp4|mov|m4v|webm|mkv|avi|mts|m2ts|ts|mxf|ogv)$/i.test(extname(input))) {
    throw new Error("Choose a local video file in a supported container.");
  }
  const output = resolve(destination);
  if (existsSync(output)) throw new Error("Choose a new folder. No previous review will be replaced.");
  const count = Number(countArg);
  if (!Number.isInteger(count) || count < 1 || count > 36) throw new Error("Use 1 to 36 samples.");
  const info = JSON.parse(run("ffprobe", [...local, "-show_entries",
    "format=start_time,duration:stream=index,codec_type,codec_name,width,height,sample_aspect_ratio,display_aspect_ratio,color_space,color_transfer,color_primaries,avg_frame_rate,start_time,duration,sample_rate,channels:stream_disposition=attached_pic",
    "-of", "json", input]));
  const video = info.streams?.find(s => s.codec_type === "video" && !s.disposition?.attached_pic);
  if (!video) throw new Error("The input has no video track.");
  const range = reviewRange(video, info.format, startArg, endArg);
  const {start, end, videoStart} = range;
  mkdirSync(output);
  const samples = [];
  for (let i = 0; i < count; i++) {
    const target = start + (i + 0.5) * (end - start) / count;
    const seconds = Number(target.toFixed(6));
    const filename = `frame-${String(i + 1).padStart(2, "0")}.jpg`;
    const {jpeg, seekSeconds} = sample(input, video, seconds, videoStart);
    writeFileSync(join(output, filename), jpeg, {flag: "wx"});
    samples.push({file: filename, requestedSeconds: seconds, seekSeconds});
  }
  const columns = Math.min(4, count);
  const rows = Math.ceil(count / columns);
  const tile = `scale=360:360:force_original_aspect_ratio=decrease:force_divisible_by=2,tile=${columns}x${rows}:padding=4:color=0x232323`;
  run("ffmpeg", ["-v", "error", "-nostdin", "-n", "-start_number", "1", "-i",
    join(output.replaceAll("%", "%%"), "frame-%02d.jpg"), "-vf", tile, "-frames:v", "1",
    "-q:v", "2", "-update", "1", join(output, "sheet.jpg")]);
  if (!statSync(join(output, "sheet.jpg")).size) throw new Error("The contact sheet is empty.");
  const warnings = [];
  if (samples.some(s => s.requestedSeconds !== s.seekSeconds)) warnings.push("Near the end, one or more samples needed an earlier seek. Check seekSeconds.");
  if (["smpte2084", "arib-std-b67"].includes(video.color_transfer)) warnings.push("HDR source. Use a color-managed viewer for color decisions.");
  for (const warning of warnings) process.stderr.write(warning + "\n");
  const report = {input: basename(input), warnings, streams: info.streams, ...range, samples};
  writeFileSync(join(output, "review.json"), JSON.stringify(report, null, 2) + "\n", {flag: "wx"});
  process.stdout.write(`Wrote ${count} samples, sheet.jpg and review.json in ${output}\n`);
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  try {
    review(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`Review failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
