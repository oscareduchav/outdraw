# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to gather existing prototypes, search-first findings and OpenUI whiteboard experiments before committing to a build.

- **Name the repository `outdraw` (December 9, 2026):** chosen by Jose as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` has one primary face (a live visual board), rather than being split into separate Discord vs. classroom apps; it adapts to wherever the session happens (Discord, classroom, solo study) to accompany explanations visually.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after verifying both market gaps (Meet/Zoom tools focus on corporate minutes, not live OpenUI visual accompaniment across Discord calls and classrooms) and live leaderboard density (only 1 verified Wildcard entry on December 9: `FormulaBurn`). Runs separately from Kolmi in Track 2 (Application).
- **Audio-driven board over forced manual drawing (December 9, 2026):** primary input is live audio interpreted continuously by an LLM to update the board, without requiring users to draw manually.
- **Orthogonal configuration axes (December 9, 2026):** instead of bundling a fixed context preset, `outdraw` separates five independent axes:
  1. **Mode (behavior):** `visualizer` (silently renders what is being discussed) vs. `teacher` (guides, clarifies or checks understanding).
  2. **UI Pack (OpenUI component catalog & aesthetic):** combinable packs such as `elastic` (clean structured diagrams/charts), `excali` (sketchy hand-drawn canvas style) or `genz` (playful meme/reaction visuals).
  3. **Layout (`centered` vs. `canvas`):** either a **centered one-block-per-screen** flow inspired by Kolmi's `RoutePageView` (`rt-snap` scroll-snap slides/scenes you advance through cleanly) or a **spatial `canvas`** view arranging pieces across open space.
  4. **Cadence / depth level:** how often the board intervenes or updates and at what explanation depth.
  5. **Input harness:** where audio/events come from (microphone in class, Discord call/Activity, a live hackathon presentation/pitch, or agent feed).

## Open

- **Default layout and `canvas` behavior:** use `centered` (one-block-per-screen like Kolmi's routes) as the v1 default and make `canvas` an instant switch, or how should spatial nodes organize when `canvas` is active?
- **Visual implementation across packs (`elastic`, `excali`, `genz`):** host all packs in Vue + `elastic-ui` (`Diagram` + `ink` / cards / `rt-snap`) or embed another canvas library for `excali`?
- **Which exact packs & levels ship in v1:** settle the exact first set of UI packs (`elastic`, `excali`, `genz`, etc.) and cadence/level steps before implementation.
- **Primary audio harness for v1:** start with a **Discord Activity + companion voice-receiving bot** (`@discordjs/voice` / `py-cord` + STT, required because Discord's iframe blocks `getUserMedia()`), or start with **direct browser microphone audio** (`SpeechRecognition` / Web Audio -> STT) and add the Discord voice bridge right after?
