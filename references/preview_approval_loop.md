# Preview and approval

Start from the requested stage. A review-only brief ends with notes. For new creative work, make the draft easy to see and revise. For an already approved project with a direct export request, check the existing cut and export to the requested new path. Do not ask the user to repeat a decision.

## Review options

From the target project, use its preview script or start Studio.

```bash
npx remotion studio src/index.ts --no-open
```

Use the URL it actually prints. Open the requested composition if a browser is available. Check playback, the console, asset loading, controls and timing. Follow local network rules and use loopback only for private work. If safe local preview isn't available, inspect real stills and short renders instead. Do not claim a server is running once it stops or give a remote user a localhost URL as their only review.

These commands assume `src/index.ts` and `ProductVideo` from [setup](project_setup.md). Adapt them after listing the project compositions. Use new output paths. With a props file use the same props for preview, stills and export.

```bash
npx remotion still src/index.ts ProductVideo out/open.png --frame=0 --scale=0.5
npx remotion still src/index.ts ProductVideo out/end.png --frame=-1 --scale=0.5
npx remotion render src/index.ts ProductVideo out/review.mp4 --frames=45-119 --codec=h264 --scale=0.5
```

The CLI range includes both 45 and 119. That's 75 frames, or 2.5 seconds at 30 fps. Stay inside the actual composition. On supported versions you can sample individual frames with `--frames=0,59,60,104,105,179` and an image output directory.

## Judge the work

- **Before playback.** Inspect frame zero, last frame, the densest caption, the smallest label, the fastest move and both sides of each risky join. Include a midpoint of a transition because endpoint checks miss collisions.
- **During playback.** Watch once at normal speed. Where did your eye go? What changed? Would the viewer understand, feel or remember the intended moment? If not, revise that moment before adding polish.
- **Sound.** Listen to speech alone, then the mix. Check cue sync, drifts, silence and tails. If you can only measure audio, state that. Inspect a silent version when sound-off viewing matters.
- **Format.** View at intended size and with likely overlays. Check portrait and wide independently. For loops inspect several cycles. For templates test the longest text and a missing optional input.
- **After a change.** Recheck its neighbors. Compare untouched sections with the prior cut. Preserve a way back.

Deliver a playable file or accessible review, checked moments and remaining decisions. When a requested review requires the full piece, identify the review copy clearly. Before the complete master, confirm preview approval, format and destination. A request to publish, contact anyone or spend money is a separate decision. After export follow [delivery checks](ffmpeg_export_pipeline.md).
