# Edit existing footage

Choose the least destructive tool that fits. Preserve an existing edit project when one is provided. FFmpeg can remux, extract audio or make a precise trim. Remotion is useful for a repeatable timeline, graphics, crops, timing and variants. If the user wants a native NLE timeline, verify the destination and import path. Deliver a timecoded edit list and reference movie if the native project cannot be produced. State which effects still need rebuilding.

## Inspect without altering the source

Probe streams, format, color tags, audio layout, rotation, duration and frame rates. Watch and listen for clipping, drift, dropped frames, hard cuts, silence and sensitive material. Read captions or a transcript if available. A proxy is for review. Relink to full resolution and check the same frames before export.

The optional Node sampler needs full `ffmpeg` and `ffprobe` executables on PATH. Run it from the target project, adjusting the path to this skill. Use a local video and a fresh output folder. The folder's parent must exist.

```bash
node path/to/skill/scripts/review-video.mjs "rushes/take 2.mov" review-take2
node path/to/skill/scripts/review-video.mjs "rushes/take 2.mov" review-cut 2.5 4.5 16
```

The first command samples 12 midpoints through the video. The second samples 16 points in a two-second window. Each run makes numbered JPEGs, `sheet.jpg` in reading order and `review.json` with stream details, requested midpoints and actual seek requests. Near the end, a request past the last decodable frame may fall back to an earlier seek. Short ranges can repeat a frame. Check the warnings in the report. Use a color-managed viewer to judge color, especially for HDR. The last argument accepts 1 to 36 samples. This is a scouting tool. It does not identify every cut or guarantee the exact source frame. For a one-frame issue inspect the decoded frames before, at and after the boundary. Examine audio separately. Never sample a private file for a public gallery.

## Keep two clocks

Use half-open intervals `[in, out)`. Express source endpoints in seconds from the file's actual start or use verified timecode with its frame rate. Maintain a separate program timeline in integer frames. Do not interpret drop-frame labels as elapsed seconds or assume variable-rate footage has one fixed frame duration.

Example at 30 fps. The second source is a cutaway with its audio muted. The continuous production sound runs beneath it.

| Source | Source seconds | Speed | Program frames | Picture | Sound |
| --- | --- | --- | --- | --- | --- |
| Interview | [12, 18) | 1x | [0, 180) | Master angle | Dialogue |
| Hands | [4, 8) | 2x | [60, 120) | Insert over master | Muted |
| Interview | [24, 27) | 1x | [180, 270) | Next thought | Same mic, checked join |

At output frame 90, the hands are at 6 seconds and speech is at 15 seconds. The master returns at frame 120, already at 16 seconds. The result is 270 frames. A simple sum would wrongly count the insert twice.

For a constant positive rate, `sourceSeconds = inSeconds + (programFrame - from) * rate / fps`. For subtitles, clip each original cue to the source range, then map each endpoint to `from * 1000 / fps + (sourceMs - inSeconds * 1000) / rate`. Keep the result in milliseconds. A cue is active when `startMs <= frame * 1000 / fps < endMs`. If an integer interval is needed, take `ceil(ms * fps / 1000)` at **both** ends. At 25 fps a cue starting at 3.010 seconds appears at frame 76. A music accent or nearest cut marker can round to 75. For adjacent shots round cumulative endpoints, then subtract. When speed varies, integrate the rate over the shot or use a precomputed source-time map. Check the end and the phrase boundary by ear.

## Make the edit

This example uses the modern [Remotion timing model](https://www.remotion.dev/docs/timing). Check the installed version. Here `durationInFrames` on a speed-adjusted child selects the source span. A surrounding sequence can independently limit the output span. Apply trim and speed once, on the boundary that owns synchronized layers. Position concurrent video layers absolutely within the same canvas. Otherwise a flex container may lay the insert below the visible master.

```tsx file=Interview.tsx
import {Video} from "@remotion/media";
import {AbsoluteFill, staticFile, useVideoConfig} from "remotion";

export const Interview = () => {
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill>
      <Video name="First thought" src={staticFile("interview.mp4")}
        trimBefore={12 * fps} durationInFrames={6 * fps}
        style={{position: "absolute", inset: 0, width: "100%", height: "100%"}} />
      <Video name="Hands" src={staticFile("hands.mp4")} muted
        from={2 * fps} trimBefore={4 * fps} durationInFrames={4 * fps} playbackRate={2}
        style={{position: "absolute", inset: 0, width: "100%", height: "100%"}} />
      <Video name="Next thought" src={staticFile("interview.mp4")}
        from={6 * fps} trimBefore={24 * fps} durationInFrames={3 * fps}
        style={{position: "absolute", inset: 0, width: "100%", height: "100%"}} />
    </AbsoluteFill>
  );
};
```

For a spoken clip with synchronized captions, keep both children in one timed group or [remap the cue data into program time](audio.md#move-phrases-with-a-recut). A source-timed caption belongs to the same clock as the source. A lower third fixed to the program belongs outside. If a speed change must preserve pitch, check support for `preservePitch` and audition it. Do not also apply a second pitch correction.

## Sound and picture edits

- **Radio cut.** Listen through the assembled dialogue. Retain qualifiers, emotion, breaths and natural pauses. Mark the original time of every quote. Compare the edited meaning to the original.
- **J-cut.** Let the next sound begin while the previous picture is still on screen. For example, reveal the train eight frames after the whistle. Choose a real handle on the next clip.
- **L-cut.** Keep the outgoing speaker audible over a new image. For instance, hear the end of a sentence over the object being described. Use one audio master per moment.
- **Multicamera.** Match a clap or consonant, confirm lip sync at the end and align drifting recordings before cutting. Disable scratch microphones once the master is in place.
- **Cleanup.** Compare processed and original audio at similar loudness. Bridge a dialogue seam with real room tone from the same space. Avoid synthetic ambience that changes the meaning of factual footage.

## Picture repairs

| Task | What to preserve | Practical check |
| --- | --- | --- |
| Reframe wide to vertical | Face, hands, current action and subtitle space | Set anchor points by shot. Reset on cuts. Use a split layout or alternate shot if a crop loses essential content. |
| Punch-in or stabilization | Headroom, direction, detail and edge coverage | Inspect the widest displacement. Cut around severe shake when stabilization warps the subject. |
| Color match | Original range, transfer function, skin and neutral objects | Check scopes and matching shots. Treat HDR to SDR as a transform, not a tag change. Avoid applying a LUT twice. |
| Compositing, keying, tracking | Contact, light, occlusion, matte edge and grain | Check hair, motion blur, reflections and entrances at full size. Use proper tracked masks or a specialist compositor when required. |
| Speed ramp or freeze | Contact frames, motion direction and audio intent | Step the ramp and look for repeated frames, warping and mismatched sounds. Don't imply real-time performance in a condensed demo. |
| Redaction | Names, screens, faces and identifying audio | Use an opaque cover for sensitive text. Track through cuts and motion. Check every affected frame, captions, filenames and metadata on a sharing copy. |
| Remove silence | Sentence meaning, breath and room tone | Use detections as candidates. Recheck first and last syllables and any pause carrying emotion. |

## Verify and hand off

Review the revised passage with handles on both sides. Compare untouched spans to the previous cut. For a picture-lock change, check total frames, sync, downstream cues and chapter times. Export to a new file. When requested, include an edit list, captions, source map and exact project entry point so the next editor can continue.
