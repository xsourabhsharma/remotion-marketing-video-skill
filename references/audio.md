# Speech, captions and sound cues

Select the sound that carries meaning. For interviews, protect the voice and room. For a music-led cut, mark phrases in the actual track. For a silent UI demo, make the consequence visible without a click. Avoid adding a whoosh to every transition.

## Source and timing

Keep cleared music and effects in the target project. Respect a silent brief. Use production audio, an original score, an approved library or a supplied track. Confirm a voice or recording can be used before including it. Treat a rough narration as a timing guide until the approved take arrives.

Use `@remotion/media` where supported. Name each sound and place it on the same timeline as the visual contact. The cue below is timed relative to its parent. A sound longer than its enclosing sequence needs space for its tail.

```tsx file=ClickSound.tsx
import {Audio} from "@remotion/media";
import {staticFile} from "remotion";

export const ClickSound = ({frame}: {frame: number}) => (
  <Audio name="Select" from={frame} src={staticFile("audio/click.wav")} volume={0.55} />
);
```

For a voice edit, listen once without the screen. Catch doubled audio, clipped breaths and changes of room. Measure the encoded mix using [audio mixing](audio_mixing_pipeline.md).

## Caption the actual cut

Use the existing transcript if reliable. Preserve source timestamps when edits may change. Apply the edit map once or transcribe the locked program. Check names, technical terms, currency, negations and the first and last words by ear. If a translation is requested, time the translated phrases and check line length again.

In [Remotion Caption data](https://www.remotion.dev/docs/captions/caption), times are milliseconds. Keep spaces where they belong in the text. Use `timestampMs: null` and `confidence: null` for unknown values. Example phrase cues for an imagined scene follow.

```json
[
  {"text":"[gate rattles]","startMs":0,"endMs":1150,"timestampMs":null,"confidence":null},
  {"text":"Did you hear that?","startMs":1150,"endMs":2900,"timestampMs":null,"confidence":null}
]
```

Use existing caption components when available. This minimal example expects a sorted set of non-overlapping phrase cues in the local timeline. It makes the end exclusive so adjacent phrases never appear together. For overlapping speakers, use separate lanes or combine the utterances with speaker labels.

```tsx file=PhraseCaptions.tsx
import type {Caption} from "@remotion/captions";
import {useCurrentFrame, useVideoConfig} from "remotion";

export const PhraseCaptions = ({cues}: {cues: readonly Caption[]}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const ms = frame * 1000 / fps;
  const cue = cues.find(item => item.startMs <= ms && ms < item.endMs);
  if (!cue) return null;
  return (
    <div style={{position: "absolute", bottom: height > width ? "19%" : "9%",
      left: "9%", right: "9%", textAlign: "center", color: "#fff",
      font: `bold ${Math.round(Math.min(width, height) * 0.054)}px/1.32 Arial, sans-serif`}}>
      <span dir="auto" style={{backgroundColor: "rgba(12,14,17,0.92)",
        padding: "0.08em 0.26em", whiteSpace: "pre-wrap", overflowWrap: "break-word",
        boxDecorationBreak: "clone"}}>{cue.text}</span>
    </div>
  );
};
```

For a long transcript, index sorted cue starts or page by scene. Keep phrase layout stable while highlighting words. If using a word-level design, avoid rewrapping on every syllable. Preserve graphemes and shaping for joined scripts. Inspect long words, mixed scripts, punctuation, a speaker change and tight cuts.

## Move phrases with a recut

Use the [retiming script](../scripts/retime-captions.mjs) for **one source dialogue track** with constant speed per cut. Here the interview runs at 25 fps. Retain seconds 12 to 18 and 24 to 27. A muted cutaway does not change the audible ranges. Save this example as `edit.json`.

```json
{
  "fps": 25,
  "cues": [
    {"startMs": 15010, "endMs": 16500, "text": "I heard the gate."},
    {"startMs": 18600, "endMs": 19200, "text": "[pause]"},
    {"startMs": 24200, "endMs": 26000, "text": "Then I saw her."}
  ],
  "cuts": [
    {"fromFrame": 0, "durationInFrames": 150, "sourceInMs": 12000},
    {"fromFrame": 150, "durationInFrames": 75, "sourceInMs": 24000, "playbackRate": 1}
  ]
}
```

```bash
node path/to/skill/scripts/retime-captions.mjs edit.json "review captions"
```

Already have an SRT? Put only `fps` and `cuts` in `cuts.json`. Use numbered, non-overlapping plain UTF-8 blocks with `HH:MM:SS,mmm` times and a blank line between blocks. Multiline text works. Tags, HTML entities and positioning fields fail validation.

```bash
node path/to/skill/scripts/retime-captions.mjs cuts.json "review srt" "--srt=source phrases.srt"
```

At 30 fps, play the first second normally (30 frames) and the next at 2x (15 frames). A phrase at 0.6-1.6 s stays on screen from 0.6 to 1.3 s because its final 0.6 s takes 0.3 s. In `review.json`, its map row has `cut: 1`, `lastCut: 2`, `startFrame: 18` and `endFrameExclusive: 39`. `sourceCue` counts blocks from 1 in file order, even if the first index reads 107. Joining requires continuity in both clocks. Trimming either edge of the phrase still raises a clipping warning.

Supply sorted, non-overlapping phrases and program cuts. Use positive `playbackRate` values. Each duration here is counted in **output frames**. Repeats and gaps are allowed. For overlapping dialogue, use separate lanes. For speed ramps, follow the [edit map](footage_editing.md) or transcribe the locked mix.

The new folder contains `captions.json` for Remotion, `captions.srt`, `captions.vtt` and `review.json`. The first phrase runs from 3010 to 4500 ms, visible on frames 76 through 112. The middle cue drops out. The last starts at 6200 ms. Use program times once, outside the source trims.

Read the report before delivery. It maps each cue back to its source index and lists its first frame and exclusive end. A clipped phrase retains the **whole original text**. Listen and fix the words or resegment that phrase. Check warnings for cues too short to display. The sidecars round to milliseconds. Inspect punctuation and any markup in the actual player.

## Choose the delivery

- **Burned in.** Test at playback size with destination controls visible. Adjust the example margins for the actual overlay. Avoid obscuring lips, labels, faces and actions.
- **Selectable.** Export a requested SRT or WebVTT using program times. SRT uses comma milliseconds. WebVTT starts with `WEBVTT` and uses dots. Validate monotonic, positive intervals, intentional overlap, final cue and encoding. Open the sidecar in the destination player.
- **Accessible.** Include meaningful sounds and speaker identification when needed. Plan space for descriptions of important visual facts, and provide a transcript or descriptions when requested. Review the [W3C media planning guidance](https://www.w3.org/WAI/media/av/planning/).
- **Dubbed or localized.** Preserve a clean version without baked-in text when needed. Keep music and effects separate from dialogue. Recheck rhythm, meaning, safe areas and on-screen copy for every language.

When local transcription is needed see [local transcription](local_ai_integration.md).
