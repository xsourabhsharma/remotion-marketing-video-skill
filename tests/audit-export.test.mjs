import test from "node:test";
import assert from "node:assert/strict";
import {inspect, parseRequest} from "../scripts/audit-export.mjs";

const video = {width: 1920, height: 1080, avg_frame_rate: "25/1", r_frame_rate: "25/1",
  nb_frames: "250", duration: "10.000000"};
const facts = {video, audio: {duration: "10.000000"}, tracks: 1, subtitles: 0,
  decoded: 250, integrated: -17, peak: -1.5};
const clean = {errors: [], notices: []};

test("optional flags preserve exact rates and parse numeric zero", () => {
  assert.deepEqual(parseRequest([]), {});
  const flags = ["--size=1920x1080", "--rate=30000/1001", "--frames=800", "--audio=required",
    "--track=0", "--subs=none", "--peak=0"];
  assert.deepEqual(parseRequest(flags), {size: "1920x1080", rate: "30000/1001", frames: 800,
    audio: "required", track: 0, subs: "none", peak: 0});
});

test("ambiguous or incompatible requests fail before probing media", () => {
  for (const flags of [
    ["--rate=29.97"], ["--rate=25/0"], ["--rate=0"], ["--frames=0"], ["--frames=2.5"],
    ["--size=0x720"], ["--subs=optional"], ["--audio=yes"], ["--track=-1"], ["--peak=0.1"],
    ["--track=0", "--track=1"], ["--audio=none", "--track=0"], ["--peak=0", "--audio=none"],
    ["--fps=24"], ["--frames", "250"],
  ]) assert.throws(() => parseRequest(flags), flags.join(" "));
});

test("rate equivalence passes and a rounded peak at the ceiling calls for review", () => {
  const spec = parseRequest(["--rate=25", "--size=1920x1080", "--frames=250", "--peak=-1.5"]);
  const result = inspect(spec, facts);
  assert.deepEqual(result.errors, []);
  assert.match(result.notices.join(), /0\.1 dB/);
  for (const peak of [-1.46, -1.4, null]) {
    assert.match(inspect(spec, {...facts, peak}).errors.join(), /peak/i);
  }
  assert.match(inspect({peak: 0}, {...facts, peak: 0.1}).errors.join(), /peak/i);
});

test("the meter resolution governs which near-limit readings still need review", () => {
  const fine = {...facts, peakStepDb: 0.01};
  assert.deepEqual(inspect({peak: -1.5}, {...fine, peak: -1.51}), clean);
  assert.match(inspect({peak: -1.495}, fine).notices.join(), /0\.01 dB/);
  assert.deepEqual(inspect({peak: -1.494}, fine), clean);
  assert.match(inspect({peak: -1.45}, facts).notices.join(), /0\.1 dB/);
  assert.deepEqual(inspect({peak: -1.449}, facts), clean);
});

test("compare the decoded count, coded size and average rate independently", () => {
  const result = inspect({frames: 250, size: "1080x1920", rate: "30000/1001"}, {...facts, decoded: 249});
  assert.equal(result.errors.length, 3);
  for (const value of ["1920x1080", "25/1", "249"]) assert.ok(result.errors.join().includes(value));
  assert.match(result.notices.join(), /declared/i);
});

test("missing, unwanted and unselected streams are distinct", () => {
  const silent = {...facts, tracks: 0, audio: null, integrated: null, peak: null};
  assert.deepEqual(inspect({audio: "none", subs: "none"}, silent), clean);
  assert.equal(inspect({audio: "required", subs: "required"}, silent).errors.length, 2);
  assert.equal(inspect({audio: "none", subs: "none"}, {...facts, subtitles: 1}).errors.length, 2);
  const result = inspect({audio: "required", track: 1}, {...silent, tracks: 1});
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /selected/i);
});

test("an 80 ms duration difference is allowed in either direction", () => {
  for (const duration of ["10.080000", "9.920000"]) {
    assert.deepEqual(inspect({}, {...facts, audio: {duration}}), clean);
  }
  for (const duration of ["10.080001", "9.919999"]) {
    const result = inspect({}, {...facts, audio: {duration}});
    assert.deepEqual(result.errors, []);
    assert.match(result.notices.join(), /80 ms/);
  }
});

test("start and end offsets include delayed streams and cumulative drift", () => {
  const compare = (start, duration = "10.000000") => inspect({}, {...facts,
    video: {...video, start_time: "1.000000"}, audio: {start_time: start, duration}});
  for (const start of ["1.000000", "0.920000", "1.080000", "N/A", undefined]) {
    assert.deepEqual(compare(start), clean);
  }
  for (const start of ["0.919999", "1.400000"]) {
    const result = compare(start);
    assert.deepEqual(result.errors, []);
    assert.match(result.notices.join(), /start.*end/i);
  }
  const drift = compare("1.060000", "10.030000");
  assert.match(drift.notices.join(), /end.*90 ms/i);
  assert.doesNotMatch(drift.notices.join(), /start/i);
  assert.doesNotMatch(compare("1.300000", "9.700000").notices.join(), /end/i);
});

test("metadata and listening notices alone do not fail a requested export", () => {
  const annotated = {...video, side_data_list: [{rotation: 90}], color_transfer: "smpte2084", r_frame_rate: "50/1"};
  const result = inspect({rate: "25", audio: "required", subs: "required", peak: 0},
    {...facts, video: annotated, integrated: -69.9, peak: 0, tracks: 2, subtitles: 1});
  assert.deepEqual(result.errors, []);
  for (const tag of [/quiet/i, /distortion/i, /rotation/i, /HDR/, /timestamps/, /other tracks/]) {
    assert.match(result.notices.join(), tag);
  }
});
