# Remotion Video Skill

Make a title from two words, recut an interview without losing a sentence, or find the frame where a transition breaks. Give your coding agent a brief, a clip or a Remotion project.

**[Watch the 26-second reel with sound](https://xsourabhsharma.github.io/remotion-marketing-video-skill/)** · [Open the MP4](https://xsourabhsharma.github.io/remotion-marketing-video-skill/films/reel.mp4) · [Captions](https://xsourabhsharma.github.io/remotion-marketing-video-skill/captions/reel.vtt)

[![A record spins, a shadow shelters a bird, and a school of fish forms a whale.](https://raw.githubusercontent.com/xsourabhsharma/remotion-marketing-video-skill/gh-pages/preview.gif)](https://xsourabhsharma.github.io/remotion-marketing-video-skill/)

[Watch all 19 films](https://xsourabhsharma.github.io/remotion-marketing-video-skill/) · [ChatGPT Design in Blender](https://xsourabhsharma.github.io/remotion-marketing-video-skill/?film=design-blender) · [JavaScript version](https://xsourabhsharma.github.io/remotion-marketing-video-skill/?film=design-js) · [My AI/ML intro](https://xsourabhsharma.github.io/remotion-marketing-video-skill/?film=sourabh) · [My name in two views](https://xsourabhsharma.github.io/remotion-marketing-video-skill/?film=name-turn)

Both ChatGPT Design films are unofficial concepts. Pick a film to watch with captions, download its MP4 or open the guide behind the shot.

## Install

```bash
npx skills add xsourabhsharma/remotion-marketing-video-skill
```

Use the name `remotion-marketing-video` in your prompt. Add `-a codex` or `-a claude-code` to the install command to choose an agent. Run `npx skills list` to find the installed folder. [View on skills.sh](https://skills.sh/xsourabhsharma/remotion-marketing-video-skill)

The films live on a separate branch. For a small local checkout with just the skill, clone only `master`.

```bash
git clone --depth 1 --single-branch --branch master https://github.com/xsourabhsharma/remotion-marketing-video-skill.git remotion-marketing-video
```

For a manual install, put this folder under your agent's skills directory as `remotion-marketing-video/`. Keep [SKILL.md](SKILL.md), the guides, examples and scripts together.

## Try a shot

**One object, two words.** In [Open Late](references/word-turn.svg), a stack of orange strips turns to reveal a second word on its blue edges. [Watch the 16-second film](https://xsourabhsharma.github.io/remotion-marketing-video-skill/?film=word-turn) · [How the shot works](references/examples.md#two-words-one-sculpture)

Paste this into your agent from a [Remotion project](references/project_setup.md).

> Use remotion-marketing-video to make OPEN turn into LATE. Render a vertical draft with sound. Keep both words readable on my phone. Give me the MP4 and editable source in a new folder.

Or run the same example yourself. Replace `SKILL` with the installed folder path.

```bash
node "SKILL/scripts/word-turn.mjs" OPEN LATE "shop sign" --format=vertical --draft
```

Open `shop sign/film.mp4`. Pause at **1.5 seconds** for OPEN and **5 seconds** for LATE. Listen for the two metal stops. Try DAY and NIGHT with a different folder name.

- **With Node alone**, replace `--draft` with `--prepare` to get the source, props and original score.
- **For the MP4**, use Node 22.18+, a React project with matching local Remotion packages, FFmpeg and FFprobe. The [setup and sizes](references/examples.md#two-words-one-sculpture) cover wide, vertical, square and 4:5. The browser may download on first render.
- **For a custom title**, use two different words of up to ten English letters or digits each. For accented names or other scripts, [draw the letterforms](references/physical_typography.md) to preserve their spelling.

## Already have a cut?

**Fix subtitles after a speed change.** A line starts at 0.6 seconds and ends at 1.6. Double the speed after the first second. The line should now end at 1.3 seconds and stay in one piece.

Save this as `edit.json` next to your numbered, plain-text `interview.srt`. This example keeps just the first two seconds of the source.

```json
{
  "fps": 30,
  "cuts": [
    {"fromFrame": 0, "durationInFrames": 30, "sourceInMs": 0},
    {"fromFrame": 30, "durationInFrames": 15, "sourceInMs": 1000, "playbackRate": 2}
  ]
}
```

```bash
node "SKILL/scripts/retime-captions.mjs" edit.json "new captions" --srt=interview.srt
```

This runs with Node alone. Open `new captions/review.json` to find phrases cut short. The folder also contains SRT, WebVTT and Remotion cues. [Map a longer interview](references/audio.md#move-phrases-with-a-recut)

**Check a finished video.** With FFmpeg and FFprobe installed, pick three moments in a clip longer than 12 seconds. Use fresh output names.

```bash
node "SKILL/scripts/review-video.mjs" "clip.mp4" review-frames 0 3 12
node "SKILL/scripts/audit-export.mjs" "clip.mp4" audit.json --audio=required
```

Compare the numbered frames with the [timing and audio report](references/ffmpeg_export_pipeline.md). A held title can trigger a freeze detector. Watch that moment before cutting it.

## Pick a technique

- **Product demos.** In [Pausecut](examples/PauseCut.tsx), two peaks stay in view as the gap between them closes. [Plan a demo around a real action](references/product_showcase.md).
- **Motion and music.** [Echo](examples/Press.tsx) builds a record player from a sleeve. Its waveform comes from the [score](examples/press-sound.mjs). [Cadence](examples/Cadence.tsx) turns two gears into a rhythm.
- **Illustration and type.** Follow the little yellow fish in [Shoal](examples/Shoal.ts) as the school forms a whale. Split [Offset](examples/Offset.tsx) into three printing plates or [fold a word](references/physical_typography.md) back on itself.
- **Explainers.** [The Hidden Square](examples/HiddenSquare.tsx) takes five cubes apart and rearranges 225 blocks. [500 Seconds](examples/LightArt.ts) makes the distance from the Sun to Earth into a clock. [Two films about zeros](references/examples.md#teaching-films) connect music, a graph and a spoken explanation.
- **3D.** Build a station poster that changes when you walk past. Compare the [JavaScript and Blender versions](references/examples.md#one-launch-film-two-rendering-routes).
- **Footage and interviews.** [Three field edits](references/field_studies.md) cover a speaker's qualification, a quiet wildlife sequence and a vertical recut with a different story.

[Browse the studies and render instructions](references/examples.md). Each lists its inputs. Some need footage, an illustration or a recording. The package contains source and guides. Finished films, music recordings, dependencies and model weights stay outside it.

## Give the agent a brief

> Make a 12-second museum short about a watch repairer closing his shop. We have the key turn, room tone and a clock tick. Let the audience discover one detail on a second viewing. Plan only.

> Cut this interview to 45 seconds. Keep the sentence where she explains the exception. Let her voice continue under the cutaways. Give me a vertical review copy, subtitles and source timecodes.

> I like the camera move at 0:15 in this clip. Use that change of scale to reveal the error in my spreadsheet. Work from my screenshots and keep the figures exact.

The agent can [break down a reference](references/reference_direction.md), [plan the edit](references/story_editing.md) or [compare two cuts](references/creative_review.md). A text-only model can make a shot list. Reviewing media and rendering require an agent with access to those tools. Blender is optional.

## Check a contribution

Run the full suite with Node 22.18 or later so tests can import the TypeScript timing modules. The PowerShell entry point calls the same validator.

```bash
node scripts/validate-skill.mjs
node --test
```

For the code examples, supply a trusted TypeScript Remotion project with React types, `remotion`, `@remotion/media`, `@remotion/transitions` and `@remotion/captions` installed. The checker compiles the guides and examples together in memory. It leaves the project unchanged.

```bash
node scripts/check-examples.mjs "path/to/remotion-project"
```

Keep one root skill and link each new guide from it. Use the [behavior checks](tests/briefs.md) to test a change on a different subject. Add a demonstration when it teaches a decision the existing examples cannot. Keep user media, dependencies, local paths and credentials out of the repository.

[MIT license](LICENSE) for the skill. The software and media used in a video retain their own licenses.
