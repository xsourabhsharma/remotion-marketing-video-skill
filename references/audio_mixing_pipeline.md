# Mix for the actual destination

Work from clean sources in the target project. Keep spoken content, room tone, music and effects adjustable. If silence is intentional, do not add a token audio track unless the delivery format requires one.

## Make space for the important sound

1. Listen to speech with music muted. Fix bad joins, mismatched channels and distracting noise. Leave useful breaths and natural room sound.
2. Choose the lead sound for each beat. Let a small real sound carry a close-up. Reserve a large accent for a moment that changes the picture.
3. Set the music under the voice. Ramp it down before speech and release it after the last syllable. Hold through short gaps. For multiple voice ranges, take the minimum gain across them instead of multiplying several reductions.
4. Check the result quietly, in mono and with headphones where possible. Listen for low-end masking and phase loss. Verify the encoded output because its peaks can differ from the source.

The following example expects voice ranges in frames of a bed starting at zero. If you move or trim the bed, map the callback frame to the same clock as the ranges first. The volume values are starting gains, not loudness readings.

```tsx file=MusicBed.tsx
import {Audio} from "@remotion/media";
import {interpolate, staticFile, useVideoConfig} from "remotion";

type Speech = {start: number; end: number};

export const MusicBed = ({speech}: {speech: readonly Speech[]}) => {
  const {fps} = useVideoConfig();
  const gain = (frame: number) => speech.reduce((level, {start, end}) => {
    if (end <= start) throw new Error("A voice range must have positive duration.");
    const value = interpolate(frame, [start - 0.18 * fps, start, end, end + 0.45 * fps],
      [0.24, 0.085, 0.085, 0.24], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
    return Math.min(level, value);
  }, 0.24);
  return <Audio name="Music" src={staticFile("audio/music.wav")} volume={gain} />;
};
```

## A sound embedded in room tone

A field recording includes a clock ticking. Keep it intact. Find the first clear tick on the waveform and listen for the transient. If it lands at source 2.36 s, the clip starts at program frame 96, the source trim is 1.00 s and playback is 1x, the nearest visual accent at 24 fps is frame 96 + round((2.36 - 1.00) * 24) = 129. In a child starting at 96 use local frame 33. Step from 128 to 130, then play at speed. Mark later ticks from the recording if it drifts. A gain change affects the room too. Do not layer a second tick by accident.

## Measure

Use a full FFmpeg build with the filters below. Check `ffmpeg -filters` if a filter is missing. Inspect an encoded video with an audio track.

```bash
ffmpeg -hide_banner -nostats -i out/review.mp4 -map 0:a:0 -af ebur128=peak=true -f null -
```

Note integrated LUFS, true peak and stream layout. For a web narration without a delivery spec, try around -16 LUFS integrated with peak headroom such as -1.5 dBTP. Use the destination's own spec when given. A dramatic score or quiet scene may need a different target. Check intelligibility and dynamics instead of forcing every track to the same level.

For a quick single-pass listening copy of a standalone mix, change the file names to fresh paths. For precise delivery, measure with `loudnorm` JSON first and feed the measured values into its second pass. Recheck the result.

```bash
ffmpeg -n -i mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -ar 48000 mix-review.wav
```

For a replacement track on a locked picture, probe lengths first. A mismatch needs an explicit edit or pad decision. Map only the desired tracks and verify captions or other languages have not been lost. Avoid `-shortest` if it would truncate the picture.
