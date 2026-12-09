# AGENTS.md

Workspace for **cueboard**, an OpenUI smart whiteboard driven by configurable input harnesses (classroom microphone, Discord Activity, chat or external agents) for visualizing and teaching live.

## What's here

- `README.md` and `README.es.md`: project overview and quick links.
- `ROADMAP.md`: next milestones, open scope and completed imports.
- `prototypes/`: working local HTML prototypes imported as baselines (`clase-viva.html`, `hablas-y-se-genera.html`).
- `docs/`: verified prior art (`prior-art.md`), distilled whiteboard/GenUI research (`research.md`) and decision log (`DECISIONS.md`).

## Working here

This repository currently holds HTML prototypes and Markdown documentation only. No build step or test suite is configured yet.

Open any file in `prototypes/` directly in a browser or serve locally:

```bash
python3 -m http.server 8080
```

## Rules

- Keep everything in English (code, comments, docs and commits), except `README.es.md`. Edit both README files in the same commit when changing overview claims.
- Use Conventional Commits with no co-author or AI attribution lines.
- Never commit secrets, tokens, local filesystem paths, hostnames or private infrastructure details. Machine-specific setup goes in `LOCAL.md` (gitignored).
- Document only what actually exists in the repository today; proposals and unconfirmed directions go in `docs/DECISIONS.md` under `## Open` as questions.
- Keep `ROADMAP.md` in sync with code or prototype changes.
