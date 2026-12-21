import {spawn, spawnSync} from "node:child_process";
import {createInterface} from "node:readline";
import {existsSync, realpathSync, statSync, writeFileSync} from "node:fs";
import {basename, resolve} from "node:path";
import {pathToFileURL} from "node:url";

const usage = "node audit-export.mjs VIDEO NEW_REPORT.json [--size=1920x1080] [--rate=30000/1001] [--frames=800] [--audio=required|none] [--track=0] [--subs=required|none] [--peak=-1.5]";
const allowed = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm,avi,mpegts,mxf,ogg,mp4,m4a,3gp,3g2,mj2"];
const extension = process.platform === "win32" ? ".exe" : "";
const assert = (v, reason) => { if (!v) throw new Error(reason); };

function fraction(text) {
  if (!/^[1-9]\d{0,8}(?:\/[1-9]\d{0,8})?$/.test(text)) return null;
  const [a,b = 1] = text.split("/").map(Number);
  return a / b;
}

export function parseRequest(flags) {
  const expect = {};
  for (const item of flags) {
    const match = /^--(size|rate|frames|audio|subs|peak|track)=(.+)$/.exec(item);
    assert(match, usage);
    const [,name,value] = match;
    assert(!Object.hasOwn(expect,name), "Duplicate request for " + name);
    if (name === "size") assert(/^[1-9]\d{0,4}x[1-9]\d{0,4}$/.test(value), "Use a coded size such as 1920x1080.");
    if (name === "rate") assert(fraction(value), "Use an exact integer or rational rate such as 30000/1001.");
    if (name === "frames") assert(/^[1-9]\d{0,8}$/.test(value), "Supply a positive whole frame count.");
    if (name === "audio" || name === "subs") assert(["required","none"].includes(value), "Choose required or none.");
    if (name === "track") assert(/^(0|[1-9]\d{0,2})$/.test(value), "Track is a zero-based audio index.");
    if (name === "peak") assert(/^-?\d{1,2}(\.\d{1,3})?$/.test(value) && Number(value) <= 0, "Use a peak ceiling at or below 0 dBTP.");
    expect[name] = ["peak","track","frames"].includes(name) ? Number(value) : value;
  }
  assert(expect.audio !== "none" || (expect.track === undefined && expect.peak === undefined),
    "Remove audio measurement flags when requesting no audio.");
  return expect;
}

function probe(file) {
  const fields = "format=duration,size:stream=index,codec_type,codec_name,width,height,pix_fmt,color_space,color_transfer,color_primaries,avg_frame_rate,r_frame_rate,nb_frames,start_time,duration,sample_aspect_ratio,display_aspect_ratio,sample_rate,channels,channel_layout:stream_disposition=attached_pic,default:stream_tags=language:stream_side_data=rotation";
  const res = spawnSync("ffprobe"+extension, ["-v", "error", ...allowed, "-show_entries", fields, "-of", "json", file],
    {timeout: 60000, maxBuffer: 2000000, encoding: "utf8", windowsHide: true});
  if (res.error) throw res.error;
  assert(res.status === 0 && !res.stderr.trim(), "FFprobe could not read the local media. Check its container and integrity.");
  return JSON.parse(res.stdout);
}

function nearCeiling(peak, limit, step) {
  return Number.isFinite(peak) && Number.isFinite(limit) &&
    Math.abs(Math.round(peak * 1000) - Math.round(limit * 1000)) <= step * 500;
}

function finerPeak(file, audio) {
  const res = spawnSync("ffmpeg" + extension, ["-nostdin", "-hide_banner", "-nostats", "-loglevel", "info",
    "-xerror", "-filter_threads", "1", "-threads", "1", ...allowed, "-i", file, "-map", "0:" + audio.index,
    "-af", "loudnorm=print_format=json", "-f", "null", "-"],
    {timeout: 7200000, maxBuffer: 2000000, encoding: "utf8", windowsHide: true});
  if (res.error || res.status !== 0) return null;
  const match = /^\s*"input_tp"\s*:\s*"(-?\d+\.\d\d)"\s*,?\s*$/m.exec(res.stderr);
  return match ? Number(match[1]) : null;
}

