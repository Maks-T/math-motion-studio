# video-pipeline

> **Примечание (устарело):** конвейер перенесён в единый CLI `npm run msm -- ...` (`tools/msm/`).
> Для новых роликов используйте `npm run msm -- pack <id>` и `npm run msm -- ingest <id> <audio.wav> --write --render` (подробнее — в `docs/ARCHITECTURE.md`).
> Скрипты в этой папке сохранены для исторической справки; `render.mts` использует общий модуль `tools/msm/render.ts`.

Scenario definitions and tools for the math videos (1080x1920, 30 fps).

* `scenarios.py` – texts (paragraph -> sentences) and steps for scripts 01, 06-13. A step covers sentences `s0..s1` (1-based).
* `build.py` – manifest/TS generation and voiceover alignment (pauses via ffmpeg silencedetect, paragraph level first, then sentences).
* `gen_all.py OUTDIR` – estimated-timing manifests + `presetNN.ts` for all scenarios.
* `retime.py CODE AUDIO.wav OUTDIR` – retime one scenario to the recorded audio; prints step times. Copy `OUTDIR/presetCODE.ts` to `src/engine/`.
* `render.mts` – renders a manifest to mp4 (with audio) or a still, using the repo's own compiler/renderer.

Flow per video: record voiceover (paragraph = short pause) -> `retime.py` -> check stills -> render mp4 -> put mp4 into `public/assets/aistudio/algebra-NN.mp4`
and set `hasReferenceVideo: true` for the script in `presets.ts`.
The alignment has no speech recognition: step changes can be off by ~0.4 s. If a step is off, edit its `startTime`/`endTime` in `presetNN.ts`.
