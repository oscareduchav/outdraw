# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to gather existing prototypes, search-first findings and OpenUI whiteboard experiments before committing to a build.

- **Name the repository `outdraw` (December 9, 2026):** chosen by Jose as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` has one primary face (a live visual board), rather than being split into separate Discord vs. classroom apps; it adapts to wherever the session happens (Discord, classroom, solo study) to accompany explanations visually.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after verifying both market gaps (Meet/Zoom tools focus on corporate minutes, not live OpenUI visual accompaniment across Discord calls and classrooms) and live leaderboard density (only 1 verified Wildcard entry on December 9: `FormulaBurn`). Runs separately from Kolmi in Track 2 (Application).
- **Audio-driven board over forced manual drawing (December 9, 2026):** primary input is live audio interpreted continuously by an LLM to update the board, without requiring users to draw manually.
- **Swappable OpenUI component packs per context (December 9, 2026):** changing the harness/mode swaps the active OpenUI component catalog (for example, a teaching pack with `Diagram`/`Chart`/`Steps`/`CodeWalkthrough` vs. a Discord friends pack with meme images, live reactions, polls and playful cards).

## Open

- **Drawing canvas vs. HTML/Vue OpenUI surface:** Jose still likes the feel of a real drawing canvas (`outdraw`) even when audio drives it; keep open whether v1 hosts OpenUI packs over an **Excalidraw / freehand canvas** (so optional doodles work too) or **HTML/Vue `elastic-ui` (`Diagram` + `ink`)** with spatial cards.
- **Tutor mode and interruption dial:** how should the board balance silent visual accompaniment vs. tutor intervention (an adjustable interruption level from silent drawing -> subtle margin hints -> active interactive check-ins)?
- **Primary audio harness for v1:** start with a **Discord Activity + companion voice-receiving bot** (`@discordjs/voice` / `py-cord` + STT, required because Discord's iframe blocks `getUserMedia()`), or start with **direct browser microphone audio** (`SpeechRecognition` / Web Audio -> STT) and add the Discord voice bridge right after?
- **Simple harness presets vs. multi-user sync:** keep presets minimal (input source + OpenUI component pack + prompt/model) so switching context stays lightweight.
