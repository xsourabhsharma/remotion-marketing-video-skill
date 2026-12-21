# Choose tools by what has to be true on screen

Use the existing project's editor first. One person may want a reproducible React component, another a graded master and a third a timeline they can continue cutting. Establish which artifact matters. Keep one source of timing and pass shots between tools only when it buys something visible or editable.

| Situation | Good first choice | Make a cheap proof | When to change course |
| --- | --- | --- | --- |
| Many variants, composited graphics, UI or timed captions | Remotion. Derive all state from frames, props and source timestamps. | Render first, hardest and final frames out of order. Try the longest translation. | A new title needs only a small change in an existing native edit. |
| Letterforms, diagrams, masks or generated marks | SVG paths for editable contours. Canvas for dense geometry. JavaScript projection for simple 3D. | Compare the silhouette at thumbnail size and the edge at full resolution. | Depth sorting, reflections or self-shadow are central to the idea. |
| Live interaction, spatial effects, responsive shaders | Three.js or WebGL. In a video, drive the camera and uniforms from the frame. | Render the same time twice from a cold start. Compare occlusion, color and aliasing. Dispose resources. | The effect needs slow physically based lighting or stable offline passes. |
| Real contact, glass, metal, fabric, architecture or a moving lens | Blender for the specific shot. Use a tracked camera or model the physical scene. Composite the result on the edit timeline. | Check front, middle, reverse, a foreground crossing and one moving range. Use a low sample count first. | The story already reads in a flat diagram, the machine is struggling or the source is better as footage. |
| Existing HTML composition with GSAP or a web design that must stay editable | [HyperFrames compositions](https://hyperframes.heygen.com/concepts/compositions). Work inside its project and timing rules. | Inspect a static hero layout first. Seek backward and forward. Check font loading, active clips and media offsets. | The requested source is a React component or the project already has a different master timeline. |
| A finished sequence of rushes, camera matches, beauty work, multicam, picture lock or dialogue mix | Keep the native editor. [Resolve Edit](https://www.blackmagicdesign.com/products/davinciresolve/edit) for editorial, Color for grading, Fusion for shot work, [Fairlight](https://www.blackmagicdesign.com/products/davinciresolve/fairlight) for sound. Premiere and After Effects can fill corresponding roles in an Adobe project. | Export a reference with timecode. Round-trip one cut, a transition and a color reference. Check linked media and channels. | A repeatable batch or live data drives hundreds of sections. Render the variable parts separately. |
| Trim, inspect, conform, remux, measure levels, change codec or assemble clean audio | FFprobe and FFmpeg | Probe the result and decode both sides of one edit. Check timestamps. | Precise creative timing needs an editor or authored graphics. |
| Need a missing shot, alternate recording or voice | Prefer licensed footage, a shoot or user-provided material. Use an authorized generation service when useful. | Test one shot with a defined lens, subject, action, light, duration, negatives and continuity anchors. Review actual output. | The shot makes an unsupported factual claim, distorts a real person's meaning, or requires unapproved transfer or spend. |

DaVinci Resolve is a desktop editor. A service named DaVinci AI has separate capabilities, accounts and costs. Detect the tool the user actually means. Never assume either is installed, connected or able to exchange a native project.

## Hand off one shot

Name the shot, source of truth and delivery owner. Record width, height, pixel aspect ratio, exact rate, frame count, first frame number, handles on each end, start timecode, audio sample rate, color transform and alpha convention. Keep the shot independent of secrets and local paths.

1. Establish the shared frame. A 120-frame move from 0 to 120 inclusive has 121 poses. A 120-frame loop normally omits the repeated last pose. Check both definitions before encoding.
2. Write a preview sequence or mezzanine. For transparent elements, inspect the same edge over light and dark. Avoid two display transforms. Preserve scene-linear passes until the agreed composite step. Monitor HDR in a suitable environment.
3. Conform at the agreed rate. A starting filename of `0001.png` can still be program frame zero. Clamp or explicitly map requests at the end of a sequence. Check every expected filename, dimensions and decode. A magenta texture can survive a successful render.
4. Keep the audio master on one timeline. Deliver separate dialogue, music and effects stems when requested. Compare the loaded mix at the first sync event, a mid-cut change and the last word.
5. Return the editable source when requested, plus a reference render. Name flattened layers and effects that need rebuilding. A video-only cut list cannot carry the grade or a layered mix.

## Editor exchange

For a single-rate, straight-cut picture sequence, the included [cut-list writer](../scripts/cut-list.mjs) makes a CMX-style EDL and a frame report. See [EDL limitations](https://helpx.adobe.com/premiere/desktop/render-and-export/export-files/export-a-project-as-an-edl-file.html). Use a trusted interchange format supported by both editors for richer work. Always compare the imported timeline against the reference. An untested import remains unverified.

Save this as `cut.json` in the target project. Use the actual media rate and source timecode. `start` and `end` are source frame offsets with an exclusive end. `mediaStart` is the source timecode offset in nominal frames, default zero. `recordStart` sets the timecode of timeline frame zero. Each reel maps to one filename and offset.

```json
{
  "title": "The survey",
  "rate": "30000/1001",
  "recordStart": 108000,
  "events": [
    {"reel": "SURVEY", "file": "YVO_Deformation_2020_Oct_15.mp4", "start": 1181, "end": 1432},
    {"reel": "SURVEY", "file": "YVO_Deformation_2020_Oct_15.mp4", "start": 1932, "end": 2481}
  ]
}
```

```bash
node path/to/skill/scripts/cut-list.mjs cut.json fresh-handoff
```

This example has 800 frames. The second picture starts at program frame 251. In [the finished cut](field_studies.md#make-a-cut), the second audio starts at 242. The 01:00:00:00 record start uses 30 nominal frames per second for non-drop labels. Elapsed time still uses 30000/1001. The writer accepts string rates `24`, `25`, `30`, `24000/1001` and `30000/1001`. It handles no drop-frame labels, mixed rates, dissolves, overlays, audio or speed changes. Set the destination rate and reel mapping before importing `picture.edl`. Check source in/out, frames 250/251, the last frame and the total against `conform.json`. For linked audio, import the separately aligned mix or rebuild from the audio ranges in the sound report.

## Laptop or long-render constraints

Estimate from measured time per frame, separately counting preparation and encoding. Give a range. Use a local low-resolution proof, a small set of stills, or `--concurrency=1` before scaling up. This flag controls Remotion render workers. Encoders and other programs may use additional threads. Cache stable layers and render only changed ranges. Avoid competing full-size jobs on a small machine. If the user reports heat, stop or reduce your own heavy render promptly. Keep completed frames, switch to a lighter route and report what changed. Use [Blender background rendering](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html) in a fresh process, separate from the user's scene.
