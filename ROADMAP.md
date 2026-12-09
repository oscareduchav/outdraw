# Roadmap

## Completed

- Gather prior HTML prototypes (`prototypes/clase-viva.html`, `prototypes/hablas-y-se-genera.html`) and research ([docs/prior-art.md](docs/prior-art.md), [docs/research.md](docs/research.md)).
- Define orthogonal configuration axes (`visualizer`/`teacher`, UI packs, `centered`/`canvas`, cadence/depth, harness) in [docs/DECISIONS.md](docs/DECISIONS.md).
- Build the base Vue 3 + Express + OpenUI Lang runtime (`src/`, `server/`) with a flat warm-neutral theme ([src/style.css](src/style.css)).
- Implement and verify all three combinable UI packs (`elastic`, `excali`, `genz`) plus live internet image & meme components (`WebImage`, `MemeCard`, `ReactionBurst`, `HotTakePoll`, `VibeCheck`) documented in [docs/packs.md](docs/packs.md).
- Wire browser `SpeechRecognition` mic capture, interactive `Demo` cues, and zero-config SSE fallback streaming.

## Next

- Connect Deepgram / Whisper streaming STT endpoint on top of `/api/board/stream` for continuous multi-speaker transcription beyond browser `SpeechRecognition`.
- Add the companion Discord Activity registration (`VITE_DISCORD_CLIENT_ID`) + voice-channel receiver bridge (`@discordjs/voice` or `py-cord`) and multi-viewer room sync over WebSockets/SSE.
- Add `teacher` interactive interrupt rules keyed by `Asiduidad` timer intervals so `TeacherMargin` cues surface live speaker whispers and quick comprehension checks automatically.
- Record the ~1-minute demo video and submit to Burn The Chat Track 3 before December 20, 2026.
