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
- Backend: Express server in [server/index.js](server/index.js) serving `/api/board/stream`, `/api/image-search`, `/api/memes/match`, and `/api/memes/templates`.
- Check changes after edits with `npm test` and `npm run build`. Keep [ROADMAP.md](ROADMAP.md) aligned with implemented behavior.