function timingNotice(video, audio) {
  const micros = value => value == null || value === "" ? NaN : Math.round(Number(value) * 1e6);
  const start = micros(audio.start_time) - micros(video.start_time);
  const duration = micros(audio.duration) - micros(video.duration);
  const differences = [];
  for (const [name, delta] of [["start", start], ["duration", duration], ["end", start + duration]]) {
    if (Number.isFinite(delta) && Math.abs(delta) > 80000) {
      differences.push(name + " " + (delta > 0 ? "+" : "") + delta / 1000 + " ms");
    }
  }
  return differences.length ? "Audio minus picture exceeds 80 ms (" + differences.join(", ") + "). Check sync." : null;
}

export function inspect(spec, facts) {
  const {video, audio, tracks, subtitles, decoded, integrated, peak, peakStepDb = 0.1} = facts;
  const errors = [], notices = [];
  const size = video.width + "x" + video.height;
  if (spec.size && spec.size !== size) errors.push("Coded dimensions are " + size + ".");
  if (spec.rate && fraction(spec.rate) !== fraction(video.avg_frame_rate)) errors.push("Average rate is " + video.avg_frame_rate + ".");
  if (spec.frames && spec.frames !== decoded) errors.push("Decoded " + decoded + " frames.");
  if (spec.audio === "none" && tracks) errors.push("Unrequested audio track.");
  if (spec.audio === "required" && !tracks) errors.push("Missing audio track.");
  if (spec.subs === "none" && subtitles) errors.push("Unrequested subtitle track.");
  if (spec.subs === "required" && !subtitles) errors.push("Missing subtitle track.");
  if (spec.track !== undefined && !audio) errors.push("Missing selected audio track.");
  if (spec.peak !== undefined && (!audio || !Number.isFinite(peak) || peak > spec.peak)) errors.push("True peak missing or above the requested ceiling.");
  if (nearCeiling(peak, spec.peak, peakStepDb)) {
    notices.push("True peak rounded to " + peakStepDb + " dB is too close to the ceiling to certify. Leave more headroom or check a finer meter.");
  }
  if (audio && (integrated === null || integrated <= -69.9 || peak === null)) notices.push("Very quiet audio or no usable meter reading. Listen before delivery.");
  if (audio && peak !== null && peak >= 0) notices.push("Check true peak and distortion.");
  if (Number(video.nb_frames) > 0 && Number(video.nb_frames) !== decoded) notices.push("Declared and decoded frame counts differ.");
  if (fraction(video.r_frame_rate) !== fraction(video.avg_frame_rate)) notices.push("Rate fields differ. Inspect presentation timestamps.");
  if (video.side_data_list?.some(d=>d.rotation)) notices.push("Rotation metadata affects displayed dimensions.");
  if (["smpte2084","arib-std-b67"].includes(video.color_transfer)) notices.push("Use a suitable HDR display and color pipeline.");
  const timing = audio && timingNotice(video, audio);
  if (timing) notices.push(timing);
  if (tracks > 1) notices.push("Only the selected audio track was measured. Repeat for other tracks.");
  return {errors, notices};
}

