# Source map

Read the page that resolves the current decision. Verify the version in the target project first. A studio example is a creative reference, not a technical requirement.

## Implementation

| Question | Primary reference |
| --- | --- |
| How do I create or inspect a project? | [Getting started](https://www.remotion.dev/docs/), [versions](https://www.remotion.dev/docs/cli/versions), [adding packages](https://www.remotion.dev/docs/cli/add) |
| What clock am I on? | [Timing and trimming](https://www.remotion.dev/docs/timing), [local frames](https://www.remotion.dev/docs/use-current-frame), [Sequence](https://www.remotion.dev/docs/sequence), [transition duration](https://www.remotion.dev/docs/transitions/transitionseries) |
| What should be calculated from input? | [Dynamic metadata](https://www.remotion.dev/docs/calculate-metadata), [staticFile](https://www.remotion.dev/docs/staticfile) |
| How should I place media and captions? | [Video](https://www.remotion.dev/docs/media/video), [Audio](https://www.remotion.dev/docs/media/audio), [Caption](https://www.remotion.dev/docs/captions/caption), [optional faster-whisper](https://github.com/SYSTRAN/faster-whisper) |
| How do I check the result? | [Studio](https://www.remotion.dev/docs/cli/studio), [still](https://www.remotion.dev/docs/cli/still), [render](https://www.remotion.dev/docs/cli/render), [transparent outputs](https://www.remotion.dev/docs/transparent-videos), [ffprobe](https://www.remotion.dev/docs/cli/ffprobe) |
| Is this a precise trim or a stream copy? | [FFmpeg seeking and stream selection](https://ffmpeg.org/ffmpeg.html), [filters including ebur128 and loudnorm](https://ffmpeg.org/ffmpeg-filters.html) |
| What does the destination require? | [YouTube encoding](https://support.google.com/youtube/answer/1722171), [Shorts](https://support.google.com/youtube/answer/15424877), [LinkedIn ads](https://www.linkedin.com/help/linkedin/answer/a424737) |

## Creative and editorial practice

- [Reference notes](reference_direction.md) record the shots studied on X, Pinterest and YouTube, with timestamps and original applications.
- [Ordinary Folk](https://www.ordinaryfolk.co/process) discusses the path from script to animatic and sound. [DIA](https://www.dia.studio/about) explores typography as a moving identity. Compare their approaches when deciding what should stay consistent in a series.
- [Motionographer's F5 process interview](https://motionographer.com/2015/05/04/process-making-the-f5-opening-titles-with-block-tackle/) offers a music-led approach. [Frame.io on silence](https://blog.frame.io/2017/05/08/edit-with-silence/) is useful for a dialogue edit.
- [Adobe on split edits](https://www.adobe.com/my_ms/creativecloud/video/discover/j-cut-and-l-cut.html) and [StudioBinder on match cuts](https://www.studiobinder.com/blog/match-cuts-creative-transitions-examples/) distinguish sound, action and graphic connections.
- [RTDNA on editorial integrity](https://www.rtdna.org/video-and-audio-editing) addresses meaning in factual footage. [W3C's media guide](https://www.w3.org/WAI/media/av/planning/) covers planning captions, transcripts and visual descriptions.

- [Aardman's directors on wordless staging](https://www.awn.com/animationworld/aardman-baaack-cinemas-shaun-sheep-movie) describe testing which actions are understandable without speech. Compare the reaction with and without a line.
- [The editors of a racing film](https://blog.frame.io/2023/09/07/the-rough-cut-editing-gran-turismo/) discuss compressing a race while preserving clarity. For documentary assembly compare [a radio cut](https://blog.frame.io/2023/10/16/premiere-pro-text-based-editing/) with the picture edit.
- [Heer and Robertson](https://www.microsoft.com/en-us/research/publication/animated-transitions-in-statistical-data-graphics/) studied transitions in statistical graphics. Test whether someone can follow the same value as the chart changes. For [task-dependent gaze](https://pmc.ncbi.nlm.nih.gov/articles/PMC5502321/), consider what viewers are trying to find at a cut.
- [Universal Everything](https://www.universaleverything.com/art/transfiguration-2024) keeps a gesture legible through material changes. [XK Studio](https://xk.studio/project/Issey-Miyake-Le-Sel-d-Issey) builds movement from a physical phenomenon. [Panoply](https://panoply.co.uk/cases/f7) uses particles to stage a product reveal. Use these to choose an action or material that belongs to the new subject.

- [Material Music](https://millihertz.net/material-music) explores audible differences between physical materials as the timing shifts. [Polyrhythms](https://www.youtube.com/watch?v=wQWQUc8CCa0) visualizes the relation between three and four. In [Cadence](examples.md#cadence), try identifying each part by ear, then compare with the actual plunger motion.

## Related open skills

These are comparisons for maintainers. The skill works independently.

- [Official Remotion skills](https://github.com/remotion-dev/skills) cover framework-specific implementation. Check them for a specialized API or release change.
- [Remotion Promo Video Factory](https://github.com/nyosegawa/skills/blob/main/skills/remotion-promo-video-factory/SKILL.md) separates product types and review passes. [Launch Video](https://github.com/Salhasanain/launch-video-skill/blob/main/skills/launch-video/SKILL.md) emphasizes continuity in software demos.
- [Motion Designer](https://github.com/myceldigital/MG-Skills/blob/main/remotion-motion-designer/SKILL.md) looks at animation layers and rhythm. [Video Shotcraft](https://github.com/Vincentwei1021/video-shotcraft) connects shot choices with worked previews.
- [Agent Skills specification](https://agentskills.io/specification) and [skills CLI](https://skills.sh/docs/cli) describe packaging and discovery. Preserve the public invocation name when updating this repository.
