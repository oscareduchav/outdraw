# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to gather existing prototypes, search-first findings and OpenUI whiteboard experiments before committing to a build.

- **Name the repository `outdraw` (December 9, 2026):** chosen by Jose as a short English name with punch for beating plain text chat with live drawing and OpenUI boards.
- **Single-board companion identity (December 9, 2026):** `outdraw` has one primary face (a live visual board), rather than being split into separate Discord vs. classroom apps; it adapts to wherever the session happens (Discord, classroom, solo study) to accompany explanations visually.
- **Target Burn The Chat Track 3 (Playing with Fire / Wildcard) (December 9, 2026):** confirmed after verifying both market gaps (Meet/Zoom tools focus on corporate minutes, not live OpenUI visual accompaniment across Discord calls and classrooms) and live leaderboard density (only 1 verified Wildcard entry on December 9: `FormulaBurn`). Runs separately from Kolmi in Track 2 (Application).

## Open

- **Tutor mode and interruption dial:** how should the board balance silent visual accompaniment vs. tutor intervention (an adjustable interruption level from silent drawing -> subtle margin hints -> active interactive check-ins)?
- **Primary input harness for v1:** start with **Discord Activity** (`discord/embedded-app-sdk`) in a voice call, **classroom live audio** (`clase-viva.html` evolution), or a browser board with selectable mock/live harnesses?
- **Audio input inside Discord:** Discord's Activity iframe (`discordsays.com`) blocks `navigator.mediaDevices.getUserMedia()`. Should Discord mode pair with a normal **voice-receiving bot + STT** (`@discordjs/voice` / `py-cord`), or drive the board from in-Activity controls, `SPEAKING_START` events and channel text first?
- **Visual surface choice:** combine **Excalidraw (MIT)** with OpenUI Lang overlays, use **Rough.js** progressive SVG shapes, or render structured OpenUI spatial cards directly on a shared canvas?
- **Simple harness presets vs. multi-user sync:** keep presets minimal (input source + system prompt + model + OpenUI component set) so switching context stays lightweight.
