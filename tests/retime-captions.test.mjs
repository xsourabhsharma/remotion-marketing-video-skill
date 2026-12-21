import {test} from "node:test";
import assert from "node:assert/strict";
import {retime, retimeSrt, subtitles} from "../scripts/retime-captions.mjs";

const cue = {text: " A quieter room.", startMs: 15010, endMs: 16500, timestampMs: 15300, confidence: 0.92};
const a = {fromFrame: 0, durationInFrames: 150, sourceInMs: 12000};
const b = {fromFrame: 150, durationInFrames: 75, sourceInMs: 24000};
const job = {fps: 25, cues: [cue], cuts: [a, b]};

test("25 fps interview keeps program times and does not round a cue to an earlier frame", () => {
  const {captions, review} = retime(job);
  assert.deepEqual(captions, [{...cue, startMs: 3010, endMs: 4500, timestampMs: 3300}]);
  assert.deepEqual(review.map, [{cue: 1, cut: 1, sourceCue: 1, clipped: false, startFrame: 76, endFrameExclusive: 113}]);
  assert.deepEqual(review.warnings, []);
});

test("a deleted section disappears, a gap stays empty and a repeated phrase runs twice as fast", () => {
  const cuts = [a, {...a, fromFrame: 200, durationInFrames: 75, playbackRate: 2}];
  const {captions} = retime({...job, cuts, cues: [cue, {...cue, startMs: 18000, endMs: 20000, timestampMs: null}]});
  assert.equal(captions.length, 2);
  assert.deepEqual(captions[1], {...cue, startMs: 9505, endMs: 10250, timestampMs: 9650});
});

test("both edges of a clipped phrase need listening, excluded confidence timestamps are cleared", () => {
  const {captions, review} = retime({...job, cuts: [{...a, sourceInMs: 15400, durationInFrames: 20}]});
  assert.deepEqual(captions, [{...cue, startMs: 0, endMs: 800, timestampMs: null}]);
  assert.match(review.warnings[0], /clipped/);
  assert.equal(review.map[0].clipped, true);
});

test("a word ending exactly on a cut never spills over", () => {
  const cues = [{text: "First", startMs: 17000, endMs: 18000}, {text: "Next", startMs: 24000, endMs: 24500}];
  const {captions, review} = retime({...job, cues});
  assert.equal(captions[0].endMs, captions[1].startMs);
  assert.equal(review.map[0].endFrameExclusive, 150);
  assert.equal(review.map[1].startFrame, 150);
  assert.deepEqual(review.warnings, []);
});

const speedChanges = [
  {fromFrame: 0, durationInFrames: 25, sourceInMs: 1000},
  {fromFrame: 25, durationInFrames: 25, sourceInMs: 2000, playbackRate: 2},
  {fromFrame: 50, durationInFrames: 25, sourceInMs: 4000, playbackRate: 0.5},
];

const srtEdit = {fps: 25, cuts: speedChanges};
const phrase = "107\n00:00:01,600 --> 00:00:04,250\nOnly if\nshe agreed.";

test("a UTF-8 SRT phrase survives a pair of speed changes without losing line breaks", () => {
  for (const source of [phrase, "\uFEFF" + phrase.replaceAll("\n", "\r\n") + "\r\n\r\n"]) {
    const {captions, review} = retimeSrt(srtEdit, source);
    assert.deepEqual(captions, [{text: "Only if\nshe agreed.", startMs: 600, endMs: 2500, timestampMs: null, confidence: null}]);
    assert.equal(review.map[0].lastCut, 3);
    assert.deepEqual(review.warnings, []);
    assert.equal(subtitles(captions, "srt"), "1\n00:00:00,600 --> 00:00:02,500\nOnly if\nshe agreed.\n\n");
  }
});

test("SRT clock hours, program gaps and literal multilingual text survive a recut", () => {
  const cuts = [{...a, sourceInMs: 3600000, durationInFrames: 25},
    {...b, sourceInMs: 3602000, fromFrame: 50, durationInFrames: 25}];
  const source = "1\n01:00:00,000 --> 01:00:01,000\nCafé & tea\n\n2\n01:00:02,010 --> 01:00:02,980\n3 < 4";
  const {captions} = retimeSrt({fps: 25, cuts}, source);
  assert.deepEqual(captions.map(c => [c.startMs, c.endMs, c.text]), [[0, 1000, "Café & tea"], [2010, 2980, "3 < 4"]]);
  assert.match(subtitles(captions, "vtt"), /Café &amp; tea/);
});

test("SRT rejects overlapping cues, broken final blocks, malformed clocks and formatting", () => {
  for (const block of ["2", "2\n00:00:04,500 --> 00:00:05,000\n", "x\n00:00:06,000 --> 00:00:07,000\nHi",
    "2\n00:00:04,249 --> 00:00:05,000\nOverlap", "2\n00:00:07,000 --> 00:00:07,000\nEmpty",
    "2\n00:00:07,000 --> 00:00:06,000\nReversed"]) {
    assert.throws(() => retimeSrt(srtEdit, phrase + "\n\n" + block), /2/);
  }
  for (const source of ["", "WEBVTT\n\n" + phrase, phrase.replaceAll("\n", "\r"), phrase.replace("01,600", "01.600"),
    phrase.replace("01,600", "01,60"), phrase.replace("01,600", "60,000"), phrase.replace("00:01", "60:01"),
    phrase.replace("04,250", "04,250 X1:12"), phrase + "\n" + phrase, phrase + "\0",
    phrase + "<i>Hi</i>", phrase + "{\\an8}", phrase + "&lt;i&gt;"]) {
    assert.throws(() => retimeSrt(srtEdit, source));
  }
  assert.throws(() => retimeSrt({...srtEdit, cues: []}, phrase), /cues.*--srt/i);
  assert.throws(() => retimeSrt({...srtEdit, speed: 2}, phrase), /fps.*cuts/i);
});

