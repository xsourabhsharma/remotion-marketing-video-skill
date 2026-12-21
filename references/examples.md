# Run the original studies

The text-only [examples](../examples/) folder contains separate studies, their sound generator, and an edit using rendered clips. Use one technique at a time. Keep media and dependency installs in a target project outside this skill.

| Study | Format | What to look for | What to change |
| --- | --- | --- | --- |
| [Reply](../examples/Reply.tsx) | 14 s, 1920x1080, 24 fps | Three shots, one call, an answer and an entire harbor. | Try shortening the wait before the first reply. [Compare the two cuts](story_editing.md#how-reply-was-cut). |
| [Umbra](../examples/Umbra.tsx) | 9 s, 1920x1080, 24 fps | A horizon resolves into a disc. The light peaks before the title. | Test the reveal without the flare, or delay the name. |
| [Offset](../examples/Offset.tsx) | 8 s, 1080x1080, 30 fps | Repeated ink layers behave like the word they form. | Redraw the glyphs for a new idea. Keep one legible hold. |
| [Pausecut](../examples/PauseCut.tsx) | 8 s, portrait and landscape, 30 fps | The same waveform survives a change in spacing. The label and gap share one value. | For a real product use actual media, controls and measured timing. |
| [Reel](../examples/Recut.tsx) | 16 s, 1920x1080, 30 fps | An eclipse cuts to an O. Three posters become a central phone edit. A single score replaces the original tracks. | Inspect frames 119/120, 239/240, 359/360 and 479. |

## Two words, one sculpture

Choose two contrasting words such as DAY and NIGHT. The front faces of a stack of strips spell one word. Turn the object ninety degrees and the ends of those same strips spell the other. The last shot sets the two words together. It takes 16 seconds at 30 fps. No source images, type downloads or Blender scene are required.

From a trusted React project, run the [word turn script](../scripts/word-turn.mjs). Replace SKILL with the path to this skill. Node 22.18 or later, matching local versions of `remotion`, `@remotion/cli` and `@remotion/media`, React, React DOM, FFmpeg and FFprobe are needed for the movie. Use the [setup notes](project_setup.md) if starting from scratch. Remotion may download its browser on first use.

```bash
node "SKILL/scripts/word-turn.mjs" DAY NIGHT "first turn" --format=vertical --draft
```

Open `first turn/film.mp4`. The folder also contains the silent picture, original WAV, editable source, input words and `audit.json`. The script runs a single rendering worker. Use a new folder name on every run. The skill and your existing source files stay untouched.

| Format | Full | Draft |
| --- | --- | --- |
| `wide` | 1920x1080 | 960x540 |
| `vertical` | 1080x1920 | 540x960 |
| `square` | 1080x1080 | 540x540 |
| `feed` | 1080x1350 | 432x540 |

Use `--prepare` to write editable files and synthesize the sound with Node alone. Drop both `--prepare` and `--draft` to render at full size. This is a study render. Follow the licensing and delivery requirements for your actual project. A prepared folder is a source copy, so edit that copy when customizing the scene.

- Change the two words first. Each accepts one to ten English letters or digits. The shape is built from capitals. Preserve accented names and other scripts by designing their outlines separately instead of silently changing their spelling.
- The [sculpture](../examples/TurnArt.ts) slices each text mask into 32 rows. The number of strokes across one row can differ between views. Pair the strokes by their relative position so each has a visible face. The count changes with the words and the available font. An installed Impact, Arial Black or DejaVu Sans gives different counters and spacing.
- The [four layouts](../examples/TurnFilm.tsx) share a clock. Inspect the first word at frame 45, the angled join at 111, the second word at 150 and both words at 450. If a diagonal leaks into a neighbor, compare the top and bottom of that strip with its center. Keep the same contours across a strip when a counter opens or closes.
- Listen for the first metal stop at frame 45 and the second at 150. To move a hit, change the timing of the turn and the matching event in the [score](../examples/turn-score.mjs), then render to a new path.

The effect works when the change of viewpoint carries meaning. For a person's name, a language pair or a brand, check the chosen case and lettering with the owner. A product demo still needs a real action and its consequence.

## Run locally

Use a clean TypeScript Remotion project with `remotion`, `@remotion/cli` and `@remotion/media` at the same version. These examples were tested with 4.0.550. See [setup](project_setup.md) for a new project. Copy this skill's `examples/` directory as `src/studies/` in the target project. Leave any existing entry point intact.

Make sure the target has a `public/` directory. Run the [sound generator](../examples/score.mjs) once. It creates a **new** `public/studies/` folder with five original stereo WAVs. If you already generated the files, skip that command. It refuses to replace a folder. The four picture components can also be used independently without audio.

```bash
node src/studies/score.mjs public/studies
npx remotion studio src/studies/Studio.tsx --no-open
```

Open the local URL printed by Studio. [Studio.tsx](../examples/Studio.tsx) registers `Reply`, `Umbra`, `Offset`, `Pausecut` and `PausecutWide`. The drawn waveform is illustrative. The original glyphs, waveform and corona are programmatic. Edit their geometry in code. Fonts fall back to installed system fonts, so check line breaks on the render machine.

From a second terminal in the project, try a still or a short review range. Use fresh outputs.

```bash
npx remotion render src/studies/Studio.tsx Reply out/reply.mp4 --codec=h264 --crf=15 --image-format=png
npx remotion still src/studies/Studio.tsx Umbra out/eclipse.png --frame=164
npx remotion render src/studies/Studio.tsx Pausecut out/trim-check.mp4 --frames=45-119 --scale=0.5
```

## Recut real files

For the optional reel, supply the three matching full-length clips in `public/cuts/`. When making the showcase from scratch, create that directory and run these commands for the requested review copies. A standalone project needs no network assets after installing dependencies and Remotion's browser.

```bash
npx remotion render src/studies/Studio.tsx Umbra public/cuts/Umbra.mp4 --codec=h264 --crf=15 --image-format=png
npx remotion render src/studies/Studio.tsx Offset public/cuts/Offset.mp4 --codec=h264 --crf=15 --image-format=png
npx remotion render src/studies/Studio.tsx Pausecut public/cuts/Pausecut.mp4 --codec=h264 --crf=15 --image-format=png
npx remotion render src/studies/Recut.tsx Reel out/reel.mp4 --codec=h264 --crf=15 --image-format=png
```

The first three files are inputs to the fourth command. Keep `Recut.tsx` and `Studio.tsx` as separate entry points. The reel uses a 30 fps output timeline, including when reading the 24 fps eclipse. Its audio is original. If you replace the footage, recheck the rhythm, source times, music rights, install command and credit. The samples are demonstrations, not a mandatory structure for the next video.

## Living Pages

An independent ChatGPT Design concept, 855 frames at 30 fps. This is a fictional interface. The sequence starts inside real Yellowstone footage. A request turns the materials into a book. The listener opens a field recording, tries the phone edition, then asks for stamps. The landscape lines on the prints come from two recordings. Their color and shape are artistic choices.

1. Follow [the winter media instructions](field_studies.md#get-the-source-material) to stage the checked recordings and clips in `public/winter`. Use the Remotion project described above with a full FFmpeg installation.
2. Use Node 22.18 or later for scripts importing [erasable TypeScript](https://nodejs.org/api/typescript.html). In a project that forces CommonJS for `.ts`, run the commands from an ESM copy of the examples or use a compatible local TypeScript runner. An implicit module type may give a Node warning.
3. [Prepare the shots](../examples/pages-media.mjs), [score them](../examples/pages-sound.mjs), then render [Pages](../examples/Pages.tsx). New paths only. For a faster review, append `--scale=0.5`. Keep the checked sources, temporary frames and audio outside the skill.

```bash
node src/studies/pages-media.mjs public/winter public/pages
node src/studies/pages-sound.mjs public/pages public/pages/mix.wav
npx remotion still src/studies/Pages.tsx LivingPages out/stamps.png --frame=730
npx remotion render src/studies/Pages.tsx LivingPages out/pages.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

[Art](../examples/PagesArt.tsx) owns the cover, rose, waveform, original animal drawing and perforated paper. [Timing](../examples/PagesTime.ts) links presses to sounds. The short 30000/1001 picture extracts play one source frame per 30 fps frame. This tiny speed change is intentional for these silent illustrations. Sound comes from independent NPS recordings. Each displayed envelope gets 96 bins of root mean square amplitude, normalized per recording. The terrain is a graphic interpretation. It cannot compare absolute volume between clips.

Try replacing the freeze at the play button with a moving photograph. Does the interaction still cause a visible change? Test frames 145-176, 211-253, 319-368, 437-491, 527, 667-706, 732-735 and 854. Listen for the jump from music to the animal and back. Compare with [the cue sheet](sound_direction.md#worked-cue-sheet-for-living-pages).

## One launch film, two rendering routes

[Design](../examples/Design.tsx) runs for 1024 frames at 30 fps. The fictitious feature turns a brief into an optical poster. The [shot analysis](product_showcase.md#a-worked-revision) covers the tradeoffs. The same brief, commands, 525 solids, 121 camera positions, edited venue and score are shared between editions. Start with JavaScript.

```bash
node src/studies/turn-geometry.mjs public/turn
node src/studies/design-sound.mjs public/turn/mix.wav
npx remotion still src/studies/Print.tsx Ink out/turn.png --frame=60
npx remotion render src/studies/Design.tsx ChatGPTDesign out/turn.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

- [Geometry](../examples/turn-geometry.mjs) intersects horizontal slices through two different sets of letters. [The projected object](../examples/TurnObject.tsx) draws visible faces. Compare views 0, 60 and 120 in the [poster entry](../examples/Print.tsx).
- [The poster layout](../examples/Poster.tsx), [inputs and camera](../examples/DesignTools.tsx), [editor](../examples/Editor.tsx) and [station](../examples/Station.tsx) keep a common coordinate system. Use the illustrated station without a 3D application.
- [Timing](../examples/DesignTime.ts) drives [the score](../examples/design-sound.mjs) and moving controls. Change both the string and its keystroke times when editing copy. Both films use [these original instruments](../examples/instruments.mjs). Match the 30 fps clock and regenerate the WAV at a fresh path if timing changes.

### Optional Blender plates

Run only if the work benefits from real occlusion, enamel reflections and the lightbox environment. The [optical model](../examples/turn-studio.py) and [station set](../examples/station.py) use Blender's background mode. Tested with Blender 5.3. Run each command from the same project as above, using an empty output path. Use a fresh process with factory settings. Keep other scenes closed in that process. CPU rendering is the default. Only on a compatible NVIDIA machine, append `--optix` after the script arguments to select OptiX.

```bash
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python src/studies/turn-studio.py -- public/turn/geometry.json out/material-proof --proof
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python src/studies/turn-studio.py -- public/turn/geometry.json public/turn/optics
npx remotion render src/studies/Print.tsx Enamel out/posters --sequence --image-format=png --concurrency=1
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python src/studies/station.py -- out/posters out/station-proof --proof
blender --background --factory-startup --disable-autoexec --python-exit-code 7 --python src/studies/station.py -- out/posters public/turn/station
npx remotion render src/studies/Design.tsx ChatGPTDesignStudio out/studio.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

Inspect each `--proof` before running its full pass. Proofs contain only selected half-resolution frames. The full optical sequence expects `000.png` through `120.png`. Confirm the poster renderer produced `element-000.png` through `element-120.png` before feeding the station. The station outputs 181 frames, `000.png` through `180.png`. The last view holds for the remaining 11 frames of the closing matte. Watch the type through reflections and foreground crossings. Compare with the cheaper JS edition at the same time. If the computer struggles, keep the rendered elements and stop the costly part. See [tool choice](tool_choice.md).

## Cadence

A six-second mechanical study of three against four. [The clock](../examples/CadenceTime.ts) is shared between [the Canvas instrument](../examples/Cadence.tsx) and [the synthesizer](../examples/cadence-sound.mjs). The rendered device is an original illustration. The pins, bearings, plunger and light share a contact calculation. No stock images or samples are needed.

```bash
node src/studies/cadence-sound.mjs public/cadence.wav
npx remotion render src/studies/Cadence.tsx Cadence out/cadence.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
ffmpeg -nostdin -n -i out/cadence.mp4 -i public/cadence.wav -map 0:v:0 -map 1:a:0 -c:v copy -af volume=-1.5dB -c:a aac -b:a 256k -t 6 -movflags +faststart out/loop.mp4
```

The first encode in the test had 16 ms of extra audio. The last command keeps the picture, encodes the original WAV at a lower level and limits the file to six seconds. [Probe the result](ffmpeg_export_pipeline.md) and check both stream durations.

Use Node 22.18+ for the generator. At 30 fps, the left wheel strikes at frames 0, 60 and 120. The right strikes at 0, 45, 90 and 135. Frame 180 has the same state as zero. Leave it out of the file. The 48 kHz score has 288,000 samples per channel with the tails folded back into the start. For a seamless installation, use the PCM source with a frame-accurate player. Verify the join in the actual delivery player as compressed audio and restarts can add padding.

Look closely at frames 55-66. The first pass let a spring overlap a pin. The revised tip moves inward when their separation reaches the combined radii. Test clearance between frames, listen for the downbeat and compare frames 179, 0 and 1. Use the same test for footprints, handles and tools in a character shot.

## Shoal

Follow one gold fish as the camera pulls back. A school gathers into a whale, and the little fish becomes its eye. When the whale breaks apart, the fish gives the viewer someone to follow home.

[Sea](../examples/Sea.tsx) registers `Shoal` for preview with sound and `ShoalPicture` for picture alone. Use Node 22.18+ for the [synthesized score](../examples/shoal-sound.mjs). From the target project, use fresh paths in `public/` and `out/`. The final command pairs the silent render with the WAV.

```bash
node src/studies/shoal-sound.mjs public/shoal.wav
npx remotion render src/studies/Sea.tsx ShoalPicture out/sea-silent.mp4 --muted --image-format=png --concurrency=1 --codec=h264 --crf=15 --x264-preset=veryfast
ffmpeg -nostdin -n -i out/sea-silent.mp4 -i public/shoal.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -af volume=-2dB -t 13 -movflags +faststart out/shoal.mp4
```

Check for 312 frames at 24 fps, 1920x804. In [the drawing code](../examples/Shoal.ts), the fish follows the projected eye from frames 84 through 170. Step through the approach with sound muted. If the fish seems to vanish and a new light appears, slow its approach or ease the change in size. The call begins at frame 59, ahead of the reveal. A ping meets the flash at 93.

Try hiding the lead fish during frames 170-233. Does the return still make sense? Restore it and inspect the turns near 174 and 225 for a jump in heading. Play frames 310, 311, 0 and 1 in sequence to catch a hitch or a cut-off echo.

## Three studies at 30 fps

Use Node 22.18+ and the [local setup](#run-locally) with fresh paths in `out/` and `public/`. Each entry below renders at 1920x1080. The commands use the composition with sound.

### ECHO

Save a square black-and-white cover photograph you have rights to use as `public/echo.png`. The proof uses a separately supplied portrait of a fictional singer. Generate [the record](../examples/groove.mjs) first. [The mix](../examples/press-sound.mjs) also writes 432 amplitude values for [the cover](../examples/PressArt.ts). Even [the silent picture](../examples/Press.tsx) needs that JSON.

```bash
node src/studies/groove.mjs out/groove.wav
node src/studies/press-sound.mjs out/groove.wav public/echo.wav public/echo.json
npx remotion render src/studies/Press.tsx Echo out/echo.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1
```

Check [the animation](../examples/PressMotion.ts) against [the cues](../examples/PressTime.ts). The play button clicks at frame 315. Listen for a second, distinct impact when the needle lands at 360.

### Push/Pull

[The lettering](../examples/TypeAct.tsx) and [percussion](../examples/type-beats.mjs) share a 15-frame beat. Mute the film from frames 105 through 165. Can you see how the fold changes PUSH into PULL before the stretch begins?

```bash
node src/studies/type-beats.mjs public/type-beats.wav
npx remotion render src/studies/TypeAct.tsx TypeAct out/type.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1
```

### 500 Seconds

Light takes [about 8 minutes 20 seconds](https://spaceplace.nasa.gov/all-about-the-sun/en/) to reach Earth from the Sun. Each of the [500 tiles](../examples/LightTime.ts) stands for one second. Keep the clock tied to the light. [Erupting plasma travels much more slowly](https://science.nasa.gov/sun/solar-storms-and-flares/).

Save the six original NASA downloads in `solar-source/` under the linked names. Retain the source credits and [check reuse terms](https://science.nasa.gov/svs/svs-faq/).

| NASA source | Save each MP4 as |
| --- | --- |
| [SDO extreme ultraviolet time-lapses](https://svs.gsfc.nasa.gov/14126/) | [rise.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014100/a014126/Wispy_pull_out_mkVI_HSO.mp4), [plume.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014100/a014126/New_Trebuchet_mkII.mp4), [coil.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014100/a014126/October_flares_171-Screen_C-sharp_and_dark.mp4), [arc.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a014100/a014126/4038_Solar_Ballet_CU_mk_II.mp4) |
| [Earth visualization by Kel Elkins](https://svs.gsfc.nasa.gov/5570/) | [earth.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a005500/a005570/Earth_wAtmos_spin_02_1080p60.mp4) |
| [ISS Expedition 28 sunrise](https://svs.gsfc.nasa.gov/30180/) | [dawn.mp4](https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a030100/a030180/iss028_nighttime_20110819_720p.mp4) |

With FFmpeg and ffprobe on PATH, [the extractor](../examples/light-media.mjs) verifies each original's size, SHA-256 and video format before creating `public/light/`. If a check fails, compare the download with the linked original. [The composition](../examples/Light.tsx) uses 996 JPEGs. Leave frames 0480-0827 for the [animated clock](../examples/LightArt.ts) and 1344-1439 for credits. [The score](../examples/light-score.mjs) supplies all sound.

```bash
node src/studies/light-media.mjs solar-source public/light
node src/studies/light-score.mjs public/light.wav
npx remotion render src/studies/Light.tsx LightTransit out/light.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1
```

Step across frames 959 and 960. The 25 by 20 grid should resolve into one continuous view of Earth. Check the coastlines for seams or a sudden change in scale.

### Join picture and sound separately

For a silent pass, replace the composition ID, add `--muted` and choose a fresh picture filename. Copy the video and encode the matching WAV to AAC. Set `-t` to the picture length.

| Silent ID | WAV | Frames | Limit |
| --- | --- | ---: | --- |
| `EchoPicture` | `public/echo.wav` | 720 | `-t 24` |
| `TypePicture` | `public/type-beats.wav` | 540 | `-t 18` |
| `LightPicture` | `public/light.wav` | 1440 | `-t 48` |

```bash
npx remotion render src/studies/Light.tsx LightPicture out/light-silent.mp4 --muted --codec=h264 --crf=15 --image-format=png --concurrency=1
ffmpeg -nostdin -n -i out/light-silent.mp4 -i public/light.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -t 48 -movflags +faststart out/light-joined.mp4
```

[Probe both stream durations](ffmpeg_export_pipeline.md) and listen through the last cut. A short WAV can end early even with `-t`.

## Teaching films

Both studies use [the local setup](#run-locally), fresh paths in `public/` and `out/`, and a 1920x1080 canvas at 30 fps. Use [the teaching guide](teach_with_motion.md) to plan the prediction, the reveal and the check.

### What Can Zero Tell Us?

[Zero.tsx](../examples/Zero.tsx) runs for 104 seconds, 3,120 frames. [ZeroTime.ts](../examples/ZeroTime.ts) sets 13 chapter starts and checks the data. [ZeroArt.ts](../examples/ZeroArt.ts) draws the plot, clock and captions. Recheck dated research claims before a new release.

Use Python 3.10+ with mpmath for [the graph samples](../examples/zero-data.py). Generate the [original 48 kHz stereo score](../examples/zero-score.mjs) once.

```bash
python src/studies/zero-data.py public/zeros.json
node src/studies/zero-score.mjs out/score.wav
```

Choose one sound route. The [26-line course script](../examples/zero-cues.txt) is JSON in a text file. Its times are in seconds. The composition reads a separate `public/zero-cues.json` with frame numbers and exclusive ends. Even the silent `ZeroPicture` needs both JSON files.

**Music and captions.** Copy `out/score.wav` to `public/zero.wav`. Run this from the project root to divide each line's time equally at any `|` mark. Check reading time after the split.

```bash
node -e "
const fs = require('node:fs')
const lines = JSON.parse(fs.readFileSync('src/studies/zero-cues.txt', 'utf8'))
const cues = lines.flatMap(([start, end, line]) => {
  const parts = line.split('|')
  const frame = i => Math.round(30 * (start + (end - start) * i / parts.length))
  return parts.map((text, i) => ({from: frame(i), to: frame(i + 1), text}))
})
fs.writeFileSync('public/zero-cues.json', JSON.stringify(cues), {flag:'wx'})
"
```

**Optional narration.** Supply cleared takes as `voices/0.wav` through `voices/25.wav` in script order. Record a pause at each `|`. A newline sets a caption break within one screen. The [mixer](../examples/zero-mix.py) needs NumPy, SciPy, SoundFile and FFmpeg on PATH. Use a new destination directory.

```bash
python src/studies/zero-mix.py src/studies/zero-cues.txt voices out/score.wav out/spoken
```

Copy `zero.wav` and `zero-cues.json` from `out/spoken/` into `public/`. The stereo mix and separate mono `zero-voice.wav` are 48 kHz WAVs. Keep the SRT and VTT for versions that need sidecars.

Render either route with visible captions.

```bash
npx remotion render src/studies/Zero.tsx WhatZeroTellsUs out/zero.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

### The Hidden Square

[HiddenSquare.tsx](../examples/HiddenSquare.tsx) runs for 44 seconds, 1,320 frames. [CubeMap.ts](../examples/CubeMap.ts) assigns each block a source position and a destination. [CubeArt.ts](../examples/CubeArt.ts) moves it between them. The [original score](../examples/cube-sound.mjs) uses [synthesized instruments](../examples/instruments.mjs) to make a 48 kHz stereo WAV. No speech or recordings are needed.

```bash
node src/studies/cube-sound.mjs public/cubes.wav
npx remotion render src/studies/HiddenSquare.tsx HiddenSquare out/hidden-square.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

For picture alone, use `HiddenPicture` with `--muted`. At frame 600, count 15 cells on one edge. At 1020, look for five separate layers. Follow them back into a cube by frame 1126. If you change the flight times, adjust the landing taps in the score too.

### A Music Box for Riemann

This 36-second film follows one physical event into a graph. Each pin lifts a steel finger and releases it on the first sample of a note. Seven strikes at seconds 3 through 9 return twelve seconds later as seven encounters with zero. The heights are measured data. The tempo and pitches are musical choices. Reuse this approach when sound can teach the viewer which event to watch.

Use the same `public/zeros.json` as the narrated film. Save [the first 1,024 positive heights](https://www.lmfdb.org/zeros/zeta/list?N=1&limit=1024) from [LMFDB](https://www.lmfdb.org/zeros/zeta/) as `heights.txt`. Keep its two columns and row numbers. [The converter](../examples/music-heights.mjs) checks count, order, numbering and endpoints. It does not contact the site.

```bash
node src/studies/music-heights.mjs heights.txt public/music-heights.json
node src/studies/music-box-score.mjs public/box.wav
npx remotion render src/studies/MusicBox.tsx MusicBox out/music-box.mp4 --codec=h264 --crf=15 --image-format=png --concurrency=1 --audio-bitrate=256k
```

[The camera and instrument](../examples/Instrument.ts) return screen coordinates for each contact. [The drawing code](../examples/MusicBoxArt.ts) places the reflections, plots the complex trace against height and opens the dial. The fine filaments have decorative width. The center follows the sampled values. At the pullback the axis changes to the input plane. One dot represents one positive height, including the first seven. In the plot the zero positions are unevenly spaced. A list of examples illustrates the Riemann hypothesis and cannot by itself establish a statement about every nontrivial zero.

Check the [composition](../examples/MusicBox.tsx) at frames 89, 90 and 91. The first attack in the [score](../examples/music-box-score.mjs) belongs at sample 144000. Check the first plotted return at frame 450. If the instrument feels weightless, check lift direction, contact, flex, shadow and decay before increasing the glow. The picture-only composition is `MusicBoxPicture`.
