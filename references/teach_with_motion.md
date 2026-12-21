# Teach with motion

Pick the question someone should be able to answer on the way home. In [The Hidden Square](examples.md#the-hidden-square), a viewer can count 225 blocks and still miss the lesson. Ask where the fifth cube went. Can they trace its pieces around the outside of the square?

## Decide what the film can establish

Write the exact claim beside its source, date, scope and most tempting overstatement. Read the relevant passage in the original work. Check the definitions, the illustration and the caption against each other. For a new result, distinguish an author's announcement, a posted paper and an independent check. Keep attribution with the sentence a viewer could quote. If the status changes, revisit the spoken line, graphic, subtitles and description together.

In [What Can Zero Tell Us?](examples.md#what-can-zero-tell-us), the seven plotted examples let a viewer notice a pattern. A claim about every case needs separate evidence. In the later chapter, keep a claim about the order of a zero separate from any stronger statement about the full formula. In a short cut, remove the dated news if there is no room to explain its scope.

## Give the audience a move they already know

Try the hard passage with someone who knows the prerequisites. Ask them to point to the first unfamiliar action. If they can repeat the word "modulo" but cannot predict the next position, start with a hand moving around a dial.

| Time in the 104-second film | What stays recognizable | Check before moving on |
| --- | --- | --- |
| 64 to 67 seconds | Five positions labeled 0 through 4. Each step advances the hand one place. | Stop just after a full turn. Where will two more steps land? |
| 67 to 69 seconds | The numerals spread along the axes of a grid. | Can the viewer find 2 on each axis? |
| 69 to 72 seconds | Selected pairs light up on the same grid. | Ask what the two sevens count. One counts steps. The other counts successful pairs among 25 possibilities. |

That last question exposes a plausible misunderstanding. Give the steps a moving pointer and the pairs persistent marks. If a viewer still thinks seven steps produced seven solutions, let the clock settle, name the new task and restart the count visibly at zero.

## Keep the picture answerable to the data

Label what goes in and what comes out. In Zero, the left panel tracks the input height. The right panel interpolates between stored samples to plot the output. Use the same value to draw the moving point, finish the trail and compute the distance readout. Check the sign of the vertical axis with a known sample above the origin.

The [sample file generator](../examples/zero-data.py) includes the seven marked heights among 1,768 samples. Keep the full stored values for positioning. Round only the labels. Inspect the first hit at frame 720 and the last at 900. Slow down between hits and check that the point follows the plotted path. Some holds are intentional. An even musical pulse here represents discovery order. The spacing on the input axis carries the actual distances.

## Let the learner discover the rule

In the 44-second block film, try hiding the arithmetic. At frame 600, the camera looks down on a square one block deep. At 810, the last border has separated into strips measuring 5 by 15 and 5 by 10. Point to the corner. Only one strip owns it.

Pause around frame 940. Invite the viewer to pair lengths from the two strips. By 1020 the pairs read `1 + 4`, `2 + 3`, `3 + 2`, `4 + 1`, `5 + 0`. Each spans five, with the same width of five. Stacking the five layers recovers the cube. The empty partner in the last pair makes the rule work. Leave it visible.

Now try a smaller case. With a border three wide, the lengths pair as `1 + 2`, `2 + 1`, `3 + 0`. Can a viewer sketch the three layers? That answer tells you more than asking whether the animation felt clear. For a mechanical check, the [layout tests](../tests/cube-map.test.mjs) verify unique positions and preserve each earlier square.

## Direct the ear

Record a question as if waiting for one person's answer. Leave the pause long enough for their eyes to make the move. In a second take, stress just the changed word. Compare both against the drawing at normal speed. If the listener has to choose between a difficult phrase and a new axis, move the phrase earlier or let the axis settle.

In Zero, seven chimes meet the plotted arrivals from 24 through 30 seconds. Leave room for the decay. In the block film, listen for the five contacts at frames 981, 987, 993, 999 and 1005. Each marks a completed layer. Try muting the other percussion for those contacts. Keep the version that makes the grouping easiest to hear.

Listen once on a small speaker with the screen hidden. Check that a quiet qualifier survives the score and that a breath between ideas survives the edit. Then mute the film and check the longest caption against the busiest drawing. For more practice, use the [short demonstrations](animated_explainers.md) or [run both films](examples.md#teaching-films).
