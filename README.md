<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw turns live speech, Discord calls and agent streams into shared OpenUI boards for visualizing and teaching instead of typing in a chat box.</strong>
</p>

<p align="center">
  For classrooms, friend calls on Discord, live hackathon pitches, or any session where you swap the input harness without rebuilding the board.
</p>

<p align="center">
  <a href="#run-it-locally">Run it locally</a> · <a href="README.es.md">Español</a> · <a href="docs/packs.md">UI packs</a> · <a href="ROADMAP.md">Roadmap</a>
</p>

> **Status: working prototype.** The web app, board generation with a real LLM, the local ONNX models and the browser mic path run today. The Discord bot has only been tested against a fake voice connection, and the gate training notebook has only been run in its small smoke-test mode.

## What is outdraw?

Most generative UI lives in a message feed. When a teacher explains something aloud, or friends argue about it on a call, a feed buries the structure of what is being said. outdraw replaces the feed with one board that draws what you are saying while you say it.

At rest the screen shows the explanation and nothing else. Controls appear when you reach for an edge.

## How it works

| Step | What happens | Code |
|---|---|---|
| **Listen** | The browser mic (chunked and sent to a local Whisper server) or a Discord bot that hears each speaker separately | [audioHarness.js](src/lib/harnesses/audioHarness.js), [discordVoice.js](server/discordVoice.js) |
| **Decide** | A local gate answers `WAIT`, `EVOLVE` or `NEW_SCENE`, so a pause for breath does not become a new slide | [server/gate/](server/gate/policy.js), [docs/ml-architecture.md](docs/ml-architecture.md) |
| **Draw** | An OpenAI-compatible LLM streams OpenUI Lang. Without an API key a local generator produces real boards | [promptBuilder.js](server/promptBuilder.js), [fallbackOpenUI.js](server/fallbackOpenUI.js) |
| **Show** | A board you can read from the back of the room, centred one scene at a time or as a spatial wall | [App.vue](src/App.vue) |

## What you can do today

- **Talk and watch the board build.** The gate joins half sentences, ignores filler in Spanish and English, and opens a new scene when the topic changes.
- **Keep the board while it changes.** A scene updates block by block as the answer streams. Sentences are handled one at a time, and if the model fails or sends something that cannot be drawn, the last good board stays and a short notice says so.
- **Pick how it draws.** Combine **Elastic** (diagrams, charts, steps), **Excalidraw** (editable sketches) and **Gen-Z** (memes, receipts, tier lists, icebergs, bingo, DM threads and more).
- **Drop a meme that fits.** 19 local templates from public domain art, CC0 photos and original drawings, with anchored text boxes and upvote, meh and downvote reactions.
- **Teach with a whisper.** In `Profe` mode, short private cues suggest a check-in question or a pause, spaced by the `Asiduidad` setting.
- **Follow a browser call.** One person can capture a call tab and their microphone, then share the board on screen. Audio capture depends on the browser and has not been tested with a real call yet ([setup](docs/discord.md)).
- **Run it in Discord.** Participants share one voice-driven board, fed by a companion bot ([setup and test status](docs/discord.md)).
- **Train your own gate.** Export the app's decisions, correct them and fine-tune a model with the [Colab notebook](ml/train_gate_colab.ipynb).

## Run it locally

Needs Node 22.12 or newer.

```bash
npm install
npm run models:download   # optional, about 220 MB: topic detection, meme matching, end-of-turn
cp .env.example .env      # optional: without LLM_API_KEY the local generator is used
npm run dev
```

Open `http://localhost:5173`. The API listens on `127.0.0.1:3001`.

For voice, outdraw uses a Whisper server at `WHISPER_URL` (not included in this repo) that answers `GET /health` and `POST /transcribe?lang=es` with `{"text": "..."}`. Without one, the mic falls back to the browser's `SpeechRecognition`.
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

## Documentation

- [docs/packs.md](docs/packs.md): every component in the three packs, the meme bank and web images.
- [docs/genz-voice.md](docs/genz-voice.md): how the Gen-Z pack writes in Spanish and English, with sources.
- [docs/ml-architecture.md](docs/ml-architecture.md): the gate, its models, measured behaviour and training.
- [docs/discord.md](docs/discord.md): Activity and voice bot setup.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisions and open questions.
- [docs/prior-art.md](docs/prior-art.md) and [docs/research.md](docs/research.md): earlier research.
- [ROADMAP.md](ROADMAP.md): what is done and what is next.