function decode(file, video, audio) {
  const args = ["-nostdin", "-hide_banner", "-nostats", "-loglevel", "info", "-xerror", "-progress", "pipe:1",
    "-filter_threads", "1", "-threads", "1", ...allowed, "-i", file, "-map", "0:" + video.index,
    "-vf", "blackdetect=d=0.01,freezedetect=n=-60dB:d=1", "-fps_mode", "passthrough"];
  if (audio) args.push("-map", "0:" + audio.index, "-af", "silencedetect=noise=-50dB:d=0.6,ebur128=peak=true:framelog=verbose");
  args.push("-f", "null", "-");
  return new Promise((done, fail) => {
    const task = spawn("ffmpeg" + extension, args, {stdio:["ignore","pipe","pipe"], windowsHide:true, timeout:7200000});
    const events = [];
    let count = 0, decoded = 0, ended = false, integrated = null, peak = null;
    const progress = createInterface({input:task.stdout, crlfDelay:Infinity});
    const log = createInterface({input:task.stderr, crlfDelay:Infinity});
    progress.on("line", line => {
      if (line.startsWith("frame=")) decoded = Number(line.slice(6));
      if (line === "progress=end") ended = true;
    });
    log.on("line", raw => {
      const line = raw.trim();
      const reading = /^(I|Peak):\s*(-?\d+(?:\.\d+)?|-inf)\s+(?:LUFS|dBFS)/.exec(line);
      if (reading) {
        const value = reading[2] === "-inf" ? null : Number(reading[2]);
        if (reading[1] === "I") integrated = value;
        else peak = value;
      }
      if (!/^\[(?:Parsed_)?(?:blackdetect|freezedetect|silencedetect)/.test(line)) return;
      for (const event of line.matchAll(/(black|freeze|silence)_(start|end):\s*(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi)) {
        count++;
        if (events.length < 500) events.push({kind: event[1], edge: event[2], seconds: Number(event[3])});
      }
    });
    task.once("error", fail);
    task.once("close", (status,signal) => {
      progress.close();
      log.close();
      if (status !== 0 || !ended || !(decoded > 0)) {
        fail(new Error("Incomplete FFmpeg decode (" + (signal ?? status) + "). Check your source and the installed filters."));
        return;
      }
      done({decoded, integrated, peak, events, omittedEdges: count - events.length});
    });
  });
}

async function main() {
  const [input, output, ...options] = process.argv.slice(2);
  assert(input && output && /\.json$/i.test(output), usage);
  const request = parseRequest(options);
  const file = realpathSync(input);
  assert(statSync(file).isFile() && /\.(mov|mkv|mp4|webm|m4v|avi|mts|m2ts|ts|mxf|ogv)$/i.test(file), "Choose a supported local video file.");
  const destination = resolve(output);
  assert(!existsSync(destination), "Choose a new report path.");
  const {streams, format} = probe(file);
  const video = streams.find(s => s.codec_type === "video" && !s.disposition?.attached_pic);
  assert(video, "No picture track found.");
  const audioTracks = streams.filter(s => s.codec_type === "audio");
  const audio = audioTracks[request.track ?? 0] ?? null;
  const subtitles = streams.filter(s => s.codec_type === "subtitle").length;
  const {decoded, integrated, peak: summaryPeak, events, omittedEdges} = await decode(file, video, audio);
  const refined = audio && nearCeiling(summaryPeak, request.peak, 0.1) ? finerPeak(file, audio) : null;
  const peak = refined ?? summaryPeak;
  const peakStepDb = peak === null ? null : refined === null ? 0.1 : 0.01;
  const {errors, notices} = inspect(request, {video, audio, tracks:audioTracks.length, subtitles, decoded, integrated, peak, peakStepDb});
  const report = {file:basename(file), request, format, streams, decoded, videoIndex:video.index, audioIndex:audio?.index ?? null,
    integratedLUFS:integrated, truePeakDbTP:peak, peakStepDb, errors, notices, events, omittedEdges};
  writeFileSync(destination, JSON.stringify(report, null, 2) + "\n", {flag:"wx"});
  process.stdout.write(basename(file) + ": " + decoded + " frames, " + (audio ? integrated + " LUFS, " + peak + " dBTP" : "no selected audio") +
    ", " + errors.length + " mismatches, " + notices.length + " notices, " + (events.length + omittedEdges) + " detector edges.\n");
  if (errors.length) process.exitCode = 2;
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  main().catch(error => {
    process.stderr.write("Export check failed. " + error.message + "\n");
    process.exitCode = 1;
  });
}
