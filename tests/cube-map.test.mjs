import test from "node:test";
import assert from "node:assert/strict";
import {layout, triangular} from "../examples/CubeMap.ts";

test("each cube fills just its own L and leaves earlier blocks in place", () => {
  let inner = 0;
  let previous = [];
  for (let k = 1; k <= 15; k++) {
    const side = inner + k;
    const blocks = layout(k);
    assert.equal(triangular(k), side);
    assert.equal(blocks.length, side * side);
    assert.deepEqual(blocks.slice(0, previous.length), previous);
    const source = new Set();
    const target = new Set();
    for (const b of blocks.slice(previous.length)) {
      assert.equal(b.k, k);
      for (const v of [b.x, b.y, b.z]) assert.ok(Number.isInteger(v) && v >= 0 && v < k);
      for (const v of [b.col, b.row]) assert.ok(Number.isInteger(v) && v >= 0 && v < side);
      assert.ok(b.col >= inner || b.row >= inner);
      source.add((b.z * k + b.y) * k + b.x);
      target.add(b.row * side + b.col);
    }
    assert.equal(source.size, k ** 3);
    assert.equal(target.size, side * side - inner * inner);
    inner = side;
    previous = blocks;
  }
});

test("rows, slabs and successive rings stay connected in ID order", () => {
  const blocks = layout(15);
  for (const [i, b] of blocks.entries()) {
    assert.equal(b.id, i + 1);
    if (i === 0) continue;
    const a = blocks[i - 1];
    assert.equal(Math.abs(a.col - b.col) + Math.abs(a.row - b.row), 1);
    if (a.k !== b.k) continue;
    assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z), 1);
    const local = i - (triangular(b.k) - b.k) ** 2;
    assert.equal(b.z, Math.floor(local / (b.k ** 2)));
    if (local % b.k) assert.equal(a.y, b.y);
  }
});

test("five cubes make a 15 by 15 square with 125 blocks around the inner 100", () => {
  const blocks = layout(5);
  assert.equal(triangular(5), 15);
  assert.equal(blocks.length, 225);
  assert.equal(blocks.filter(b => b.k === 5).length, 125);
  assert.deepEqual(blocks[100], {id: 101, k: 5, x: 0, y: 0, z: 0, col: 10, row: 0});
  assert.deepEqual(blocks[224], {id: 225, k: 5, x: 4, y: 4, z: 4, col: 0, row: 14});
});

test("both entry points reject invalid orders before allocation", () => {
  for (const n of [-1, 0, 1.5, 16, NaN, Infinity, "5", null, undefined]) {
    for (const fn of [layout, triangular]) assert.throws(() => fn(n), RangeError);
  }
});
