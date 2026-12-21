# Optional local transcription

Use this only for a source that needs transcription. Reuse a reliable transcript when available. Prefer an existing local tool in the target project. Do not upload private recordings, clone voices, purchase narration or fetch large models without the required permission. If the tool is unavailable, give a timecoded manual pass where possible and identify the remaining gaps.

## Offline example

With `faster-whisper` already installed in a project environment and the model present locally, run the following as `transcribe.py` with the model directory, audio file and **new** JSON filename. This keeps milliseconds until the cut is known, preserves leading spaces and emits [Remotion caption fields](audio.md).

```python
import json
import sys
from pathlib import Path
from faster_whisper import WhisperModel

model_dir, source, output = map(Path, sys.argv[1:])
if not model_dir.is_dir() or not source.is_file() or output.exists():
    raise ValueError("Expected a local model, an existing recording and a new output path")

model = WhisperModel(str(model_dir), device="cpu", compute_type="int8", local_files_only=True)
segments, _ = model.transcribe(str(source), word_timestamps=True)
cues = []
for segment in segments:
    for word in segment.words or []:
        start = round(word.start * 1000)
        end = round(word.end * 1000)
        if end > start and word.word.strip():
            cues.append(dict(text=word.word, startMs=start, endMs=end,
                             timestampMs=None, confidence=word.probability))
if not cues:
    raise ValueError("No usable timed words. Inspect the recording and language settings.")
with output.open("x", encoding="utf-8") as handle:
    json.dump(cues, handle, ensure_ascii=False, indent=2)
```

Check the model language, speaker changes, names, punctuation, numbers and unclear words against the recording. Preserve meaningful non-speech cues manually. Group words into readable phrases before using the phrase renderer. A transcription model cannot establish permission, factual accuracy or speaker identity.

If narration is requested, use an authorized recording or licensed voice. Cut visuals to the final recording. Mark temporary narration and do not include it in a master by accident.
