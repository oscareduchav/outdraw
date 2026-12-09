# Roadmap

Provisional. Nothing is scheduled.

## Next

- [ ] **Lock v1 harness and canvas surface**: pick the first live demo input (`Discord Activity` vs. browser mic + presets) and whether the board pairs OpenUI Lang with `excalidraw/excalidraw` or spatial HTML primitives.
- [ ] **Validate Discord Activity shell (if selected)**: test a minimal `discord/embedded-app-sdk` starter over `cloudflared` in a voice channel, with a standalone browser mode outside Discord so Track 3 reviewers can inspect it anywhere.
- [ ] **Scaffold OpenUI + canvas app**: connect `@openuidev/react-lang` (or `@openuidev/vue-lang`) with configurable harness presets (input source, prompt, model, interruption level).
- [ ] **Wire live input harness**: connect microphone (`SpeechRecognition` / STT), Discord channel/voice input, or a WebSocket relay (such as `achega`) to update the board live.

## Done

- [x] **Confirmed Track 3 (Playing with Fire / Wildcard) target** after market and live leaderboard gap verification ([docs/DECISIONS.md](docs/DECISIONS.md), [docs/prior-art.md](docs/prior-art.md)).
- [x] **Initialized private planning and prototype repository** (`AGENTS.md`, `README.md`, `README.es.md`, `.gitignore`).
- [x] **Imported existing live-class HTML prototypes** into `prototypes/clase-viva.html` and `prototypes/hablas-y-se-genera.html`.
- [x] **Documented search-first OSS evaluation and distilled prior research** in [docs/prior-art.md](docs/prior-art.md) and [docs/research.md](docs/research.md).
