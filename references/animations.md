# Motion System Reference

Use this file when implementing animation timing, transitions, scene rhythm, or camera movement.

## Core Principles

- Drive every visible change from `useCurrentFrame()` and `useVideoConfig()`.
- Use `interpolate()` for deterministic timing and `Easing.bezier()` for art-directed curves.
- Use `spring()` for physical UI pops, not for every move.
- Clamp most interpolations with `extrapolateLeft: "clamp"` and `extrapolateRight: "clamp"`.
- Derive multiple CSS properties from one normalized progress value.
- Avoid CSS transitions, CSS animations, wall-clock timers, and random values that change per render.

## Timing Presets

Use these starting points for a 30 fps interface demo. Scale by fps and check the actual motion.

- Micro feedback: `5-8` frames
- Card or panel entrance: `10-16` frames
- Major scene move: `18-30` frames
- Camera push: `60-180` frames
- Text word stagger: `2-5` frames per word
- Hard cut with polish overlay: `6-12` frames

Give entrance, exit and emphasis different curves. Avoid overshoot for opacity.

```ts file=progress.ts
import {Easing, interpolate} from "remotion";

export const curves = {
  enter: Easing.bezier(0.16, 1, 0.3, 1),
  exit: Easing.in(Easing.cubic),
  standard: Easing.bezier(0.4, 0, 0.2, 1),
  editorial: Easing.bezier(0.45, 0, 0.55, 1),
  accentPop: Easing.bezier(0.34, 1.56, 0.64, 1),
};

export const progress = (
  frame: number,
  start: number,
  duration: number,
  easing = curves.enter,
) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
```

## Reusable Animation Helpers

```ts file=moves.ts
import {Easing, interpolate, spring} from "remotion";

export const fade = (p: number) => ({opacity: p});

export const rise = (p: number, distance = 28) => ({
  opacity: p,
  transform: `translateY(${interpolate(p, [0, 1], [distance, 0])}px)`,
});

export const scaleIn = (p: number, from = 0.96) => ({
  opacity: p,
  transform: `scale(${interpolate(p, [0, 1], [from, 1])})`,
});

export const cameraPush = (frame: number, duration: number, amount = 0.04) => ({
  transform: `scale(${interpolate(frame, [0, duration], [1, 1 + amount], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })})`,
});

export const springProgress = (frame: number, fps: number, start: number) =>
  Math.min(
    1,
    Math.max(
      0,
      spring({
        frame: frame - start,
        fps,
        config: {damping: 18, stiffness: 180, mass: 0.8},
      }),
    ),
  );
```

## Scene Transitions

Try a direct cut before adding a fade, slide or wipe. Use `@remotion/transitions` when the transition is part of scene structure.

```tsx file=FadeCut.tsx
import type {ReactNode} from "react";
import {TransitionSeries, linearTiming} from "@remotion/transitions";
import {fade} from "@remotion/transitions/fade";

export const FadeCut = ({first, second}: {first: ReactNode; second: ReactNode}) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={90}>
      {first}
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({durationInFrames: 12})}
    />
    <TransitionSeries.Sequence durationInFrames={120}>
      {second}
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
```

The second shot begins at frame 78. Its first local frame is 0. Total duration is 90 + 120 - 12 = 198 frames, ending at frame 197. Keep transitions within the length of both neighbors. For a variable transition call `timing.getDurationInFrames({fps})`. A `TransitionSeries.Overlay` leaves the total duration alone.

## Choreography Rules

- Move the object that owns attention first. Secondary elements can follow by `2-6` frames.
- Use ease-out to land a control and ease-in to take it away. For a continuous handoff, match velocities instead.
- Keep exits shorter than entrances unless the exit is a narrative moment.
- Avoid animating too many large elements at once.
- Try a `1.2s` hold for a short label. Read the actual words at viewing size and lengthen or shorten the hold accordingly.
- Maintain spatial logic: if a panel slides in from the right, dismiss or transform it along a related path.

## Motion Blur and Texture

Use `@remotion/motion-blur` only for fast camera or object moves. Avoid global blur on text-heavy scenes because it reduces readability.

Use procedural texture with CSS gradients, SVG noise, `@remotion/noise`, or small generated primitives. Do not add raster texture assets to the skill.
