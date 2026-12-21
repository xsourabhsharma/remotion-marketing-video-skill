import test from "node:test";
import assert from "node:assert/strict";
import {cutList} from "../scripts/cut-list.mjs";
const event = {file: "The survey.mp4", reel: "SURVEY", start: 1181, end: 1423};
const job = {title: "Yellowstone", rate: "30000/1001", recordStart: 108000,
  events: [event, {...event, start: 1923, end: 2481}]};

test("record and source NDF labels remain distinct at 30000/1001", () => {
  const {edl, report} = cutList(job);
  assert.equal(report.frames, 800);
  assert.equal(report.rows[1].from, 242);
  assert.equal(report.rows[0].sourceIn, "00:00:39:11");
  assert.equal(report.rows[0].recordOut, report.rows[1].recordIn);
  assert.equal(report.rows[1].recordOut, "01:00:26:20");
  assert.match(edl, /001  SURVEY   V     C        00:00:39:11 00:00:47:13 01:00:00:00 01:00:08:02/);
  assert.equal(edl.split("* FROM CLIP NAME: The survey.mp4").length, 3);
});

test("media timecode offset does not change the program", () => {
  const {report} = cutList({...job, rate: "25", recordStart: 0, events: [{...event, mediaStart: 90000}]});
  assert.equal(report.rows[0].sourceIn, "01:00:47:06");
  assert.equal(report.rows[0].recordIn, "00:00:00:00");
  assert.equal(report.frames, 242);
});

test("refuse unsupported effects, rates, collisions, injection and rollover", () => {
  for (const extra of [{rate: "29.97"}, {recordStart: 2591999}, {dropFrame: true}, {title: "Bad\nFCM: DROP FRAME"}]) {
    assert.throws(() => cutList({...job, ...extra}));
  }
  for (const bad of [{end: 1181}, {start: 1.6}, {reel: "BL"}, {file: "Other.mov"},
    {file: "X\nCLIP.mov"}, {playbackRate: 2}, {mediaStart: 30}]) {
    assert.throws(() => cutList({...job, events: [event, {...event, ...bad}]}));
  }
});
