# Motion direction

Give a moving element a reason to change. A viewer can follow a complex image when they know where to look next.

## Find a visual idea in the material

Choose one detail that belongs to the subject. Try three mental sketches, then build the strongest one. Skip this exploration for a tightly specified revision.

1. **Literal.** What would a good camera operator wait to see? A cracked bowl being repaired, a line of code changing, a bat about to make contact.
2. **Physical.** If the subject's main verb affected the frame, what would move? Compression could close the space between words. A musical rest could stop a crowded mechanism.
3. **Withheld.** What could the viewer mistake this detail for until the camera or sound gives it away? Begin close on a bright arc and pull back to reveal an eclipse.

Choose by fit, legibility, emotion and available assets. A useful surprise revises what an earlier image meant. Let a clue survive the reveal. Avoid a twist if it undermines accuracy, a tutorial step or the dignity of a subject.

## Give the edit a rule and a place to break it

| Direction | Stable rule | One break | Rejection test |
| --- | --- | --- | --- |
| Tactile poster | Keep the page still. Move the ink layers independently. | Align the layers exactly on the final hit. | Does the type read cleanly once? |
| Quiet suspense | Let a sound arrive before its cause. Hold the frame. | Change scale only at discovery. | If tension survives without camera shake, drop the shake. |
| Human observation | Hold the speaker's gaze and leave room for breath. | Cut away on a word to reveal the object they mean. | Does the cut imply a reaction that never happened? |
| Data explanation | Keep the comparison scale fixed. | Isolate the unexpected observation, then return it to context. | Can the viewer reconstruct the original comparison? |
| Mechanical precision | Use equal travel times for repeated strokes. | Let the final stroke stop short, then seat with a small delayed click. | Do parts actually touch and keep their weight? |
| Handmade animation | Hold selected poses for two frames at 24 fps. Preserve the silhouette. | Animate a fast accent on single frames. | Does the drawing feel deliberate when stepped frame by frame? |

## Compose a shot, then connect it

- **Focus.** Squint at the frame at a quarter size. If a corner badge wins over the subject, reduce the badge. Decide what can leave the frame. A cropped texture can bleed offscreen. A face, word or required control needs an intentional crop.
- **Eye path.** Write the outgoing point as a fraction of width and height. For a match, put the incoming point near it or continue its direction and speed. For disruption, place the new focus elsewhere and allow time to find it. Compare the adjacent frames without any transition overlay.
- **Camera.** Choose a locked frame, a pan following motion, a push that isolates information, or a pullback revealing context. Pick one reason per move. Anchor a zoom at the object, share its transform with hit targets and let the camera settle before reading.
- **Depth.** Stage a foreground occluder, subject and background only when their relative motion explains space. Preserve light direction and contact. Use actual geometry or licensed coverage when a turn reveals hidden surfaces. A flat photograph cannot supply the unseen side.
- **Type.** Map stress to change. Let one word occupy a different width, weight or position. Keep a stable baseline or edge for the rest. For kinetic type, test the longest phrase, the narrowest format, punctuation and joined scripts in the final font. Use grapheme boundaries for typing.
- **Rhythm.** Sketch the duration of each shot as a horizontal bar. Repeated equal lengths can suit machinery or dance. A long hold just after short cuts can give a face, fact or title weight. A track can continue across a silent picture change.
- **Texture.** Tie grain, halftone, dirt or blur to a material and scale. Check the compressed output for crawling dots and banding. Remove effects that make small text shimmer. Avoid repeated flashes, especially across the whole screen.

## Translate direction to frame timing

At 30 fps a 1.5 second beat occupies frames 0 through 44. Reserve a reading hold before decorating the move. If the shot needs 27 still frames, that leaves 18 frames for every other action combined. Test the copy aloud or at playback scale. Lengthen the shot or simplify the message if the viewer must read during a fast move.

For constant tempo, calculate marker `n` as `round((firstBeatSeconds + n * 60 / bpm) * fps)`. Rounding each beat's duration separately introduces drift. For tempo changes, dialogue or live music, place markers on actual transients or syllables. Decide whether the picture anticipates, meets or trails each sound.

For a loop with `N` frames, use phase `2 * Math.PI * frame / N`. Preview frames `N-2, N-1, 0, 1` together. Check position, velocity, changing light, the sound tail and any caption reset. A still-frame comparison alone misses a speed jump.

## Repair the weak moment

| Observation | Try one change | Compare |
| --- | --- | --- |
| A scene could advertise any product | Replace a slogan with the actual result of one action. | Hide the logo. Can someone still tell what happened? |
| Every layer enters the same way | Keep the environment still and move the subject through it. | Does the viewer follow the intended path? |
| The edit is busy but flat | Remove every other accent and put a hold before the payoff. | Does the strongest hit now stand out? |
| A cut feels accidental | Match screen direction, a contour, a sound tail or a repeated word. | Step the two frames at the join and replay at speed. |
| It feels like a template | Find a detail unique to the source. Build a visual rule from it. | Could the piece survive a swap to a different subject unchanged? |

When comparing versions, name the frame, the viewer problem and the observable improvement. Prefer the simpler cut when the difference is invisible.
