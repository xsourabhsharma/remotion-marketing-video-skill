import {spawnSync} from "node:child_process";
import {constants, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync} from "node:fs";
import {join, resolve, sep} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const usage = "Usage: node word-turn.mjs FRONT SIDE NEW_FOLDER [--format=wide|vertical|square|feed] [--draft] [--prepare]";
const help = [
  usage,
  'Example: node word-turn.mjs OPEN LATE "my film" --format=vertical --draft',
  "Use two different words of 1-10 ASCII letters or digits and a new folder name in the current directory.",
  "Run in a trusted React project with matching local remotion, @remotion/cli and @remotion/media, FFmpeg and FFprobe.",
  "The default is a 16-second wide film. Drafts use half resolution (40% for feed).",
  "--prepare writes editable sources, props.json and public/turn.wav only.",
].join("\n");
const formats = {
  wide: ["WordTurnWide", 1920, 1080],
  vertical: ["WordTurnVertical", 1080, 1920],
  square: ["WordTurnSquare", 1080, 1080],
  feed: ["WordTurnFeed", 1080, 1350],
};
const templates = ["TurnFilm.tsx", "TurnArt.ts", "turn-score.mjs"];
const examples = fileURLToPath(new URL("../examples/", import.meta.url));
const audit = fileURLToPath(new URL("./audit-export.mjs", import.meta.url));
const extension = process.platform === "win32" ? ".exe" : "";

export function planTurn(args) {
  const [first, second, folder, ...flags] = args;
  if (!first || !second || !folder) throw new Error(usage);
  if (![first, second].every(word => /^[A-Za-z0-9]{1,10}$/.test(word))) {
    throw new Error("Use 1-10 ASCII letters or digits per word.");
  }
  const front = first.toUpperCase();
  const side = second.toUpperCase();
  if (front === side) throw new Error("Choose two different words.");
  if (!/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/.test(folder) || /[ .]$/.test(folder) ||
      /^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(?: *\.|$)/i.test(folder)) {
    throw new Error("Use a new direct child folder name beginning with a letter or digit. Spaces inside are allowed.");
  }
  const options = new Set();
  let format = "wide";
  for (const flag of flags) {
    const key = flag.split("=")[0];
    if (options.has(key)) throw new Error("Duplicate option " + key);
    if (key === "--format" && Object.hasOwn(formats, flag.slice(9))) format = flag.slice(9);
    else if (flag !== "--draft" && flag !== "--prepare") throw new Error(usage);
    options.add(key);
  }
  const [id, width, height] = formats[format];
  const scale = options.has("--draft") ? (format === "feed" ? 0.4 : 0.5) : 1;
  return {front, side, folder, id, scale, size: width * scale + "x" + height * scale, prepare: options.has("--prepare")};
}

function localCli(root) {
  const modules = join(root, "node_modules");
  const packages = ["remotion", "@remotion/cli", "@remotion/media", "react", "react-dom"];
  const manifests = packages.map(name => {
    const file = join(modules, name, "package.json");
    if (!existsSync(file)) throw new Error("Missing local " + name + ". Run from a trusted Remotion React project root.");
    return JSON.parse(readFileSync(file, "utf8"));
  });
  const [core, cli, media] = manifests;
  if (!core.version || core.version !== cli.version || core.version !== media.version) {
    throw new Error("Match the installed versions of remotion, @remotion/cli and @remotion/media.");
  }
  const bin = cli.bin?.remotion;
  const dir = join(modules, "@remotion/cli");
  if (typeof bin !== "string" || !resolve(dir, bin).startsWith(dir + sep) ||
      !lstatSync(resolve(dir, bin), {throwIfNoEntry: false})?.isFile()) throw new Error("Missing local Remotion CLI entry point.");
  return resolve(dir, bin);
}

export function renderArgs({folder, id, scale}) {
  const config = folder + "/render.config.js";
  return ["render", folder + "/src/TurnFilm.tsx", id, folder + "/picture.mp4", "--props=" + folder + "/props.json",
    "--public-dir=" + folder + "/public", "--config=" + config, "--env-file=" + config, "--overwrite=false",
    "--concurrency=1", "--is-production=false", "--muted", "--codec=h264", "--x264-preset=veryfast",
    "--crf=15", "--image-format=jpeg", "--jpeg-quality=96", "--scale=" + scale];
}

function run(cwd, program, args, label, timeout = 120000) {
  const result = spawnSync(program, args, {cwd, windowsHide: true, timeout,
    stdio: args[0] === "-version" ? "ignore" : ["ignore", "inherit", "inherit"]});
  if (result.error || result.status !== 0) {
    throw new Error(label + " failed (" + (result.error?.message ?? result.signal ?? "exit " + result.status) + ").");
  }
}

function main(args) {
  if (args.length === 1 && args[0] === "--help") return process.stdout.write(help + "\n");
  const plan = planTurn(args);
  const {front, side, folder, prepare, size} = plan;
  const root = realpathSync(process.cwd());
  const dir = join(root, folder);
  if (lstatSync(dir, {throwIfNoEntry: false})) throw new Error("Choose a new folder. The destination already exists.");
  const cli = prepare ? null : localCli(root);
  if (!prepare) {
    for (const tool of ["ffmpeg", "ffprobe"]) run(root, tool + extension, ["-version"], "Check " + tool + " on PATH", 10000);
  }
  for (const file of templates) {
    if (!lstatSync(join(examples, file), {throwIfNoEntry: false})?.isFile()) throw new Error("Missing example " + file);
  }
  mkdirSync(dir);
  mkdirSync(join(dir, "src"));
  mkdirSync(join(dir, "public"));
  for (const file of templates) copyFileSync(join(examples, file), join(dir, "src", file), constants.COPYFILE_EXCL);
  writeFileSync(join(dir, "props.json"), JSON.stringify({front, side}, null, 2) + "\n", {flag: "wx"});
  run(dir, process.execPath, ["src/turn-score.mjs", "public/turn.wav"], "Score");
  process.stdout.write("Prepared " + folder + " for " + plan.id + " (" + size + ").\n");
  if (prepare) return;

  // An explicit empty config keeps project overrides and private environment files out of this render.
  writeFileSync(join(dir, "render.config.js"), "// Use the command-line settings for this film.\n", {flag: "wx"});
  run(root, process.execPath, [cli, ...renderArgs(plan)], "Picture render", 7200000);
  run(dir, "ffmpeg" + extension, ["-nostdin", "-hide_banner", "-v", "error", "-n", "-i", "picture.mp4",
    "-i", "public/turn.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac",
    "-b:a", "256k", "-af", "volume=-1.5dB", "-t", "16", "-movflags", "+faststart", "film.mp4"], "Audio mux");
  run(dir, process.execPath, [audit, "film.mp4", "audit.json", "--audio=required", "--frames=480",
    "--rate=30", "--size=" + size, "--peak=-1"], "Export audit", 600000);
  process.stdout.write("Review " + join(folder, "film.mp4") + " and " + join(folder, "audit.json") + "\n");
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write("Word turn failed. " + error.message + "\n");
    process.exitCode = 1;
  }
}
