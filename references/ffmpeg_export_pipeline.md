# Render, export and verify

## Match the destination

Confirm duration, dimensions, fps, codec, color, loudness, captions and delivery path from the request. Inspect the source before changing frame rate. These are working choices. Verify current upload limits or broadcast specs with the destination when they matter.

| Delivery | Starting point | Specific check |
| --- | --- | --- |
| Web or standard video | 1920x1080, H.264 MP4, yuv420p, AAC when audible | Preserve cadence, sensible bitrate and text detail. |
| Vertical or feed | 1080x1920, 1080x1350 or 1080x1080 | Recompose, inspect the app overlay and check text on a phone. |
| Transparent graphics | Alpha-capable codec and pixel format supported by the receiving editor | Composite over light and dark. Check edges, premultiplication and alpha. |
| Further editing | An agreed intermediate codec, original cadence and separate sound if requested | Open the file in the target editor and check timecode, channel layout and color. |
| Loop, GIF or sticker | Short exact period, dimensions and byte limit from the destination | Check the seam, banding, transparency and file size. GIF has no audio. |

Use a fresh local output. Follow the [review and approval instructions](preview_approval_loop.md) for a final master. Use a JSON props file such as `--props=./props.json` if required, consistently through review and export.

```bash
npx remotion render src/index.ts ProductVideo out/master-v1.mp4 --codec=h264 --pixel-format=yuv420p
npx remotion ffprobe -v error -show_streams -show_format -of json out/master-v1.mp4
```

Use the real entry point and ID. When the project does not use Remotion, keep the existing workflow. A simple remux or extraction seldom needs a new composition.

## Local FFmpeg recipes

Use a full FFmpeg build for these commands. Check stream mapping before use. For an SDR input, the trim below makes a separate 15-second copy starting 12 seconds in, retaining the first audio track if present. Converting to 8-bit yuv420p alone does not turn HDR into SDR. For PQ or HLG footage agree on a color-managed transform and check highlights, shadows, gamut and output tags in a suitable viewer. For accurate visual starts, transcode or trim in the timeline. Stream copy may preserve frames from an earlier keyframe.

```bash
ffmpeg -nostdin -n -ss 12 -i source.mp4 -t 15 -map 0:v:0 -map "0:a:0?" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac cut.mp4
ffmpeg -nostdin -n -i source.mp4 -map 0:a:0 -vn -ac 1 -ar 16000 dialogue.wav
```

For a web copy of compatible H.264/AAC streams, relocating metadata avoids another generation of compression. This example selects the primary video and optional first audio. Map other requested tracks explicitly.

```bash
ffmpeg -nostdin -n -i out/master-v1.mp4 -map 0:v:0 -map "0:a:0?" -c copy -movflags +faststart out/web-v1.mp4
```

## Audit a local export

Run [audit-export.mjs](../scripts/audit-export.mjs) from the skill directory with Node, FFmpeg and FFprobe on PATH. Replace the paths with your files. Choose a new JSON filename in an existing folder for every run. The script reads a local video, decodes the first picture stream excluding cover art, and measures the first audio track by default.

```bash
node scripts/audit-export.mjs "out/Final cut.mp4" "out/Final cut-check.json" --size=1920x1080 --rate=30000/1001 --frames=800 --audio=required --track=0 --peak=-1.5 --subs=none
node scripts/audit-export.mjs out/loop.webm out/loop-check.json --audio=none
```

Omit all flags for an inventory and decode. Add only the delivery requirements you know.

- `--size` checks coded pixels before rotation. `--rate` compares the average rate using an integer or fraction. For 29.97 NTSC use `30000/1001`. Inspect presentation timestamps separately for variable cadence. `--frames` checks the decoded count.
- `--audio=required` and `--subs=required` each require at least one embedded track of that type. Burned-in captions and sidecar files do not count. Use `none` to forbid the corresponding track. For an audio-free file omit `--track` and `--peak`.
- `--track=1` selects the second audio track. The report's `audioIndex` is its stream index in the container. Repeat for every required mix. Compare `integratedLUFS` with your delivery target.
- `--peak` sets a ceiling in dBTP. A missing measurement or a higher reading fails the check. Within 0.05 dB of the ceiling, the script tries an audio-only pass using [FFmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) to read `input_tp`. It discards the processed audio. `peakStepDb` records the reporting increment, 0.01 dB for this pass or 0.1 dB for the original meter. If the ceiling falls within half a step of the reading, leave more headroom or verify with a finer meter, even on exit 0.

| Exit | What to do |
| --- | --- |
| 0 | No requested mismatch was measured. Review `notices` for issues such as timing offsets, borderline peaks, differing rate fields, rotation, HDR or quiet audio. |
| 2 | Read `errors` in the saved report. If you requested 800 frames and decoded 799, check the last frame and render range. A discrepancy with the declared count alone is a notice. |
| 1 | The audit failed to complete. Read stderr. Check arguments, paths, supported container, FFmpeg filters and file integrity before retrying. |

Timing notices compare the selected audio with picture when stream timestamps and durations are available. Differences over 80 ms are signed. For example, `start +400 ms, end +400 ms` means the audio starts and finishes 0.4 s later. Check a shared action or consonant near each end before shifting a track.

Read `events` as start or end markers in seconds. The [FFmpeg filters](https://ffmpeg.org/ffmpeg-filters.html) flag black intervals from 0.01 s, near-still pictures from 1 s and audio below the -50 dB threshold for at least 0.6 s. The report keeps up to 500 edges. Check `omittedEdges` before pairing starts and ends by kind. A freeze that lasts through the final frame may have only a start. Play across each suspect boundary. A held photograph or a deliberate rest can be correct. Detector events alone leave the exit code unchanged.

## Check the encoded file

1. Probe the actual file. Compare width, height, orientation, codec, pixel format, frame count, frame rate, duration, color, audio sample rate, channels, languages, subtitles and file size against the brief. For a constant frame rate video, compare decoded frames with the composition duration. Container durations can include audio padding.
2. Decode the full result. A successful encode alone cannot establish that all frames are usable. Check any errors or missing streams.
3. View representative frames using [the sampler](../scripts/review-video.mjs). Inspect cut boundaries, fades, intentional holds and the last readable frame at full size. A contact sheet can miss a single black frame.
4. Play the actual output at normal speed when possible. Listen for drift, clipping, missing dialogue or effects, and tails cut short. Measure each requested mix using [the mixing guide](audio_mixing_pipeline.md). Do not fail an intentionally silent film for missing audio.
5. If a fault is found, localize it by time, fix the source, render the affected range and recheck the new version. Report what you actually inspected.

```bash
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames,avg_frame_rate,width,height,pix_fmt -of json out/master-v1.mp4
ffmpeg -nostdin -v error -xerror -i out/master-v1.mp4 -map 0:v:0 -map "0:a?" -f null -
ffmpeg -nostdin -hide_banner -nostats -i out/master-v1.mp4 -vf "blackdetect=d=0.08,freezedetect=n=-60dB:d=1" -an -f null -
```

Detector reports are review candidates. A black title or held photograph can be intentional. Keep source masters, review files, captions and delivery variants distinguishable.
