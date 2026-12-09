# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to build out the unified OpenUI whiteboard before public submission.
- **Name the repository `outdraw` (December 9, 2026):** chosen as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` keeps one primary visual surface rather than splitting into separate Discord vs. classroom apps; five orthogonal controls reshape behavior, components, layout, cadence, and input harness on demand.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after checking both market gaps and leaderboard density. Runs separately from Kolmi in Track 2.
- **Audio-driven board with optional sketch editing (December 9, 2026):** primary input is speech/events interpreted into OpenUI scenes (`SpeechRecognition` or typed/demo turn), while `ExcalidrawBoard` exposes an `Edit sketch` toggle when manual tweaking helps.
- **Environment-agnostic flat neutral identity (December 9, 2026):** uses a Kolmi-inspired warm-neutral monochrome token scale (`--color-bg`..`--color-fg`, Excalifont typography, subtle structural surfaces, no fixed brand accent color) so Discord calls, dark/light projectors, and hackathon slides all fit cleanly.
- **Combinable OpenUI packs with isolated React Excalidraw bridge (December 9, 2026):** hosts `@openuidev/vue-lang` Vue 3 packs (`elastic`, `excali`, `genz`) on one board and lazy-loads `@excalidraw/excalidraw` via `React.createElement` (no JSX compiler conflict with Vue).
- **Live web images & client-captioned memes without brittle scrapers (December 9, 2026):** `WebImage` resolves `/api/image-search` through OpenUI Gateway (optional) -> Wikipedia PageImages -> Openverse -> Wikimedia Commons and is kept strictly optional/occasional (`promptBuilder.js` + `fallbackOpenUI.js` never force a photo on default turns); `MemeCard` uses cached Imgflip templates rendered with local CSS captions.
- **In-place scene evolution & local Whisper STT bridge (December 10, 2026):** continuous voice turns evolve the current active `Board([...])` in place (buffering updates silently until `done` to avoid flicker) and only split scenes on clear topic changes (`// @new-scene` or manual `+ Escena`); browser mic capture defaults to `MediaRecorder` + RMS voice-activity chunking -> `/api/transcribe` (local `faster-whisper` server) whenever available so Brave/Chromium users get reliable live captions without Google cloud speech keys.
- **Zero-chrome content-only UI direction (December 10, 2026):** the current top toolbar and persistent borders exist only as a demo harness; the real product surface should show **only what the AI is explaining** with no permanent borders, headers, or chrome — controls (mode, packs, layout, mic, scene jump) appear only on hover or edge reveal.
- **Authentic bilingual EN+ES `genz` taste over parody slang (December 10, 2026):** replace forced uppercase cliché slogans with real internet register (lowercase deadpan ES/EN cadence, unpolished crops, dry contrast) grounded in real social/OSS corpora (`Humnet`, `genz-dataset`, Make It Meme mechanics).

## Open

- **Layer 2 ML wake-up gate & meme RAG encoder:** integrate `LiveKit Turn Detector v1.1` / `Smart Turn v3.2` for semantic end-of-utterance detection alongside `EmbeddingGemma` (~300M) or `Qwen3-Embedding-0.6B` to gate `WAIT / EVOLVE / NEW_SCENE` and match local meme templates ([docs/ml-architecture.md](ml-architecture.md)).
- **Pre-downloaded meme coordinate pack & authentic `genz` components (EN + ES):** ship curated local modern meme/reaction assets with Make It Meme-style anchored text slots, drop boomer slang from existing `genz` defaults, and build genuinely clean internet-native blocks ([docs/packs.md](packs.md)).
- **Hover-only minimal board chrome:** move toolbar, input bar, and card borders behind subtle hover/edge reveal so 100% of resting screen real estate belongs to the AI explanation.
- **Discord voice receiver runtime:** choose `@discordjs/voice` (Node, fits `server/`) vs. `py-cord` when registering the `VITE_DISCORD_CLIENT_ID` Activity for live Discord voice calls.
