import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const commands = ["scripts/cut-list.mjs", "scripts/retime-captions.mjs", "examples/turn-geometry.mjs",
  "examples/field-media.mjs", "examples/field-edit.mjs"];

function run(args, input = "") {
  const result = spawnSync(process.execPath, args, {
    cwd: fileURLToPath(new URL("../", import.meta.url)), input, encoding: "utf8", windowsHide: true, timeout: 15000,
  });
  if (result.error) throw result.error;
  return result;
}

test("piped ESM imports do not execute a CLI or resolve stdin as a filename", () => {
  const code = commands.map(name => `import "./${name}";`).join("\n");
  const result = run(["--input-type=module", "-"], code);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
});

test("empty CLI invocations fail instead of returning success with no output", () => {
  for (const command of commands) {
    const result = run([command]);
    assert.equal(result.status, 1, command);
    assert.match(result.stderr, /Usage:/);
  }
});