test("one phrase crosses continuous speed changes and each timestamp uses its own segment", () => {
  for (const [stamp, mapped] of [[1700, 700], [2000, 1000], [2600, 1300], [4000, 2000], [4150, 2300]]) {
    const phrase = {...cue, startMs: 1600, endMs: 4250, timestampMs: stamp, pageBreakAfter: true};
    const {captions, review} = retime({fps: 25, cues: [phrase], cuts: speedChanges});
    assert.deepEqual(captions, [{...phrase, startMs: 600, endMs: 2500, timestampMs: mapped}]);
    assert.deepEqual(review.map, [{cue: 1, cut: 1, lastCut: 3, sourceCue: 1, clipped: false, startFrame: 15, endFrameExclusive: 63}]);
    assert.deepEqual(review.warnings, []);
    assert.equal(subtitles(captions, "srt"), "1\n00:00:00,600 --> 00:00:02,500\nA quieter room.\n\n");
  }
});

test("join before rounding a submillisecond fragment and tolerate source clock noise", () => {
  const cuts = [speedChanges[0], {...speedChanges[1], sourceInMs: 2000 + 1e-8}];
  const cues = [{text: "Stay", startMs: 1999.8, endMs: 2600, timestampMs: 2000}];
  const {captions, review} = retime({fps: 25, cues, cuts});
  assert.equal(captions[0].timestampMs, 1000);
  assert.equal(subtitles(captions, "vtt"), "WEBVTT\n\n00:00:01.000 --> 00:00:01.300\nStay\n\n");
  assert.deepEqual(review.warnings, []);
});

test("a genuine trim at either end of a joined phrase still warns", () => {
  for (const [startMs, endMs, timestampMs] of [[500, 2500, 600], [1500, 4800, 4700]]) {
    const {captions, review} = retime({fps: 25, cuts: speedChanges, cues: [{...cue, startMs, endMs, timestampMs}]});
    assert.equal(captions.length, 1);
    assert.equal(captions[0].timestampMs, null);
    assert.equal(review.map[0].clipped, true);
    assert.equal(review.warnings.length, 1);
    assert.match(review.warnings[0], /clipped/);
  }
});

test("a gap, jump, overlap, repeat or distinct source cue keeps identical words separate", () => {
  const [first, second] = speedChanges;
  for (const change of [{fromFrame: 26}, {sourceInMs: 2000.01}, {sourceInMs: 1999}, {sourceInMs: 1000}]) {
    const cuts = [first, {...second, ...change}];
    const cues = [{text: "Again", startMs: 1500, endMs: 2500}];
    const {captions, review} = retime({fps: 25, cuts, cues});
    assert.equal(captions.length, 2);
    assert.ok(review.map.every(row => !("lastCut" in row)));
    assert.ok(review.warnings.some(w => w.includes("clipped")));
  }
  const cues = [{text: "Again", startMs: 1500, endMs: 2000}, {text: "Again", startMs: 2000, endMs: 2500}];
  assert.equal(retime({fps: 25, cuts: speedChanges, cues}).captions.length, 2);
});

test("frame intervals agree with rendering at fractional rates and nonzero offsets", () => {
  for (const fps of [24, 25, 30, 60, 30000 / 1001]) {
    const cuts = [{fromFrame: 23, durationInFrames: 240, sourceInMs: 0, playbackRate: 0.75}];
    const cues = Array.from({length: 40}, (_, i) => ({
      text: String(i + 1), startMs: i * 56, endMs: (i + 1) * 56,
    }));
    const {captions, review} = retime({fps, cues, cuts});
    for (const [i, c] of captions.entries()) {
      const m = review.map[i];
      for (let f = 0; f <= 263; f++) {
        const ms = f * 1000 / fps;
        assert.equal(m.startFrame <= f && f < m.endFrameExclusive, c.startMs <= ms && ms < c.endMs);
      }
    }
  }
});

test("a subframe cue is flagged for review", () => {
  const {review} = retime({...job, cues: [{text: "Wait", startMs: 12005, endMs: 12010}]});
  assert.match(review.warnings[0], /too short/);
});

test("subtitle timestamps carry across an hour and plain text stays literal in WebVTT", () => {
  const captions = [{text: " 3 < 4 & 5 > 2\r\nNext", startMs: 3599999.8, endMs: 3601010}];
  assert.match(subtitles(captions, "srt"), /^1\n01:00:00,000 --> 01:00:01,010\n/);
  assert.equal(subtitles(captions, "vtt"), "WEBVTT\n\n01:00:00.000 --> 01:00:01.010\n3 &lt; 4 &amp; 5 &gt; 2\nNext\n\n");
});

test("invalid clocks, overlaps, empty ranges and ambiguous fields fail", () => {
  for (const bad of [
    {fps: 0}, {fps: Infinity}, {cues: [cue, cue]}, {cuts: [a, a]}, {cuts: [b]},
    {cuts: [{...a, durationInFrames: 0}]}, {cuts: [{...a, playbackRate: -1}]}, {cuts: [{...a, rate: 2}]},
    {cues: [{...cue, text: "a\n \nb"}]}, {cues: [{...cue, confidence: 1.5}]},
    {cues: [{...cue, endMs: 15010.1, timestampMs: null}]},
  ]) assert.throws(() => retime({...job, ...bad}));
});
