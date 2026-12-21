---
name: remotion-marketing-video
description: "Direct, create, edit, critique and render video with Remotion and React, from a reference clip, script, brief, footage or existing project. Use for animation, 3D with or without Blender, product demos, film edits, shorts, explainers, interviews, music, sound design, captions, editor handoff and export QA."
---

# Remotion video direction and editing

Start with what the viewer should notice. If the request is for a small repair, preserve the rest of the cut and check the changed passage in context.

Open only the guide that fits the job. Resolve helper paths from this skill's directory. Run generators in the user's trusted project and write to a fresh destination. Keep the installed folder separate from the working project.

## Pick the smallest useful workflow

| User wants | Start here | Stop when |
| --- | --- | --- |
| Ideas, script, storyboard or critique | [Brief and shot planning](references/production_workflow.md) | Deliver the requested plan or timecoded notes. Leave project files alone for a review. |
| "Like this clip" or an uncertain style | [Reference direction](references/reference_direction.md) | Identify the moment that carries the idea. Apply it to original footage or graphics in the requested format. |
| A new video | [Choose an approach by genre](references/video_editing_modes.md) | A playable draft makes the intended idea or emotion clear. Follow the review and export request below. |
| A tighter cut, montage, reframe or repair | [Footage editing](references/footage_editing.md) | Check the changed range with its neighbors. Preserve approved footage, sound, props and timing outside the request. |
| An SRT after a cut or speed change | [Map the audible ranges](references/audio.md#move-phrases-with-a-recut) with [retime-captions](scripts/retime-captions.mjs) | Return the requested sidecar and flag partial words. Preserve the original recording. |
| A two-word title that changes with viewpoint | [Word Turn](references/examples.md#two-words-one-sculpture) | Check both readings, the midpoint, exact spelling and the sound of the stop. |
| A suspect export | [Check the file](scripts/audit-export.mjs) and [sample the cut](scripts/review-video.mjs) | Report measured values separately from what you saw or heard. |
| Just audio, debugging or delivery | Use the relevant guide below | Solve that task directly. Skip the full creative intake. |

For a hybrid job, use [tool choice and handoff](references/tool_choice.md). For an unfamiliar subject, consult one relevant [worked example](references/worked_briefs.md) and substitute the actual material.

For character acting, tactile objects or a reveal, try [shot direction](references/shot_direction.md). For an ambitious reference-led film, use the [creator studies](references/creator_studies.md) to test a specific technique. For expressive type, cuts on matching forms and convincing materials, use [physical typography](references/physical_typography.md). For a process, proof, map or data story, see [animated explainers](references/animated_explainers.md). If viewers need to follow a difficult idea, use [teaching with motion](references/teach_with_motion.md) to connect each unfamiliar term to a visible action.

## Direct the cut

1. **Inspect what exists.** Read the brief, project, source clips and available brand or story material. Note the viewer, destination, length, frame shape, audio, required moments and rights. Infer reversible defaults. Ask only when something consequential is missing, such as the only recording of an interview.
2. **Choose what sets the timing.** Start with the words for dialogue, the action for demonstrations, the phrase for music, the change of information for explainers, or the emotional turn for fiction. For an open brief, use [story editing](references/story_editing.md). Compare two different points of view or reveals. Choose the one that needs this specific subject. Avoid adding a sales hook, dashboard, logo or CTA by habit.
3. **Block the hardest passage first.** Name its focus, action, consequence, duration and sound. Test the important frames or a rough timed cut before polishing. For ambitious motion, prove the hardest transformation at its midpoint and after it settles. When the budget or device is limited, test the smallest range that could invalidate the idea. Keep one recognizable detail moving through it. A strong transition can come from carrying a gesture, shape or sound through the cut. A direct cut often reads best.
4. **Build on a deterministic timeline.** Use the project's package manager and conventions. Derive motion from frame, fps and seeded data. Keep editable shots and source media separate. Store local project media under its own `public/` with `staticFile()`. Keep originals intact and private information out of shared frames.
5. **Watch, diagnose and revise.** Check the start, the busiest frame, both sides of each risky edit and the end. Review at normal speed and delivery size. Try sound alone for dialogue or music, and muted playback for visual clarity. Fix the weakest moment and check it again. If it still feels generic, change the premise, order or point of view before adding effects. Use [creative review](references/creative_review.md) for an open-ended revision.

For a showcase, identify what the viewer learns from each beat. Give viewers time to make a prediction and watch it pay off. A repeated trick needs a new consequence. A quiet scene can be the point. Find one source-specific sound, gesture, human choice or change of scale that could only happen here.

Use real evidence for claims, quotes, dates and numbers. Clearly identify reconstructed UI, invented data or reenactments in the review. Keep the user's chosen editor or output format. When a native editing feature or source is unavailable, explain the limit and deliver the useful parts you can verify.

## Review and export

Use [preview and approval](references/preview_approval_loop.md) for new work. A requested preview can be a full review copy. Use stills or short ranges for diagnosis. Confirm the approved cut, destination and format before a final master. Honor explicit authorization already given, including a direct export of an existing cut. Avoid overwriting a previous master. Verify the encoded file. For a request to post a video, supply a directly playable video file in the destination format. Make a companion page optional. Publishing is separate.

## Load only the guides this cut needs

- **Build** with [project setup](references/project_setup.md), [scenes and frame math](references/scenes.md), [animation](references/animations.md) or [motion design and camera](references/motion_direction.md).
- **Direct a product story** with [a launch film breakdown](references/product_showcase.md), [narrative examples](references/saas_narrative_templates.md), [UI](references/saas_ui_kit.md), [cursor and touch](references/cursor.md) or [editorial type](references/anthropic_design.md).
- **Cut to sound** with [music and Foley](references/sound_direction.md), [speech and captions](references/audio.md), [mixing](references/audio_mixing_pipeline.md) or [optional local transcription](references/local_ai_integration.md).
- **Finish** with [delivery checks](references/ffmpeg_export_pipeline.md), [troubleshooting](references/troubleshooting.md) or [primary sources](references/research_sources.md).
- **Study working examples** in [the demo guide](references/examples.md) and [real footage edits](references/field_studies.md). Select [the harbor story](examples/Reply.tsx), [the eclipse](examples/Umbra.tsx), [moving type](examples/Offset.tsx) or [the waveform edit](examples/PauseCut.tsx) for the technique you need. Choose a new direction when the subject calls for it.
