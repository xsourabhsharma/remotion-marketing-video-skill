import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createReadStream, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync} from "node:fs";
import {constants, setPriority} from "node:os";
import {join, resolve} from "node:path";
import {pathToFileURL} from "node:url";

const solar = "30000/1001";
const sources = [
  ["rise", 35693969, "1bf1f6158531e23aafa2ac2efc107fa9016bb9e43ee8da5304920bd07f7951f2", solar, 866],
  ["plume", 33954620, "54741b79c12aea6eaaceeba273723a4fe85ccbe1981bd720b420ff9ac6280922", solar, 780],
  ["coil", 26188007, "461eb513fb569eb742da965308a05efe2a1881064676377d275e93d4d9898ee1", solar, 600],
  ["arc", 48689218, "94ac8c80a495828956be32432e1c1d75c3ce2965ef7afb6d773561c2aa30e399", solar, 1126],
  ["earth", 33126802, "a9d75037ff87d600639b064c16dbfa2f6862b18e2d6e8c117c0b23827fa79b4b", "60/1", 6001],
  ["dawn", 41253965, "3697433659d6f571b3367a2f3945ce23dc441fb1004becd9bd90a9e438d507c6", "30/1", 1640],
];

const shots = [
  ["rise", 7.1, 0, 96], ["plume", 0.5, 96, 192], ["coil", 2.8, 192, 288],
  ["rise", 10, 288, 384], ["arc", 2.5, 384, 480],
  ["earth", 48, 828, 1008], ["dawn", 47, 1008, 1152], ["earth", 54, 1152, 1344],
];

function run(program, args, cwd) {
  const executable = program + (process.platform === "win32" ? ".exe" : "");
  const result = spawnSync(executable, ["-v", "error", ...args], {
    cwd, encoding: "utf8", timeout: 180000, windowsHide: true, maxBuffer: 2000000,
  });
  if (result.error) throw result.error;
  if (result.status !== 0 || result.stderr.trim()) {
    throw new Error(program + " failed. " + result.stderr.slice(-1000));
  }
  return result.stdout;
}

async function prepare() {
  const [input, output] = process.argv.slice(2);
  if (process.argv.length !== 4 || !input || !output) throw new Error("Usage: node light-media.mjs SOURCE_DIR NEW_OUTPUT_DIR");
  const source = realpathSync(input);
  const target = resolve(output);
  if (existsSync(target)) throw new Error("Choose a new output directory.");
  setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL);
  for (const [name, size, digest, rate, frames] of sources) {
    const file = join(source, name + ".mp4");
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.size !== size) throw new Error("Check the original file and size for " + name);
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    if (hash.digest("hex") !== digest) throw new Error("Source digest mismatch for " + name);
    const probe = run("ffprobe", ["-threads", "1", "-protocol_whitelist", "file", "-select_streams", "v:0",
      "-show_entries", "stream=codec_name,width,height,avg_frame_rate,nb_frames", "-of", "json", file], source);
    const [video] = JSON.parse(probe).streams;
    const [width, height] = name === "dawn" ? [1280, 720] : [1920, 1080];
    if (video?.codec_name !== "h264" || video.width !== width || video.height !== height ||
      video.avg_frame_rate !== rate || Number(video.nb_frames) !== frames) throw new Error("Unexpected video format for " + name);
  }
  mkdirSync(target);
  let total = 0;
  for (const [name, start, from, end] of shots) {
    run("ffmpeg", ["-nostdin", "-n", "-xerror", "-filter_threads", "1", "-threads", "1", "-protocol_whitelist", "file",
      "-ss", String(start), "-i", join(source, name + ".mp4"), "-map", "0:v:0", "-an", "-vf", "fps=30:start_time=0",
      "-frames:v", String(end - from), "-threads:v", "1", "-q:v", "2", "-start_number", String(from), "%04d.jpg"], target);
    for (let frame = from; frame < end; frame++) {
      const path = join(target, String(frame).padStart(4, "0") + ".jpg");
      if (!lstatSync(path).size) throw new Error("Empty image at frame " + frame);
    }
    total += end - from;
    process.stdout.write(name + " frames " + from + " through " + (end - 1) + "\n");
  }
  if (readdirSync(target).length !== total) throw new Error("Unexpected frame set.");
  process.stdout.write("Prepared " + total + " frames at 30 fps.\n");
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  prepare().catch(error => {
    process.stderr.write("Sunlight media preparation failed. " + error.message + "\n");
    process.exitCode = 1;
  });
}
