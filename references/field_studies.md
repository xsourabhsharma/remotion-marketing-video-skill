# Three edits with real footage

Use these to study selection and timing. Start from what the camera caught. A cut that completely changes the destination may also need a new point of view.

| Edit | What the viewer follows | Timing choice | Review |
| --- | --- | --- | --- |
| **Two breaths** | A bison pushes through snow. Mist, a river and steam answer the movement. | 893 frames, 1280x536. Seven shots. A second ambience begins before the first view of steam. | Play frames 360-525. The animal and landscape are an editorial association. Avoid implying one caused the other. |
| **Where is the grass?** | A question, a muscle, an action. All three cuts stay with the animal. | 394 frames, 720x1280. Select a new crop for each shot. Make room above the head for text. | Watch frames 101/102, 226/227 and the head lifting near the end. Check the claim against [NPS bison ecology](https://www.nps.gov/features/yell/ofvec/exhibits/ecology/wildlife/bison.htm) and [winter behavior](https://www.nps.gov/yell/learn/nature/winter-ecology.htm). |
| **Survey** | USGS scientist Mike Poland explains why two surveys differed. | 800 frames, 1920x1080. Two excerpts, original voice. Audio changes at frame 242, picture at 251. | Listen across the gap. Check the two shots, all 12 captions and the final number. Keep the comparison's dates and location in context. |

Rates are 30000/1001. Frame ranges below start at zero and exclude the end. The edits use [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) for a small source-based job. For a Remotion project, use the same source ranges, measured timing and independent audio offsets. For a designed product using the same material, see [Living Pages](examples.md#living-pages).

## Get the source material

The [media list](../examples/field-media.mjs) names the files, byte counts, SHA-256 checksums and original download paths. Use the [Yellowstone video library](https://www.nps.gov/yell/learn/photosmultimedia/videolibrary.htm) and [sound library](https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm) or the [USGS source film](https://www.usgs.gov/media/videos/story-yellowstones-ups-and-downs). These are public-domain U.S. government source works. Retain the agency credit, check each record for third-party rights, and avoid suggesting endorsement. Both winter edits use separate field recordings. They are illustrative sound edits. The survey uses the source audio.

Use Node 22.18+ and a full FFmpeg build on PATH with H.264, AAC, libass, gradients and subtitles. The text studies use Georgia and Arial. Check substitutes on your machine. Run these commands from a **separate target project** with existing `public` and `out` folders. Replace `PATH_TO_SKILL` with the location of this whole skill. Keep the directory structure so [the editor](../examples/field-edit.mjs) can import the [caption mapper](../scripts/retime-captions.mjs) and [EDL writer](../scripts/cut-list.mjs).

For files already on disk, stage a checked local copy. Use a filesystem supporting hard links. Each output directory must be new.

```bash
node "PATH_TO_SKILL/examples/field-media.mjs" winter "path/to/nps-files" public/winter
node "PATH_TO_SKILL/examples/field-media.mjs" survey "path/to/usgs-files" public/survey
```

Alternatively, if network access is wanted, substitute `--download` for the source folder. Fetch only the set you need. The winter set is about 56 MB and the survey film about 233 MB. The downloader rejects redirects, oversized streams and changed hashes. If the original release changes, check its identity and adjust the edit against that release. Never reuse a partial directory as a checked set.

```bash
node "PATH_TO_SKILL/examples/field-media.mjs" winter --download public/winter
node "PATH_TO_SKILL/examples/field-media.mjs" survey --download public/survey
```

## Make a cut

```bash
node "PATH_TO_SKILL/examples/field-edit.mjs" breaths public/winter out/wide
node "PATH_TO_SKILL/examples/field-edit.mjs" snow public/winter out/portrait
node "PATH_TO_SKILL/examples/field-edit.mjs" survey public/survey out/interview
```

The first two commands write `Breaths.mp4` or `Snow.mp4`, the shot and sound decisions as JSON and the type as ASS. For a new portrait adaptation, choose the subject's action first and make fresh crop decisions. The source width of a portrait crop here is only 406 pixels. Raising the output dimensions does not recover detail.

The third command writes `Survey.mp4` with a selectable English subtitle track, `Survey.srt`, `Survey.vtt`, `Survey.edl` and `Survey.json`. The text follows the actual audio edit. The picture-only EDL uses non-drop frame labels and source timecode starting at zero. This file needs a separate mix, captions and an import check in the intended editor. See [handoff](tool_choice.md#editor-exchange).

| Source range | Program range | Reason |
| --- | --- | --- |
| Picture [1181,1432) | [0,251) | Stay on the benchmark for the first words of the next thought. |
| Sound [1181,1423) | [0,242) | Leave once the first sentence is complete. |
| Picture [1932,2481) | [251,800) | Arrive nine frames after the new audio begins. |
| Sound [1923,2481) | [242,800) | Keep the date, the point of the anecdote and the original number. |

Check against the [USGS benchmark records](https://pubs.usgs.gov/pp/1788/pp1788_benchmarks/index.html) before writing any additional titles. The reported change concerns a particular comparison over decades. It cannot be applied to the entire park or presented as a current annual rate. If a client needs every qualification, lengthen the cut or include the relevant context. Never close a gap by fabricating a quotation.

Review the decoded files with [the sampler](../scripts/review-video.mjs), listen through the edits, and open the subtitle track on a player that supports it. Do not burn in a second copy by accident.
