# Repository Guidelines (`outdraw`)

## Language & Communication

- Write all code, comments, documentation, commit messages, PRs, and issues in **English**.
- Maintain [README.md](README.md) and [README.es.md](README.es.md) together when changing setup, features, or architecture.

## Scope & Hygiene

- This repository is private while exploring **outdraw** for Burn The Chat (Track 3: Playing with Fire / Wildcard).
- Keep the visual identity **flat, clean, and warm-neutral** (`--color-bg`..`--color-surface-raised`, monochrome accent tokens in [src/style.css](src/style.css)); never bake in a strong brand accent color because `outdraw` adapts to any host context (classroom, Discord, live pitch).
- **Never** commit secrets, API keys, `.env`, local machine filesystem paths, or personal notes.
- Only cite verified URLs, repositories, packages, and checks that were actually observed in the current workspace or tool outputs.

## Architecture & Commands

- Frontend: Vite + Vue 3 + `@openuidev/vue-lang` + `elastic-ui` (vendored in `vendor/`) + `@excalidraw/excalidraw` (lazy React bridge in [src/lib/excalidraw/mountExcalidraw.js](src/lib/excalidraw/mountExcalidraw.js)).
- Landing: standalone Vite workspace in `apps/landing/`; `npm run dev:landing` serves it and `npm run build` builds it alongside the app.
- Backend: Express server in [server/index.js](server/index.js) serving `/api/board/stream`, `/api/gate`, `/api/turn`, `/api/transcribe`, `/api/image-search`, `/api/memes/*`, `/api/voice/feed` and `/api/discord/token`.
- Board turns: [src/lib/board/](src/lib/board/session.js) queues turns, merges streaming answers block by block and validates them before they replace a scene.
- Gate: [server/gate/](server/gate/policy.js) (rules + optional local ONNX models, `npm run models:download`); training in `ml/`.
- Discord: bridge in [server/discordVoice.js](server/discordVoice.js), bot in [server/discordBot.js](server/discordBot.js), setup in [docs/discord.md](docs/discord.md).
- Check changes after edits with `npm test` and `npm run build`. Keep [ROADMAP.md](ROADMAP.md) aligned with implemented behavior.

## Rules that are easy to break

- Everything the board shows at rest is the explanation. New controls go in a reveal dock or `.od-reveal`, never as permanent chrome.
- A scene only changes for something that renders: board updates go through `src/lib/board/`, and the server sends `event: error` instead of a local fallback when a board already exists.
- `genz` copy is lowercase and deadpan in the speaker's language; [server/genzVoice.js](server/genzVoice.js) lists what not to write and the tests enforce it.
- Meme images must be public domain, CC0 or original, with the source recorded in `server/memeBank.json`.
- Humnet content is cited only: its terms forbid using it to train models.
- The input encoding in `server/gate/trainedHead.js` and the notebook must stay identical (`tests/notebook.test.mjs`).
