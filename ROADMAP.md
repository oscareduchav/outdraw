# Roadmap

Provisional. Nothing is scheduled.

## Next

- [ ] **Lock initial target and track**: decide whether `cueboard` ships as an independent Burn The Chat entry (Track 3 Wildcard) alongside Kolmi (Track 2) and pick the primary demo harness.
- [ ] **Validate Discord Activity shell (if selected)**: test a minimal `discord/embedded-app-sdk` starter over `cloudflared` in a voice channel, with a browser fallback mode outside Discord.
- [ ] **Scaffold OpenUI + canvas app**: connect `@openuidev/react-lang` (or `@openuidev/vue-lang`) with `excalidraw/excalidraw` / spatial HTML cards and configurable harness presets (input, prompt, model).
- [ ] **Wire live input harness**: connect microphone (`SpeechRecognition` / STT), Discord channel/voice input, or a WebSocket relay (such as `achega`) to update the board live.

## Done

- [x] **Initialized private planning and prototype repository** (`AGENTS.md`, `README.md`, `README.es.md`, `.gitignore`).
- [x] **Imported existing live-class HTML prototypes** into `prototypes/clase-viva.html` and `prototypes/hablas-y-se-genera.html`.
- [x] **Documented search-first OSS evaluation and distilled prior research** in [docs/prior-art.md](docs/prior-art.md) and [docs/research.md](docs/research.md).
