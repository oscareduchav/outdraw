# Roadmap

Provisional. Nothing is scheduled.

## Next

- [ ] **Pick the starting audio harness**: decide between **browser mic audio first** (`SpeechRecognition` / STT) or **Discord Activity + voice-receiving bot** for v1.
- [ ] **Scaffold Vue + `elastic-ui` + `@openuidev/vue-lang` board**: set up the live visual board with `Diagram` (`ink` / `roughjs`), progressive animations and configurable harness presets (prompt, model, interruption level).
- [ ] **Wire live audio -> LLM -> OpenUI loop**: stream spoken transcription continuously into the model and render/update board pieces cleanly without manual prompting.
- [ ] **Connect Discord Activity shell + voice bot (when Discord harness is active)**: test `discord/embedded-app-sdk` over `cloudflared` in a <25 member test server alongside a voice bot for call audio capture.

## Done

- [x] **Locked HTML/Vue + `elastic-ui` (`ink`) and audio-first interaction (dropped Excalidraw)** in [docs/DECISIONS.md](docs/DECISIONS.md).

- [x] **Confirmed Track 3 (Playing with Fire / Wildcard) target** after market and live leaderboard gap verification ([docs/DECISIONS.md](docs/DECISIONS.md), [docs/prior-art.md](docs/prior-art.md)).
- [x] **Initialized private planning and prototype repository** (`AGENTS.md`, `README.md`, `README.es.md`, `.gitignore`).
- [x] **Imported existing live-class HTML prototypes** into `prototypes/clase-viva.html` and `prototypes/hablas-y-se-genera.html`.
- [x] **Documented search-first OSS evaluation and distilled prior research** in [docs/prior-art.md](docs/prior-art.md) and [docs/research.md](docs/research.md).
