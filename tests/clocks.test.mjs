import test from "node:test";
import assert from "node:assert/strict";
import {frames, fps, groups, hits, rate, tau, wheelAt} from "../examples/CadenceTime.ts";
import {pace, correction, venue, question, keystrokes, typeAt, angleAt} from "../examples/DesignTime.ts";
import {moments, playerAt, takes, wild, vent, brief, writing, second, follow} from "../examples/PagesTime.ts";

test("one revolution has a single shared strike and an exact sample clock", () => {
  assert.deepEqual(hits(3), [0, 60, 120]);
  assert.deepEqual(hits(4), [0, 45, 90, 135]);
  assert.deepEqual(hits(3).filter(f => hits(4).includes(f)), [0]);
  assert.equal(frames / fps * rate, 288000);
  for (const n of groups) {
    for (const f of hits(n)) {
      assert.equal(wheelAt(f, n).strike, 1);
      assert.equal(wheelAt(f, n).compression, 12);
      assert.ok(Number.isInteger(f / fps * rate));
    }
    for (let f = -1; f < frames; f++) assert.deepEqual(wheelAt(f, n), wheelAt(f + frames, n));
    assert.notDeepEqual(wheelAt(frames - 1, n), wheelAt(0, n));
  }
});

test("each brass rim clears the plunger even between frames", () => {
  for (const n of groups) {
    let closest = Infinity;
    for (let i = 0; i < 10 * frames; i++) {
      const {compression, sign, angle, lift} = wheelAt(i / 10, n);
      for (let j = 0; j < n; j++) {
        const a = angle + j * tau / n;
        const dx = (258 + compression) * sign - 226 * Math.cos(a);
        const dy = lift - 226 * Math.sin(a);
        closest = Math.min(closest, Math.hypot(dx, dy));
      }
    }
    assert.ok(Math.abs(closest - (34 + 10)) < 0.001);
  }
});

test("visible copy uses the same keystrokes as the score", () => {
  for (const [copy, strikes, submit] of [[venue, correction, pace.enter], [question, keystrokes, pace.send],
    [brief, writing, moments.send], [follow, second, moments.print]]) {
    assert.equal(typeAt(strikes[0] - 1, copy, strikes), "");
    assert.equal(typeAt(submit - 1, copy, strikes), copy);
    assert.equal(new Set(strikes).size, strikes.length);
    for (let i = 0; i < strikes.length; i++) assert.equal(typeAt(strikes[i], copy, strikes), copy.slice(0, i + 1));
  }
  assert.throws(() => typeAt(6, "two", [0]), /letter/);
  assert.equal(angleAt((pace.release - pace.drag) / 2), 45);
  assert.equal(angleAt(-1), 0);
  assert.equal(angleAt(121), 90);
  assert.equal(takes.find(t => t.name === "graze").count, wild.frames);
  assert.ok(moments.listen + wild.frames <= moments.next);
  assert.equal(moments.steam + vent.frames, 590);
});

test("each field player displays one image per frame and stops with its recording", () => {
  for (const [from, size] of [[moments.listen, wild.frames], [moments.steam, vent.frames]]) {
    const at = offset => playerAt(from + offset, from, size);
    assert.deepEqual(at(-1), {frame: 0, fraction: 0, active: false});
    for (let i = 0; i < size; i++) {
      assert.deepEqual(at(i), {frame: i, fraction: i / size, active: true});
    }
    assert.deepEqual(at(size), {frame: size - 1, fraction: 1, active: false});
  }
});
