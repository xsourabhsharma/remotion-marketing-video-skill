import test from "node:test";
import assert from "node:assert/strict";
import {reviewRange} from "../scripts/review-video.mjs";

test("sampling uses the picture interval on the file clock, including a delayed tail", () => {
  const format = {start_time: "1.000000", duration: "2.416016"};
  const video = {start_time: "1.416016", duration: "2.000000"};
  const range = {duration: 2, videoStart: 0.416016, videoEnd: 2.416016, start: 0.416016, end: 2.416016};
  assert.deepEqual(reviewRange(video, format), range);
  assert.deepEqual(reviewRange(video, format, "2.1", "2.2"), {...range, start: 2.1, end: 2.2});
  assert.deepEqual(reviewRange({start_time: video.start_time}, format), range);
  for (const [start, end] of [["0", "0.4"], ["2", "2.42"], ["2.416016", "2.416017"], ["1", "1"]]) {
    assert.throws(() => reviewRange(video, format, start, end), /0\.416016 to 2\.416016/);
  }
  assert.deepEqual(reviewRange({...video, start_time: format.start_time}, format),
    {duration: 2, videoStart: 0, videoEnd: 2, start: 0, end: 2});
});
