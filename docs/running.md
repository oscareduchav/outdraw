# Running outdraw

## Setup

Needs Node 22.12 or newer.

```bash
npm install
npm run models:download   # optional, about 220 MB: topic detection, meme matching, end-of-turn
cp .env.example .env      # optional: without LLM_API_KEY the local generator is used
npm run dev
```

Open `http://localhost:5173`. The API listens on `127.0.0.1:3001`.

This repository contains the app at the root and a separate landing page in `apps/landing`.
Run the landing with `npm run dev:landing` (port 5174); `npm run build` builds both projects,
and `npm run build:landing` builds only the landing.

For voice, outdraw uses a Whisper server at `WHISPER_URL` (not included in this repo) that answers `GET /health` and `POST /transcribe?lang=es` with `{"text": "..."}`. Without one, the mic falls back to the browser's `SpeechRecognition`. Speech is transcribed in Spanish; open the app with `?lang=en-US` to speak English.
The browser-call mode requires Whisper and a browser that can share the selected tab's audio.

Without the downloaded models everything still works: the gate uses its text rules and memes are matched by keywords.

## Controls

| Do this | To |
|---|---|
| Move to the top edge | Change mode, packs, layout, cadence, depth, harness, mic, theme |
| Move to the bottom edge | Type a sentence, force a new scene, open notes, clear |
| `H` | Pin or hide the controls |
| `/` | Type |
| `M` / `N` / `T` / `D` | Mic / new scene / notes and transcript / demo sentence |
| `↑` `↓` | Previous or next scene |

On touch screens, tap an edge.

## Verify

```bash
npm test             # unit and integration tests; model tests skip until downloaded
npm run build
npm run gate:eval    # every gate decision on the test transcripts, rules vs models
```
