# Direct the ear

Play a passage with the display off. Who is closest? What moved? What just changed? Choose one thing the viewer should hear first. Rebalance or remove anything that competes. For words, use the [speech guide](audio.md) first. For loudness, sync and delivery, follow [mix checks](audio_mixing_pipeline.md).

## Build the scene in passes

1. **Truth.** Keep an untouched sync track. Mark speech, action and any sound that establishes the event. Keep breaths that change meaning. On a testimony, a siren from another day can create a false claim. Label illustrative or reconstructed audio. Honor requests for just dialogue, just ambience or silence.
2. **Space.** Find clean room tone from this setup. Extend across edits with short fades and varied handles. Match perspective. A finger in close-up can sound dry and detailed. In a long shot of the same room it might be inaudible. Change reflections, high frequencies and level together when the door closes.
3. **Contact.** Listen for approach, transient, weight and tail. Try a dry tap at the first contact frame, then move the tap one frame early and one late. Scrub for alignment and listen at normal speed for conviction. Give a slow heavy drawer a scrape and a low stop. A magnetic latch can take a short higher click after the stop. Use the fewest layers that identify the object.
4. **Score.** Mark the pulse, phrase boundaries, a gap and a change of harmony, density or instrument. Choose which cut gets the strongest accent. Let one phrase play across several edits. When a voice ends, give the next musical thought space. Try one version with no score. [Jonathan Menjivar on scoring radio](https://transom.org/2015/using-music-jonathan-menjivar-for-this-american-life/) describes finding the right point to let the music take over.
5. **Identity.** Connect a sound to a cause established on screen. Vary it once, then bring it back with changed meaning. In [Reply](../examples/Reply.tsx) the pattern returns from a different position. In a tool demo, a successful drop can resolve a two-note question. Limit confirmation sounds to meaningful changes.

For material ideas, compare the [Foley artists on Elemental](https://www.asoundeffect.com/elemental-film-sound/) with the [designers of Immortality's interactive sound](https://www.asoundeffect.com/immortality-sound/). One exercise is to record three objects for the same gesture. Pick the one that suggests the right weight with your eyes closed. Write down the prop, mic distance, take and permission. Use original or cleared sounds.

## A score people can follow

- Tap a pattern the viewer could repeat after one play. Keep a stable pulse under a pickup, a delayed response or a rest. Compare straight and displaced versions at equal loudness. [Ableton's groove controls](https://www.ableton.com/en/manual/using-grooves/) separate timing from velocity. Alter them independently. Avoid applying random jitter to sync events.
- One [listening experiment](https://pubmed.ncbi.nlm.nih.gov/30629596/) found high pleasure and urge-to-move ratings at intermediate rhythmic complexity for its stimuli. [Another](https://pubmed.ncbi.nlm.nih.gov/41104407/) measured catchiness and urge to move separately. Neither establishes the best genre, BPM or cut rate for your audience. Test remembering the idea and wanting to move as separate questions.
- For an exact grid, calculate each event from the origin. Beat `n` falls at `startSeconds + n * 60 / BPM`. Place audio at the closest sample and the drawing at the closest frame. Adding rounded frame lengths drifts. At 120 BPM and 30 fps a beat lasts 15 frames and an eighth note lasts 7.5. A recorded performance may need hand-marked attacks instead.
- Keep sync transients tied to the visual event, even if the music swings. Compare the edited phrase with its actual attack and decay. A clip's first sample may be silent.

## Worked cue sheet for Living Pages

The [picture](../examples/Pages.tsx) and [score](../examples/pages-sound.mjs) share [event times](../examples/PagesTime.ts). This is an independent product concept at 30 fps. The field tracks and pictures come from separate recordings.

| Frame | Action | Foreground and decision |
| --- | --- | --- |
| 0 to 49 | Steam resolves into an input | Real thermal air carries the scale change. Leave room for the first plucked phrase at 26. |
| 64 to 122 | Type a request | Use the same keystroke list for sound and letters. Make spaces lower and distinguish key down from release. |
| 146 to 176 | Send, compress the stack, land the cover | Short descending pitch, paper flutter, one low stop. Compare with only the stop. |
| 212 to 252 | Open the cover | Click, friction at the fastest part of the turn, quiet landing to the left. |
| 322 to 437 | Start the field recording | The score gives way to snow and a snort. The visible bars are measured from that audio. Check the loudest bin against the playhead. |
| 459 to 589 | Change format, swipe to steam | Restore the pulse. Bring back the opening air with the second image. |
| 676, 688, 701 and 733 | Prints land and receive a postmark | Move three soft contacts with the prints. Reserve the heaviest hit for the mark, after the phrase ends. |
| 778 to end | Title | Resolve the opening interval. Keep the tail through the credit. |

A/B the same passage with one layer removed. The louder file often wins by accident. Match perceived levels and make the decision at quiet playback too. Check mono, headphones, a small speaker when available, the encoded file and the join on a repeat. Report the listening conditions you actually tested. Meter readings alone cannot confirm clear speech, convincing Foley or a satisfying ending.
