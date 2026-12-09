<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw turns live speech, Discord calls and agent streams into shared OpenUI boards for visualizing and teaching instead of typing in a chat box.</strong>
</p>

<p align="center">
  For classrooms, friend calls on Discord, live hackathon pitches, or any session where you swap the input harness without rebuilding the board.
</p>

<p align="center">
  <a href="README.es.md">Español</a> · <a href="docs/packs.md">UI Packs</a> · <a href="ROADMAP.md">Roadmap</a>
</p>

> **Status: working base app.** `outdraw` runs today as a Vue 3 + OpenUI Lang (`@openuidev/vue-lang`) + Express app with three combinable UI packs (`elastic`, `excali`, `genz`), live internet image resolution (`WebImage`), centered and spatial canvas views, Web Speech mic capture, and zero-config demo/LLM streaming.

## What is outdraw?

Most generative UI apps live inside a linear message feed. When a teacher explains a topic aloud or friends discuss an idea on a call, linear chat hides the shared structure. **outdraw** flips that surface into a live spatial board powered by OpenUI and drawing primitives, decoupling the **visual board** from the **harness** feeding it (browser mic, planned Discord Activity + voice bridge, or presentation cues) and five orthogonal controls.

## How it works

| Layer | Purpose | Current status |
|---|---|---|
| **Visual board** | Neutral monochrome board supporting **Centrado** (scroll-snap one scene per screen) and **Canvas** (zoomable spatial wall) | Implemented in [src/App.vue](src/App.vue), [SceneCentered.vue](src/components/SceneCentered.vue), [SceneCanvas.vue](src/components/SceneCanvas.vue) |
| **UI packs** | Combinable OpenUI Lang catalogs: **Elastic** (`elastic-ui` + Rough.js `ink`), **Excalidraw** (`@excalidraw/excalidraw` + Mermaid), **Gen-Z / Memes** (Imgflip templates, stickers, polls, vibe check), plus shared `WebImage` | Implemented in [src/lib/openui/packs/](src/lib/openui/packs/index.js) ([docs/packs.md](docs/packs.md)) |
| **Live web visuals** | `WebImage` occasional lookup via OpenUI Gateway -> Wikipedia PageImages -> Openverse -> Wikimedia Commons | Implemented in [server/imageSearch.js](server/imageSearch.js) and [server/memes.js](server/memes.js) |
| **LLM / SSE stream** | Streams OpenUI Lang over `/api/board/stream` (`LLM_API_KEY` or fallback), evolving the active scene in place unless topic shifts | Implemented in [server/index.js](server/index.js), [promptBuilder.js](server/promptBuilder.js), [fallbackOpenUI.js](server/fallbackOpenUI.js) |
| **Input harnesses** | Local Whisper VAD chunked mic (`/api/transcribe`) + live captions + `SpeechRecognition` fallback + presets + Discord stub | Wired in [src/lib/harnesses/](src/lib/harnesses/audioHarness.js); ML turn/topic gate planned in [docs/ml-architecture.md](docs/ml-architecture.md) |

## Configuration axes

1. **Mode:** `Visualizador` (pure visual accompaniment) or `Profe` (teaching cues and understanding checks).
2. **UI Pack (combinable):** `Elastic`, `Excalidraw`, `Gen-Z / Memes`.
3. **Layout:** `Centrado` (full-screen snap scenes) or `Canvas` (spatial pan/zoom columns).
4. **Asiduidad & Nivel:** cadence (`Baja`, `Media`, `Continua`) and depth (`Simple`, `Técnico`) passed directly into prompt & fallback selection.
5. **Harness:** `Micro / Clase`, `Discord`, or `Presentación`.

## Run locally

```bash
npm install
cp .env.example .env   # optional: leave LLM_API_KEY empty for offline/fallback SSE mode
npm run dev
```

This starts the Express API on `http://127.0.0.1:3001` and the Vite app on `http://localhost:5173`.

## Verify

```bash
npm test
npm run build
```

## Documentation

- [docs/packs.md](docs/packs.md): catalog of `elastic`, `excali`, `genz`, and `WebImage` / meme resolution.
- [docs/ml-architecture.md](docs/ml-architecture.md): 3-layer ML wake-up gate (`Whisper` -> `Turn/Topic Gate` -> `OpenUI LLM`), 2025–2026 SOTA models, meme RAG reuse, and local/cloud training split.
- [docs/DECISIONS.md](docs/DECISIONS.md): confirmed architectural decisions and open questions.
- [docs/prior-art.md](docs/prior-art.md): existing prototypes, reusable repositories and OSS evaluation (`Excalidraw`, `tldraw`, Discord Activities).
- [docs/research.md](docs/research.md): distilled research on hand-drawn generative UI, diagram legibility and collaborative Blackboard canvases.
- [ROADMAP.md](ROADMAP.md): completed base milestones and upcoming real-time harnesses (`STT`, Discord voice bot, multi-user sync).
