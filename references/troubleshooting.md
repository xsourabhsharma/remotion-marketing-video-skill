# Troubleshooting Reference

Use this file when preview, render, media, timing, or package behavior fails.

## Blank or White Preview

Check:

- `src/index.ts` calls `registerRoot(RemotionRoot)`.
- `Root.tsx` exports the same root used by `index.ts`.
- Composition `id` matches the render command.
- Component returns visible content at frame `0`.
- Browser console has no React/runtime error.
- Imported JSON and props match expected shapes.

## Animations Flicker or Differ Between Preview and Render

Cause:

- CSS transitions/keyframes, timers, `Date.now()`, `Math.random()`, or browser playback state.

Fix:

- Drive all values from frame number.
- Use Remotion `random(seed)` for deterministic variation.
- Replace CSS transitions with `interpolate()` or `spring()`.

## Version Conflict

Symptoms:

- Package import exists but fails at runtime.
- Remotion package warns about mismatched versions.
- Render breaks after adding a package.

Fix:

```bash
npx remotion versions
```

Align every `remotion` and `@remotion/*` package to the same exact version. Prefer `npx remotion add <package>`.

## Media Not Loading

Check:

- File is in the target project's `public/` folder, beside the `package.json` containing Remotion.
- Path casing matches exactly.
- `staticFile("path/from/public.ext")` is used.
- No local media files were added to this skill repository.

Use `Video` from `@remotion/media` in supported projects. Check decoder support in the target environment. Existing server-side projects may use `<OffthreadVideo>`.

## Audio Out of Sync

Fix:

- Set the audio start once. Keep its frame relative to its parent. If speech is already part of a video, avoid mixing the same track twice.
- Drive scene timings from transcript/voiceover beats.
- Avoid guessing long VO durations.
- Render a short range around the sync point.

## Text Overflows

Fix:

- Use shorter copy.
- Define max widths and stable layout dimensions.
- Use a text-fitting helper for dynamic user input.
- Still-render frames where the longest text appears.
- Verify vertical and square variants separately.

## Slow Render

Fix:

- Render at `--scale=0.5` for drafts.
- Render short frame ranges while iterating.
- Remove unnecessary packages and heavy effects.
- Avoid giant shadows, blur filters, and full-canvas 3D unless needed.
- Preload media for Studio playback with `@remotion/preload` when preview stutters.

## An overlay or insert never appears

- Check opacity, parent clipping and sequence-local time before changing the camera.
- A flex column can place a second full-height video below the master. Use a shared positioned wrapper, absolute layers and explicit boundaries. Check the first and last frames of the insert.
- With a speed-adjusted video, confirm whether a duration is source time or program time. See [footage editing](footage_editing.md).

## A problem happens only in the encode

Compare the same source, props and frame in Studio, a still and the decoded movie. Check media readiness, font substitution, color conversion and compression. Simplify one effect or media layer at a time. Preserve the failing command and smallest reproducing range. Use the [review commands](preview_approval_loop.md) and follow [delivery checks](ffmpeg_export_pipeline.md) only for the requested output.
