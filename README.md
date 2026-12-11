<p align="center">
  <img src="assets/logo.svg" alt="outdraw" width="104">
</p>

<h1 align="center">outdraw</h1>

<p align="center">
  <strong>outdraw turns a conversation into a board that draws itself while people talk.</strong>
</p>

<p align="center">
  For a class, a Discord call with friends or a live pitch. Built for Burn the Chat.
</p>

<p align="center">
  <a href="docs/packs.md"><img src="https://img.shields.io/badge/Docs-Read-1d1d1b?style=flat-square&logo=readthedocs&logoColor=white" alt="Documentation"></a>
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/Roadmap-Status-1d1d1b?style=flat-square&logo=githubprojects&logoColor=white" alt="Roadmap"></a>
  <a href="https://www.burnthechat.com"><img src="https://img.shields.io/badge/Built%20for-Burn%20the%20Chat%20%C2%B7%20Track%203-ff4d1c?style=flat-square&logo=fireship&logoColor=ffc531&labelColor=140d0a" alt="Burn the Chat, track 3"></a>
</p>

<p align="center">
  <a href="#run-it-locally">Run locally</a> ·
  <a href="https://outdraw-landing.vercel.app">Landing</a> ·
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <img src="assets/readme/said.png" alt="A spoken sentence about a bot is circled and underlined, and below it a small diagram connects reads the error, decides and tries again" width="100%">
</p>

> **Status: working prototype.** The web app, board generation with a real LLM, the local ONNX models and the browser mic path run today. The Discord bot has only been tested against a fake voice connection, and the gate training notebook has only been run in its small smoke-test mode.

## What is outdraw?

Most generative UI lives in a message feed. When a teacher explains something aloud, or friends argue about it on a call, a feed buries the structure of what is being said. outdraw replaces the feed with one board that draws what you are saying while you say it.

At rest the screen shows the explanation and nothing else. Controls appear when you reach for an edge.

<p align="center">
  <img src="assets/readme/rooms.png" alt="Illustration of a Discord call where the live board shows a receipt of who owes what" width="100%">
  <br><sub>Illustration from the landing page: the same voice in a Discord call.</sub>
</p>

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
npm run dev            # app on http://localhost:5173, API on 127.0.0.1:3001
npm run dev:landing    # landing page on port 5174
```

Without an API key or the optional models, outdraw still runs with its local generator and text rules. Voice, models, controls and checks are in [docs/running.md](docs/running.md).

## Documentation

- [docs/running.md](docs/running.md): setup, voice, models, controls and checks.
- [docs/packs.md](docs/packs.md): every component in the three packs, the meme bank and web images.
- [docs/genz-voice.md](docs/genz-voice.md): how the Gen-Z pack writes in Spanish and English, with sources.
- [docs/ml-architecture.md](docs/ml-architecture.md): the gate, its models, measured behaviour and training.
- [docs/discord.md](docs/discord.md): Activity and voice bot setup.
- [docs/visual-inspiration.md](docs/visual-inspiration.md): visual research behind the landing and the logo.
- [docs/DECISIONS.md](docs/DECISIONS.md): decisions and open questions.
- [ROADMAP.md](ROADMAP.md): what is done and what is next.
