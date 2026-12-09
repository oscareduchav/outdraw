# Roadmap

## Completed

- Gather prior HTML prototypes (`prototypes/clase-viva.html`, `prototypes/hablas-y-se-genera.html`) and research ([docs/prior-art.md](docs/prior-art.md), [docs/research.md](docs/research.md)).
- Define orthogonal configuration axes (`visualizer`/`teacher`, UI packs, `centered`/`canvas`, cadence/depth, harness) in [docs/DECISIONS.md](docs/DECISIONS.md).
- Build the base Vue 3 + Express + OpenUI Lang runtime (`src/`, `server/`) with a flat warm-neutral theme ([src/style.css](src/style.css)).
- Implement and verify all three combinable UI packs (`elastic`, `excali`, `genz`) plus live internet image & meme components (`WebImage`, `MemeCard`, `ReactionBurst`, `HotTakePoll`, `VibeCheck`) documented in [docs/packs.md](docs/packs.md).
- Wire browser `SpeechRecognition`, local Whisper VAD chunked transcription (`/api/transcribe`), live subtitle pill, in-place scene evolution (`// @new-scene` + `+ Escena`), interactive `Demo` cues, and real/fallback SSE streaming.
- Document 2025–2026 SOTA Layer-2 ML wake-up gate architecture ([docs/ml-architecture.md](docs/ml-architecture.md)) and 8 new Gen-Z component blueprints ([docs/packs.md](docs/packs.md)).

## Next

- Redesign `genz` taste with bilingual EN + ES internet research (repos, `Humnet`, Discord/X/TikTok patterns), replacing cliché uppercase defaults and shipping a local Make It Meme-style anchored-slot bank + modern reaction blocks ([docs/packs.md](docs/packs.md)).
- Strip resting chrome and borders so the board shows **only** the AI explanation at rest, revealing harness/mode/pack controls cleanly on hover or edge focus.
- Wire Layer-2 ML wake-up gate (`Smart Turn v3.2` / `LiveKit Turn Detector v1.1` + `EmbeddingGemma` or `Qwen3-Embedding-0.6B` in ONNX) for semantic `WAIT / EVOLVE / NEW_SCENE` pacing, plus optional Colab Pro training of a lightweight 3-class head over `YTSeg` + real session logs.
- Add the companion Discord Activity registration (`VITE_DISCORD_CLIENT_ID`) + voice-channel receiver bridge (`@discordjs/voice` or `py-cord`).
- Add `teacher` interactive interrupt rules keyed by `Asiduidad` timer intervals so `TeacherMargin` cues surface live speaker whispers and quick comprehension checks automatically.
- Record the ~1-minute demo video and submit to Burn The Chat Track 3 before December 20, 2026.
