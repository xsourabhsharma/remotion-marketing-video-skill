import assert from "node:assert/strict";
import test from "node:test";
import {intersect} from "../examples/TurnArt.ts";

function bands(width) {
  return Array.from({length: width}, (_, i) => [i, i + .66, i + .1, i + .6]);
}

test("a quarter-turn preserves all the strokes, including unequal span counts", () => {
  for (let m = 1; m <= 20; m++) for (let n = 1; n <= 20; n++) {
    const front = bands(m);
    const side = bands(n);
    const blades = intersect([front], [side]);
    assert.equal(blades.length, Math.max(m, n));
    assert.deepEqual([...new Set(blades.map(p => p.first))], front);
    assert.deepEqual([...new Set(blades.map(p => p.second))], side);
  }
});

test("the sculpture has stable part IDs and never borrows a stroke from a neighbor", () => {
  const front = [bands(4), bands(9), bands(2)];
  const side = [bands(5), bands(1), bands(3)];
  const model = intersect(front, side);
  assert.deepEqual(model, intersect(front, side));
  assert.equal(model.length, 17);
  for (const [i, plate] of model.entries()) {
    assert.equal(plate.id, i);
    assert.ok(front[plate.row].includes(plate.first) && side[plate.row].includes(plate.second));
    assert.ok(plate.place > 0 && plate.place < 1);
  }
});

test("the sculpture rejects an unpaired layer", () => {
  assert.throws(() => intersect([], []), /same number/);
  assert.throws(() => intersect([bands(1)], [bands(2), bands(2)]), /same number/);
  assert.throws(() => intersect([bands(1)], [[]]), /ink/);
  assert.throws(() => intersect([[]], [bands(1)]), /ink/);
});
