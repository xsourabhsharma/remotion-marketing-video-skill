import {createHash} from "node:crypto";
import {createReadStream, createWriteStream, existsSync, realpathSync} from "node:fs";
import {lstat, mkdir, link, unlink} from "node:fs/promises";
import {join, resolve} from "node:path";
import {Transform, Writable} from "node:stream";
import {pipeline} from "node:stream/promises";
import {pathToFileURL} from "node:url";

const video = (id, name, size, digest) => [name, size, digest, "https://www.nps.gov/nps-audiovideo/legacy/yell/" + id + "/"];
const sound = (name, size, digest) => [name, size, digest, "https://www.nps.gov/nps-audiovideo/legacy/mp3/imr/avElement/"];

export const sets = {
  winter: [
    video("133BECA7-155D-451F-67202E8948C60B4E", "yell-Bison00132MTS_1280x720.mp4", 10176454, "327e256e2950ae0bdb896dda2f6a80af36eb20662feb91646e94a5ed62c459ab"),
    video("15B086E7-155D-451F-67B4E1A5887873A4", "yell-Bison00252MTS_1280x720.mp4", 11381613, "8d5bcad9609caffb55b52cac6dfe57d7ebf2d67fcecaa573b3dc5eee397ca51f"),
    video("14E3D80F-155D-451F-676BF3AD738C2247", "yell-Bison00267MTS1_1280x720.mp4", 4390130, "5ab00a0c112014340bec5794dd50956120ba47c0063b3877ecd2c7b9314ab2aa"),
    video("7FA88D51-155D-451F-679C3AC98129553F", "yell-LGBasin00568MTS_1280x720.mp4", 7380891, "b848dc02f877f22193ecd5140bfccbcaa0093034b103990252ba7fd08c786559"),
    video("797E8220-155D-451F-678680BB083DE339", "yell-UGBasin341A4346MOV1_1280x720.mp4", 5625633, "14bd218937287994ad9b68a9200baf800d8f2c394676854061e42ab4b87e7a57"),
    video("8007D5B2-155D-451F-671C117CB0831EE1", "yell-Winter00218MTS_1280x720.mp4", 7001952, "c8089dbd25a9d225f3560f1554ec52d39f9b4ed0d46240403569f569798708ae"),
    video("802A6D1F-155D-451F-67BC1F1745654A32", "yell-Winter341A4342MOV_1280x720.mp4", 7406756, "007d0b2a81abd2585119a8228fa93a7c464c473a9f2c378ce957f305c8f77fc2"),
    sound("yell-NorrisPorcelainBasinFumerole.mp3", 921359, "23b3c8206423abe6c5a5007e85acca3a9cf3c1b619bd733e64f2fc039e5db7b5"),
    sound("yell-YELLBisonEating150313.mp3", 1425602, "6c1dd0383a33faf669f40198e46c885178a4558b761eea0c60d6b19d232577cd"),
  ],
  survey: [
    ["YVO_Deformation_2020_Oct_15.mp4", 232920571, "d7a3c2962e26796cbba8aa73442340638514b2c2d8fe01bd842016e38bf08fc6",
      "https://usgs-ocapsv2-public-input-media.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/atoms/video/"],
  ],
};

export function verifyBytes(name, size, digest) {
  let count = 0;
  const hash = createHash("sha256");
  return new Transform({
    transform(chunk, encoding, done) {
      count += chunk.length;
      if (count > size) return done(new Error("Exceeded the known size of " + name));
      hash.update(chunk);
      done(null, chunk);
    },
    flush(done) {
      if (count !== size || hash.digest("hex") !== digest) {
        done(new Error("Source changed or incomplete. Check the original release before using " + name));
      } else done();
    },
  });
}

export async function checkedMedia(choice, folder) {
  if (!Object.hasOwn(sets, choice)) throw new Error("Unknown source set.");
  const files = [];
  for (const [name, size, digest] of sets[choice]) {
    const path = join(resolve(folder), name);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.size !== size) throw new Error("Stage the original " + name + " with field-media.mjs");
    await pipeline(createReadStream(path), verifyBytes(name, size, digest), new Writable({
      write(chunk, encoding, done) { done(); },
    }));
    files.push(path);
  }
  return files;
}

async function stage() {
  const [choice, source, target] = process.argv.slice(2);
  if (process.argv.length !== 5 || !Object.hasOwn(sets, choice) || !source || !target) {
    throw new Error("Usage: node field-media.mjs winter|survey --download|LOCAL_SOURCE_FOLDER NEW_FOLDER");
  }
  const folder = resolve(target);
  await mkdir(folder);
  for (const [name, size, digest, base] of sets[choice]) {
    let input;
    if (source === "--download") {
      const response = await fetch(base + name, {redirect: "error", signal: AbortSignal.timeout(300000)});
      if (response.status !== 200 || !response.body) throw new Error(`HTTP ${response.status} for ${name}`);
      input = response.body;
    } else {
      const path = join(resolve(source), name);
      const stat = await lstat(path);
      if (!stat.isFile() || stat.size !== size) throw new Error("Unexpected source file " + name);
      input = createReadStream(path);
    }
    const temporary = join(folder, name + ".part");
    await pipeline(input, verifyBytes(name, size, digest), createWriteStream(temporary, {flags: "wx"}));
    await link(temporary, join(folder, name));
    await unlink(temporary);
    process.stdout.write("Checked " + name + "\n");
  }
}

const entry = process.argv[1];
if (import.meta.main ?? (entry && existsSync(entry) && import.meta.url === pathToFileURL(realpathSync(entry)).href)) {
  stage().catch(error => {
    process.stderr.write("Media preparation failed. Leave incomplete files out of the edit. " + error.message + "\n");
    process.exitCode = 1;
  });
}
