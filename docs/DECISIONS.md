# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to build out the unified OpenUI whiteboard before public submission.
- **Name the repository `outdraw` (December 9, 2026):** chosen as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` keeps one primary visual surface rather than splitting into separate Discord vs. classroom apps; five orthogonal controls reshape behavior, components, layout, cadence, and input harness on demand.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after checking both market gaps and leaderboard density. Runs separately from Kolmi in Track 2.
- **Audio-driven board with optional sketch editing (December 9, 2026):** primary input is speech/events interpreted into OpenUI scenes (`SpeechRecognition` or typed/demo turn), while `ExcalidrawBoard` exposes an `Edit sketch` toggle when manual tweaking helps.
- **Environment-agnostic flat neutral identity (December 9, 2026):** uses a Kolmi-inspired warm-neutral monochrome token scale (`--color-bg`..`--color-fg`, Excalifont typography, subtle structural surfaces, no fixed brand accent color) so Discord calls, dark/light projectors, and hackathon slides all fit cleanly.
- **Combinable OpenUI packs with isolated React Excalidraw bridge (December 9, 2026):** hosts `@openuidev/vue-lang` Vue 3 packs (`elastic`, `excali`, `genz`) on one board and lazy-loads `@excalidraw/excalidraw` via `React.createElement` (no JSX compiler conflict with Vue).
- **Live web images & client-captioned memes without brittle scrapers (December 9, 2026):** `WebImage` resolves `/api/image-search` through OpenUI Gateway (optional) -> Wikipedia PageImages -> Openverse -> Wikimedia Commons; `MemeCard` uses cached Imgflip templates rendered with local CSS captions.

## Open

- **Continuous STT upgrade vs. browser `SpeechRecognition`:** wire Deepgram/Whisper server audio chunks once multi-speaker diarization and Firefox/headless browsers are required.
- **Discord voice receiver runtime:** choose `@discordjs/voice` (Node, fits `server/`) vs. `py-cord` when registering the `VITE_DISCORD_CLIENT_ID` Activity for live Discord voice calls.
- **Multi-user room state sync:** broadcast finalized scenes and `HotTakePoll` votes across connected Discord/classroom viewers via SSE or WebSocket rooms.
