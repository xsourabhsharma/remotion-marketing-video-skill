# Scene timing

Use seconds for discussion and integer frames for implementation. The first frame is 0. Frame `N` is already outside a composition of length `N`. Use half-open intervals in your plan and inclusive ranges at the Remotion render CLI.

- A 30 fps interval `[60, 90)` occupies frames 60 through 89. Inside a sequence starting at 60 the local frame is 0 through 29. Avoid subtracting 60 a second time.
- For a hard cut, add durations. For a transition, subtract the overlap once. For a decorative overlay, keep the underlying duration unchanged.
- On an existing timeline, do not move later shots when repairing a fixed-length insert. If a ripple edit is requested, retime captions, music markers, callouts and chapters that travel with it.
- Use individually named JSX clips for independent Studio edits. Use data-driven repetition for generated marks, many records or repeated variants. Keep the time of an event and the thing it controls together.

## A complete timing example

These two files work with the [entry and root](project_setup.md). The arrangement changes from three rows of four to two rows of six. Twelve marks persist, so the viewer can track the same items. Frame ranges are authored for a 30 fps study.

```ts file=beats.ts
export const beats = [
  {id: "before", frames: 60},
  {id: "reflow", frames: 45},
  {id: "after", frames: 75},
] as const;

export const totalFrames = beats.reduce((sum, beat) => sum + beat.frames, 0);
```

```tsx file=ProductVideo.tsx
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from "remotion";
import {beats} from "./beats";

export const ProductVideo = () => {
  const frame = useCurrentFrame();
  const [before, move] = beats;
  const p = interpolate(frame, [before.frames, before.frames + move.frames - 1], [0, 1], {
    easing: Easing.bezier(0.65, 0, 0.2, 1),
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const destinations = [1, 2, 3, 4, 0, 6, 11, 5, 7, 8, 9, 10];
  return (
    <AbsoluteFill style={{background: "#fff6df", color: "#18342c", textAlign: "center"}}>
      <div style={{font: "bold 94px Arial, sans-serif", marginTop: 114}}>
        {p === 0 ? "3 rows of 4" : p < 1 ? "Still 12" : "2 rows of 6"}
      </div>
      {Array.from({length: 12}, (_, i) => {
        const to = destinations[i];
        const stage = i >= 4 && i <= 7 ? Math.min(1, p / 0.8) : Math.max(0, (p - 0.6) / 0.4);
        const x = interpolate(stage, [0, 1], [i % 4 - 1.5, to % 6 - 2.5]) * 216;
        const y = interpolate(stage, [0, 1], [Math.floor(i / 4) - 1, Math.floor(to / 6) - 0.5]) * 220;
        return <div key={i} style={{position: "absolute", left: 894 + x, top: 547 + y,
          width: 132, height: 132, borderRadius: "50%", background: i === 0 ? "#e34924" : "#18342c"}} />;
      })}
    </AbsoluteFill>
  );
};
```

The middle row moves outward first. That leaves space for the other rows to close up without losing a mark behind its neighbor. Check the midpoint as well as the two holds. For a different fps, convert the original absolute beat boundaries to the new rate, then take adjacent differences.

## Decide how to end

| Job | Last image | What must remain true |
| --- | --- | --- |
| Demonstration | The result, optionally followed by one action | It matches the actual input. |
| Lesson | The answer in its original context | A learner can verify it. |
| Narrative | A consequence, reaction or unanswered question | It belongs to this story. |
| Loop | A pose leading back into the opening | The seam works at speed. |
| Dialogue | A complete thought and natural sound tail | The last word and caption both finish. |

For an end-to-end creative example, see [the studies and footage recut](examples.md).
