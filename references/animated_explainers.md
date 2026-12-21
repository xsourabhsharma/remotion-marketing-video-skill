# Animate the step a learner might miss

Try drawing the opening and closing states on paper. What could someone get wrong even after seeing both? Animate that interval. If a pair of labeled stills already answers the question, let the viewer compare them side by side.

These are independent shot plans on a 1280 by 720 canvas at 24 fps. Use local frames. For another delivery size, recompose the labels after scaling the geometry. Check the longest translation with captions visible. If space runs out, remove a secondary label or give the detail its own shot.

## Can a wave carry a painted dot along a string?

A crest reaches a mark on a taut string. Stop there and ask where the mark will be one second later. Use the [ideal transverse wave in OpenStax](https://openstax.org/books/university-physics-volume-1/pages/16-2-mathematics-of-waves). Keep that assumption visible. An ocean wave would change the question.

Start the simulation at frame `f = 0` when the demonstration resumes. With screen y increasing downward, draw the string from x = 80 to 1200. Its height in pixels is

`y(x, f) = 340 - 80 * Math.cos(2 * Math.PI * ((x - 320) / 640 - f / 48))`.

Paint a solid dot at `(320, y(320, f))`. Follow the initial crest with a hollow ring at `(320 + 640 * f / 48, 260)`. Keep a faint vertical guide through the dot. Place "crest" above the ring and "paint" below the lowest dot position. Separate the labels even when the markers coincide.

| Frame | Dot y | Crest x | What to notice |
| --- | --- | --- | --- |
| 0 | 260 | 320 | Both marks meet. |
| 12 | 340 | 480 | The dot crosses the middle going down. |
| 24 | 420 | 640 | The dot reaches the bottom. Pause here for the answer. |
| 48 | 260 | 960 | The dot returns. The tracked crest has traveled one wavelength. |

At 120 BPM a beat takes 12 frames. Try a high note at the top and a low note at the bottom. For one extra beat of thinking time, take the shot frame `t` from `useCurrentFrame()` and set `f = Math.min(t, 24) + Math.max(0, t - 36)`. Schedule the notes at `t = 0, 24, 60`. Let the low note decay through the pause. Scheduling a note for every frame with `f === 24` would produce 13 attacks.

**Catch a convincing error.** Attach the dot to the ring for one test. The string still looks right. Reject any version where the dot leaves x = 320. On replay, hide the ring. Can the learner predict the upward crossing at simulation frame 36?

## Can a theater sell more seats and look emptier?

Use a fictional theater with a balcony that opens for the second show. On a chalkboard, place four seats per row at 88 px intervals starting at (160, 180). Give each seat an outline and mark a sale with a tick. Reserve the right half for arithmetic.

1. Draw two rows. Tick six seats. Write `6 / 8 = 75%` beside the seating plan. Leave that expression visible.
2. Relabel the plan for the second show. Keep the six marks in the same positions for comparison. Add two ticks, then ask whether the share of seats sold rose. Hold back the new percentage.
3. Uncover two more rows behind the balcony rail. Write `8 / 16 = 50%` below the first expression. Underline both denominators. Let the viewer count the empty places before saying "Two more tickets sold. The share fell by 25 percentage points."

Keep "available seats" attached to the denominator. Hide any running percentage while revealing the rows. The reveal is the order in which we learn the facts. A live counter would invent a sales history. For real data, keep dates, exclusions and uncertainty with the observations. Test a missing capacity and a capacity of zero. Neither supports a percentage.

## How do colors meet on a woodblock print?

Open on a detail from a cleared impression. [The Met dates Hokusai's *Under the Wave off Kanagawa*](https://www.metmuseum.org/art/collection/search/39799) to about 1830-32. Keep the museum credit and approximate date with that image. Cut to an original two-color drawing of a kite labeled "Printing demonstration". This lets you explain the process without guessing the exact block sequence of the historical impression.

Draw the sheet from above. Pin its lower right corner against the L-shaped guide. Pivot the bottom edge down to the straight guide, then lower the paper. [Musashino Art University illustrates the registration marks](https://art-design-glossary.musabi.ac.jp/kagi-kento-and-hikitsuke-kento/). Follow the [Adachi Institute's printing process](https://store.adachi-hanga.com/en/pages/craftmanship) for the rubbing pad and the lift.

Hold the corner still across successive drawings. Let the loose edge bend and settle. Start the rubbing sound on contact. Cut to the printed face after lifting the sheet. Repeat with the second block. In a comparison inset, deliberately miss the straight guide by a few pixels. The color separates from the outline most clearly far from the pinned corner. If the whole image slides equally, fix the pivot.

## How far from the bridge was the sighting?

On a fictional flat survey map, center a bridge in a 640 px square covering 4 km across. Mark a buoy 64 px east of the bridge. A witness saw a seal within 50 m of the buoy. Could it have been 300 m from the bridge?

Outline the central 160 px square. Over two seconds enlarge it to fill the map, keeping the bridge fixed. From frames 0 through 48, use zoom `4 ** (frame / 48)`. Draw labels at screen size after projecting their anchors.

An 80 px scale bar reads 500 m at the start, 250 m halfway and 125 m at the end. A reported location within 50 m of a marker needs a radius of 8, 16 and 32 px at those same moments. Keep the area visible. A precise pin alone would overstate the evidence. For real geography, [check the map scale at the subject](https://pro.arcgis.com/en/pro-app/latest/help/layouts/scale-bars.htm) and preserve the source's definition of uncertainty.

Freeze halfway. The circle should cover the same stretch of river. If it shrinks relative to the banks, the camera has silently improved the measurement. The buoy is 400 m from the bridge, so the possible distances run from 350 to 450 m. Leave that range on screen beside the drawing.
