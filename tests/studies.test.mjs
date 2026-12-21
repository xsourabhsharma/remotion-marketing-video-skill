import test from "node:test";
import assert from "node:assert/strict";
import {Readable, Writable} from "node:stream";
import {pipeline} from "node:stream/promises";
import {createHash} from "node:crypto";
import {survey, winterCuts} from "../examples/field-edit.mjs";
import {sets, verifyBytes} from "../examples/field-media.mjs";
import {geometry} from "../examples/turn-geometry.mjs";
import {instruments} from "../examples/instruments.mjs";

test("the 9-frame J-cut places the new voice before the new picture", () => {
  const {captions, report, review, edl, graph} = survey();
  const [first, second] = report.rows;
  assert.equal(report.frames, 800);
  assert.equal(first.from + first.length, second.from);
  assert.equal(second.from, 251);
  assert.equal(review.cuts[1].fromFrame, 242);
  assert.equal(second.from - review.cuts[1].fromFrame, 9);
  assert.equal(review.cuts[1].durationInFrames + review.cuts[0].durationInFrames, 800);
  assert.equal(captions.length, 12);
  assert.match(captions.at(-1).text, /70 centimeters/);
  assert.deepEqual(review.warnings, []);
  assert.equal(review.map[3].cut, 2);
  assert.ok(review.map[3].startFrame >= 242 && review.map[3].startFrame < 251);
  assert.ok(review.map.at(-1).endFrameExclusive <= 800);
  assert.match(edl, /00:00:08:11 00:00:26:20/);
  assert.match(graph[1], /start_frame=9:end_frame=558/);
});

test("each format uses an in-bounds crop, a complete source and its own shot list", () => {
  const seen = new Set();
  for (const [name, shots] of Object.entries(winterCuts)) {
    let frames = 0;
    for (const [id, start, count, left, top] of shots) {
      assert.match(sets.winter[id][0], /_1280x720\.mp4$/);
      assert.ok(start >= 0 && count > 0);
      const portrait = name === "Snow";
      assert.ok(left >= 0 && left + (portrait ? 406 : 1280) <= 1280);
      assert.ok(top >= 0 && top + (portrait ? 720 : 536) <= 720);
      frames += count;
      seen.add(id);
    }
    assert.equal(frames, name === "Snow" ? 394 : 893);
  }
  assert.equal(seen.size, 7);
});

test("a changed, short or oversized recording cannot pass staging", async () => {
  const content = Buffer.from("known media");
  const digest = createHash("sha256").update(content).digest("hex");
  const read = chunk => pipeline(Readable.from([chunk.subarray(0, 4), chunk.subarray(4)]),
    verifyBytes("field", content.length, digest), new Writable({write(bytes, encoding, cb) { cb(); }}));
  await read(content);
  await assert.rejects(read(Buffer.from("known Media")), /changed or incomplete/);
  await assert.rejects(read(content.subarray(0, 7)), /changed or incomplete/);
  await assert.rejects(read(Buffer.from("known media with a trailer")), /Exceeded/);
  for (const entries of Object.values(sets)) {
    assert.equal(new Set(entries.map(row => row[0])).size, entries.length);
    for (const [name, size, hash, base] of entries) {
      assert.match(name, /^[A-Za-z0-9_-]+\.(mp3|mp4)$/);
      assert.match(hash, /^[a-f0-9]{64}$/);
      assert.ok(size > 0 && size < 250000000);
      assert.equal(new URL(base).protocol, "https:");
    }
  }
});

test("the same 525 solids survive both readings and all 121 camera positions", () => {
  const model = geometry();
  assert.deepEqual(geometry(), model);
  assert.equal(model.layers, 44);
  assert.equal(model.parts.length, 525);
  const ids = new Map();
  for (const part of model.parts) {
    assert.equal(part.length, 13);
    assert.ok(part.every(Number.isFinite));
    for (let i = 0; i < 10; i += 2) assert.ok(part[i] < part[i + 1]);
    const [a, b, layer] = part.slice(10);
    assert.ok(layer >= 0 && layer < model.layers);
    const id = a + "/" + b;
    if (!ids.has(id)) ids.set(id, new Set());
    ids.get(id).add(layer);
  }
  assert.deepEqual([...ids.keys()].sort(), ["0/0", "1/1", "2/2", "2/3", "3/4"]);
  for (const layers of ids.values()) assert.equal(layers.size, model.layers);
  assert.equal(model.cameras.length, 121);
  assert.equal(model.cameras[0][0], 0);
  assert.equal(model.cameras[60][0], Math.PI / 4);
  assert.equal(model.cameras[120][0], Math.PI / 2);
  for (let i = 1; i < 121; i++) {
    const [angle, height, distance] = model.cameras[i];
    assert.ok(angle > model.cameras[i - 1][0]);
    assert.ok(height >= 0 && height < 0.3 && distance >= 4.15);
  }
});

test("a score rejects a cue beyond the last sample", () => {
  assert.throws(() => instruments(0), /frames/);
  const {play, room} = instruments(2);
  assert.equal(room[0].length, 3200);
  assert.throws(() => play(room, 2, 1, 0.1, 0, () => 0), /outside/);
  assert.throws(() => play(room, -1, 1, 0.1, 0, () => 0), /outside/);
  play(room, 1, 1, 0.1, 0, () => 1);
  assert.equal(room[0][1599], 0);
  assert.ok(room[0][1910] > 0);
  assert.deepEqual(room[0], room[1]);
});
