<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw turns live speech, Discord calls and agent streams into shared OpenUI boards for visualizing and teaching instead of typing in a chat box.</strong>
</p>

<p align="center">
  For classrooms, friend calls on Discord, live hackathon pitches, or any session where you swap the input harness without rebuilding the board.
</p>

<p align="center">
  <a href="README.es.md">Español</a>
</p>

> **Status: prototyping and research.** This repository currently collects working HTML prototypes, verified ecosystem findings and open architectural decisions. No unified runtime app is built yet.

## What is outdraw?

Most generative UI apps live inside a linear message feed. When a teacher explains a topic aloud or friends discuss an idea on a call, linear chat hides the shared structure. **outdraw** flips that surface into a live spatial board powered by OpenUI and drawing primitives, decoupling the **visual board** from the **harness** feeding it (microphone, Discord call, or agent bus) and the preset options (prompt, model, and active components).

## How it works

| Layer | Purpose | Current status |
|---|---|---|
| **Visual board** | Spatial canvas + OpenUI diagrams, cards, charts and live takeaways | Prototyped in `prototypes/` (`Clase viva` + `Hablas y se genera`) |
| **Input harness** | Swappable source feeding the session (classroom mic, Discord Activity + optional voice bot, WebSocket agent relay) | Evaluated in [docs/prior-art.md](docs/prior-art.md); not wired yet |
| **Configuration axes** | **Mode** (`visualizer` vs. `teacher`), **UI pack** (`elastic`, `excali`, `genz`), **layout** (`centered` blocks like Kolmi routes vs. spatial `canvas`), and **cadence / depth level** | Defined in [docs/DECISIONS.md](docs/DECISIONS.md); not wired yet |

## What is here today

- **Includes** [prototypes/clase-viva.html](prototypes/clase-viva.html), a working HTML prototype (`Clase viva`) with Web Speech API (`SpeechRecognition`) and lecture playback, topic timing tracking, live slide generation, speaker whisper cues and a toggleable student view.
- **Includes** [prototypes/hablas-y-se-genera.html](prototypes/hablas-y-se-genera.html), a visual prototype demonstrating real-time speech turning into charts, timelines and structured cards.
- **Documents** verified external building blocks (`@openuidev/channels`, `excalidraw/excalidraw`, `discord/embedded-app-sdk`) and internal prior work in [docs/prior-art.md](docs/prior-art.md).
- **Consolidates** distilled research on sketchy/hand-drawn generative UI (`Rough.js`, `Excalidraw`, legibility tradeoffs) and Level 4 shared-canvas collaboration in [docs/research.md](docs/research.md).

## Run the prototypes locally

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/prototypes/clase-viva.html` or `http://localhost:8080/prototypes/hablas-y-se-genera.html`.

## Documentation

- [docs/prior-art.md](docs/prior-art.md): existing prototypes, reusable repositories and search-first OSS evaluation (`Excalidraw`, `tldraw`, Discord Activities).
- [docs/research.md](docs/research.md): distilled research on hand-drawn generative UI, diagram legibility and collaborative Blackboard canvases.
- [docs/DECISIONS.md](docs/DECISIONS.md): confirmed decisions and open questions.
- [ROADMAP.md](ROADMAP.md): next steps for choosing a target harness and building the OpenUI app.
