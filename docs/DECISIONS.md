# Decisions

## Made

- **Keep the repository private during exploration (December 9, 2026):** created as a private repository to gather existing prototypes, search-first findings and OpenUI whiteboard experiments before committing to a build.

- **Rename repository from `pizarra` to `cueboard` (December 9, 2026):** switched to a short English name (`cue` + `board`) matching the audio/context-to-board workflow.

## Open

- **Hackathon scope and independence:** should `cueboard` be built as a separate **Track 3 (Wildcard)** submission alongside Kolmi (Track 2 Application), or wait until after Kolmi's scope is shipped?
- **Primary input harness for v1:** start with **Discord Activity** (`discord/embedded-app-sdk`) in a voice call, **classroom live audio** (`clase-viva.html` evolution), or a browser board with selectable mock/live harnesses?
- **Audio input inside Discord:** Discord's Activity iframe (`discordsays.com`) blocks `navigator.mediaDevices.getUserMedia()`. Should Discord mode pair with a normal **voice-receiving bot + STT** (`@discordjs/voice` / `py-cord`), or drive the board from in-Activity controls, `SPEAKING_START` events and channel text first?
- **Visual surface choice:** combine **Excalidraw (MIT)** with OpenUI Lang overlays, use **Rough.js** progressive SVG shapes, or render structured OpenUI spatial cards directly on a shared canvas?
- **Simple harness presets vs. multi-user sync:** keep presets minimal (input source + system prompt + model + OpenUI component set) so switching context stays lightweight.
