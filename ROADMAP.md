# Roadmap

Provisional. Nothing is scheduled.

## Next

- [ ] **Pick the starting audio harness & v1 UI packs**: choose **browser mic first** or **Discord Activity + voice bot**, and lock the first set of UI packs (`elastic`, `excali`, `genz`, etc.) plus cadence/depth controls.
- [ ] **Scaffold live board + orthogonal controls**: wire **Mode** (`visualizer` / `teacher`), **UI Pack** switcher (different OpenUI component sets) and **Cadence / Level** dial on one shared board.
- [ ] **Wire live audio -> LLM -> OpenUI loop**: stream spoken transcription continuously into the model and render/update board pieces cleanly without manual prompting.
- [ ] **Connect Discord Activity shell + voice bot (when Discord harness is active)**: test `discord/embedded-app-sdk` over `cloudflared` in a <25 member test server alongside a voice bot for call audio capture.

## Done

- [x] **Separated orthogonal control axes (Mode, UI Pack, Cadence/Level, Input harness)** in [docs/DECISIONS.md](docs/DECISIONS.md).

- [x] **Confirmed Track 3 (Playing with Fire / Wildcard) target** after market and live leaderboard gap verification ([docs/DECISIONS.md](docs/DECISIONS.md), [docs/prior-art.md](docs/prior-art.md)).
- [x] **Initialized private planning and prototype repository** (`AGENTS.md`, `README.md`, `README.es.md`, `.gitignore`).
- [x] **Imported existing live-class HTML prototypes** into `prototypes/clase-viva.html` and `prototypes/hablas-y-se-genera.html`.
- [x] **Documented search-first OSS evaluation and distilled prior research** in [docs/prior-art.md](docs/prior-art.md) and [docs/research.md](docs/research.md).
