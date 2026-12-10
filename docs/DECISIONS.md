# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to build out the unified OpenUI whiteboard before public submission.
- **Name the repository `outdraw` (December 9, 2026):** chosen as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` keeps one primary visual surface rather than splitting into separate Discord vs. classroom apps; five orthogonal controls reshape behavior, components, layout, cadence, and input harness on demand.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after checking both market gaps and leaderboard density. Runs separately from Kolmi in Track 2.
- **Audio-driven board with optional sketch editing (December 9, 2026):** primary input is speech/events interpreted into OpenUI scenes (`SpeechRecognition` or typed/demo turn), while `ExcalidrawBoard` exposes an edit toggle when manual tweaking helps.
- **Environment-agnostic flat neutral identity (December 9, 2026):** uses a Kolmi-inspired warm-neutral monochrome token scale (`--color-bg`..`--color-fg`, Excalifont typography, subtle structural surfaces, no fixed brand accent color) so Discord calls, dark/light projectors, and hackathon slides all fit cleanly.
- **Combinable OpenUI packs with isolated React Excalidraw bridge (December 9, 2026):** hosts `@openuidev/vue-lang` Vue 3 packs (`elastic`, `excali`, `genz`) on one board and lazy-loads `@excalidraw/excalidraw` via `React.createElement` (no JSX compiler conflict with Vue).
- **Live web images without brittle scrapers (December 9, 2026):** `WebImage` resolves `/api/image-search` through OpenUI Gateway (optional) -> Wikipedia PageImages -> Openverse -> Wikimedia Commons and stays occasional.
- **In-place scene evolution & local Whisper STT bridge (December 10, 2026):** continuous voice turns evolve the current scene in place and only split on clear topic changes; browser mic capture uses `MediaRecorder` + voice-activity chunking -> `/api/transcribe` when a local Whisper server is available.
- **Zero-chrome content-only interface (December 10, 2026):** the board shows only what the AI is explaining; controls appear on hover, edge reveal, focus or keyboard.
- **Authentic bilingual EN+ES `genz` taste over parody slang (December 10, 2026):** lowercase deadpan cadence, raw crops and dry contrast instead of shouted slogans.
- **A local meme bank with anchored text slots (December 10, 2026):** pre-downloaded templates with Make it Meme-style slot coordinates, themed packs and group reactions, so the model only writes the lines.
- **A local ONNX wake-up gate, trainable later (December 10, 2026):** CPU inference for `WAIT / EVOLVE / NEW_SCENE`, with a Colab notebook for a trained 3-class head.
- **Web and Discord from one app (December 10, 2026):** standalone browser plus Discord Activity, with a companion voice bot for call audio.
- **No multi-user room sync (December 10, 2026):** the board is not a shared real-time room; the Discord feed is one-way input.

## Open

Choices made while building that have not been confirmed:

- **Public domain art instead of famous meme templates?** The bank uses paintings, CC0 cat photos and three original drawings, because redistributing the usual stock photos and film stills is a copyright risk once the repo is public. Adding the classics would mean accepting that risk or loading them from Imgflip at runtime.
- **Is EmbeddingGemma's licence acceptable?** It is under the Gemma terms, not Apache/MIT. `Qwen3-Embedding-0.6B` (Apache 2.0) is the alternative at roughly three times the download.
- **Train on YTSeg?** It is CC BY-NC-SA 4.0, so a model trained on it should not be used commercially. Fine for a hackathon; a product would need other data.
- **Smart Turn or LiveKit Turn Detector?** Smart Turn is wired in for its size. LiveKit's model reports fewer false cut-offs but is much larger.
- **Discord library:** the bot uses `@discordjs/voice` so it lives inside the Node server. `py-cord` was the other candidate.
