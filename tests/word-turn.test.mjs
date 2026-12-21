import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import test from "node:test";
import {fileURLToPath} from "node:url";
import {planTurn, renderArgs} from "../scripts/word-turn.mjs";

const input = ["open", "Late", "my film"];

test("words normalize once, including digits and both length limits", () => {
  assert.deepEqual(planTurn(input), {front: "OPEN", side: "LATE", folder: "my film",
    id: "WordTurnWide", size: "1920x1080", scale: 1, prepare: false});
  assert.equal(planTurn(["7", "a012345678", "take-1", "--prepare"]).side, "A012345678");
  for (const word of ["", "oPeN", "A B", "A-B", "ß", "ABCDEFGHIJK", "1\n", "é", "Ａ"]) {
    assert.throws(() => planTurn([input[0], word, input[2]]));
  }
});

test("unsafe paths, reserved names and ambiguous flags fail before staging", () => {
  for (const name of ["", ".", "..", "../film", "film/sub", "film\\sub", "/tmp", "C:\\clip",
    "C:film", "NUL", "com1.mp4", "LPT9 .txt", "-file", "trailing ", "trailing.", "x&y", "x\n"]) {
    assert.throws(() => planTurn(["A", "B", name]), name);
  }
  for (const flags of [["--format=portrait"], ["--format=constructor"], ["--format=feed", "--format=wide"],
    ["--draft", "--draft"], ["--prepare=false"], ["--overwrite"], ["extra"]]) {
    assert.throws(() => planTurn([...input, ...flags]));
  }
});

test("composition, scale, export checks and project isolation agree in all formats", () => {
  for (const [format, id, full, draft] of [
    ["wide", "WordTurnWide", "1920x1080", "960x540"],
    ["vertical", "WordTurnVertical", "1080x1920", "540x960"],
    ["square", "WordTurnSquare", "1080x1080", "540x540"],
    ["feed", "WordTurnFeed", "1080x1350", "432x540"],
  ]) {
    for (const preview of [true, false]) {
      const plan = planTurn([...input, "--format=" + format, ...(preview ? ["--draft"] : [])]);
      const args = renderArgs(plan);
      assert.equal(plan.size, preview ? draft : full);
      assert.deepEqual(args.slice(0, 4), ["render", "my film/src/TurnFilm.tsx", id, "my film/picture.mp4"]);
      const scale = preview ? (format === "feed" ? 0.4 : 0.5) : 1;
      for (const flag of ["--scale=" + scale, "--props=my film/props.json", "--public-dir=my film/public",
        "--overwrite=false", "--config=my film/render.config.js", "--env-file=my film/render.config.js",
        "--concurrency=1", "--is-production=false", "--muted", "--codec=h264"]) {
        assert.ok(args.includes(flag), flag);
      }
    }
  }
});

test("help is available without a render, existing destinations are never reused", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, ["scripts/word-turn.mjs", ...args],
    {cwd, encoding: "utf8", timeout: 10000, windowsHide: true});
  const help = run("--help");
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--prepare/);
  const collision = run("one", "two", "tests", "--prepare");
  assert.equal(collision.status, 1);
  assert.match(collision.stderr, /already exists/);
});
