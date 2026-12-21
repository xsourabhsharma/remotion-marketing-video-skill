# Directing physical type

When a brief says "make this impressive", draw the frame someone might want as a poster. Then draw the awkward frame halfway into it. The first tells you whether the composition is strong. The second tells you whether the movement deserves to exist.

## What the makers did

- [DIA director Mitch Paone](https://www.itsnicethat.com/articles/atrak-dia-in-the-loop-boxset-120117) describes choosing print covers for *Cry* and *Magnets* from moving artwork. Other titles in [A-Trak's identity](https://foolsgoldrecs.com/2017/09/25/atrak-type/) stayed still. The title determined the treatment. The package carried a quieter repeating motif.
- [Chris Barrett and Luke Taylor](https://www.barrettandtaylor.com/portfolio/benga-i-will-never-change) made Benga's waveform from [960 individually sized records](https://www.academyfilms.com/blog/us-benga-sculpture-features-in-the-saatchi-gallery). The track supplied a dimension of each object. Try giving a recorded phrase control of one physical quantity, such as the distance between cuts in paper.
- [Ghost Robot's Bonnaroo team](https://motionographer.com/2009/02/06/ghost-robot-bonnaroo-line-up/) simulated their openings in a flat animation before cutting 1,336 printed sheets. Their camera could see up to 20 layers together. Test the two nearest edges and the gap between them before multiplying layers.
- In [Sam Oliver's Apple event recap](https://www.hellosamoliver.com/dont-blink/), [Justin Cone's analysis](https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/) reports five to seven frames at 29.97 fps for many short words, then a sudden stop for AirPods. That burst lasts about 0.17 to 0.23 seconds per word. Reserve the longer interval for whatever must be remembered.

## A five-second experiment for a station poster

"PUSH" becomes "RUSH" when a strip slides under a slit in the sign. The new leg of the R becomes an escalator handrail. This is an original exercise. The shape shared across the cut is a diagonal running three units right for every four down.

Draw PUSH in heavy capitals on a 1080 square. Use a cap line at 380, a baseline at 700 and a stroke width of 48. Draw the P's bowl with a flat underside at 540 covering x 182 through 242. Leave room for its new leg. Start the U beyond x 382. Keep USH optically spaced as one block. Check the white space between R and U after the leg arrives.

Keep a small set of shapes. Repeat the radius of the P's bowl in the base of the U. Let the S run slightly above and below the square letters if it looks short. Place the H crossbar level with the bottom of the bowl. Only the new leg gets a diagonal. That exception tells the eye where to look when the rail arrives. Test a black silhouette at 180 pixels wide. If the R fills in where the three strokes meet, open the join before adding surface detail.

| Frames at 24 fps, end excluded | First pass | Directed pass | Check |
| --- | --- | --- | --- |
| [0,24) | Four letters fly in | PUSH already fills the sign. A faint seam catches the light. | Can the seam be mistaken for a full stroke? |
| [24,49) | Crossfade P to R | The strip advances. Its ink appears only inside the slit. A dry stop lands at 48. | At 36 the ink ends at y 620. The bowl stays still. |
| [49,72) | Add a camera push | Hold RUSH. Bring the station hum in at 68. | Is the new word readable before the scene changes? |
| [72,120) | Wipe to a train | Cut to a close view of the matching rail. Widen to reveal commuters. | Compare 71 with 72 before adding blur. |

## Test the slit in SVG

Place this component inside a 1080 by 1080 SVG after the sign face and before the fixed lettering. Use the composition frame from zero. The clip stays fixed. The ink travels 120 across and 160 down. The sloped edges sit 48 units apart measured perpendicular to the stroke.

```tsx file=TicketLeg.tsx
import {useId} from "react";
import {useCurrentFrame} from "remotion";

export const TicketLeg = () => {
  const id = useId();
  const frame = useCurrentFrame();
  const u = Math.min(1, Math.max(0, (frame - 24) / 24));
  const remaining = 1 - u * u * (3 - 2 * u);
  const slit = "M182 540H242L362 700H302Z";
  return (
    <g>
      <defs><clipPath id={id}><path d={slit} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <path d={slit} fill="#eee9d9" />
        <path d={slit} fill="#191919"
          transform={`translate(${-120 * remaining} ${-160 * remaining})`} />
        <path d="M182 540H242L362 700" stroke="#352819"
          strokeOpacity={0.26} strokeWidth={5} fill="none" />
      </g>
    </g>
  );
};
```

To test thickness, add a fine highlight on the opposite inside edge. Fix the grain to the printed strip and keep the cut edge on the sign. At frame 36, magnify the opening. The grain should disappear under the lip while the narrow shadow stays put. If both slide together, split their transforms. A blurred outline around the whole word gives away the trick.

For the match cut, the stroke runs from (212, 540) to (332, 700) along its center. Align the rail to both points at frame 72. Let its texture move down the slope while its outline stays fixed for the first few frames. A matched center alone still allows an angle jump.

## If it still feels like a template

Render the two letter changes with identical type, rail, sound and duration. Compare them at phone size without explaining the intended wordplay. If the slit version reads as a damaged P, shorten the travel and give the recovered time to RUSH. If the rail only makes sense after a replay, hold the diagonal through the cut or drop the second idea. Recheck the [whole edit](creative_review.md) after the repair.
