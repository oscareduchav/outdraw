# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to gather existing prototypes, search-first findings and OpenUI whiteboard experiments before committing to a build.

- **Name the repository `outdraw` (December 9, 2026):** chosen by Jose as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` has one primary face (a live visual board), rather than being split into separate Discord vs. classroom apps; it adapts to wherever the session happens (Discord, classroom, solo study) to accompany explanations visually.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after verifying both market gaps (Meet/Zoom tools focus on corporate minutes, not live OpenUI visual accompaniment across Discord calls and classrooms) and live leaderboard density (only 1 verified Wildcard entry on December 9: `FormulaBurn`). Runs separately from Kolmi in Track 2 (Application).
- **Audio-driven board over manual drawing (December 9, 2026):** primary interaction is live audio interpreted continuously by an LLM to update the board, without freehand drawing by users on top.
- **Drop Excalidraw for v1; build with HTML/Vue + OpenUI (`elastic-ui` `Diagram` / `ink`) (December 9, 2026):** since manual freehand drawing is out of scope, reusing `elastic-ui`'s existing hand-drawn `ink` (`roughjs`) diagrams, `diagram-in` step animations and `@openuidev/vue-lang` components keeps labels legible and avoids building on Excalidraw's editor UI.

## Open

- **Tutor mode and interruption dial:** how should the board balance silent visual accompaniment vs. tutor intervention (an adjustable interruption level from silent drawing -> subtle margin hints -> active interactive check-ins)?
- **Primary audio harness for v1:** start with a **Discord Activity + companion voice-receiving bot** (`@discordjs/voice` / `py-cord` + STT, required because Discord's iframe blocks `getUserMedia()`), or start with **direct browser microphone audio** (`SpeechRecognition` / Web Audio -> STT) and add the Discord voice bridge right after?
- **Simple harness presets vs. multi-user sync:** keep presets minimal (input source + system prompt + model + OpenUI component set) so switching context stays lightweight.
