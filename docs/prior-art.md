# Prior Art and Building Blocks

Search-first inventory of existing prototypes, reusable repositories and verified external libraries (checked December 9, 2026).

## 1. Prototypes included in this repository

- [prototypes/clase-viva.html](../prototypes/clase-viva.html) (*Clase viva*): single-file HTML/JS prototype that takes either simulated lecture lines or browser microphone input (`SpeechRecognition`), tracks lesson topics and elapsed timing against a script, spawns progressive visual slides, displays private speaker cues (`Al oído`) and toggles a student mobile takeaway panel (`vista alumno`).
- [prototypes/hablas-y-se-genera.html](../prototypes/hablas-y-se-genera.html) (*Hablas y se genera*): interactive visual concept prototype animating spoken phrases into cards, bar charts, timelines and tag chips in real time.

## 2. Related existing repositories (reusable pieces)

- [JoseEstevez520/achega](https://github.com/JoseEstevez520/achega) (MIT): small WebSocket relay (`gateway`, `protocol`, `client`) authenticating independent agents (Node, Python, Go, etc.) and forwarding text or OpenUI JSON payloads without inspecting content. Useful as a lightweight input-harness bus.
- [JoseEstevez520/Kolmi](https://github.com/JoseEstevez520/Kolmi): Vue 3 app using `@openuidev/vue-lang` (`Figure`, `Diagram`, `Chart`, `Steps`, `Artifact`, `CodeWalkthrough`) and `/live/:id` shared note mirroring with follower tracking (`frontend/src/lib/openui/catalog.js`).
- [JoseEstevez520/elastic-ui](https://github.com/JoseEstevez520/elastic-ui): Vue 3 component library already implementing `Diagram`, `Figure`, `DiagramGroup`, `DiagramArea`, `DiagramChip`, `DiagramItem`, `DiagramArrow`, progressive entry animations (`diagram-in`) and hand-drawn `ink` borders powered by `roughjs`.
- [JoseEstevez520/curio](https://github.com/JoseEstevez520/curio) / [JoseEstevez520/AuraNote](https://github.com/JoseEstevez520/AuraNote): inline contextual OpenUI / generative explanations triggered directly from content rather than a chat box.

## 3. External ecosystem (`search-first` verdicts)

| Project / Package | License | Notes | Verdict |
|---|---|---|---|
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | MIT | 137,170 stars; embeddable hand-drawn virtual canvas SDK. Note: not an OpenUI Track 1 Renderer (runs in React/web and renders 2D scenes rather than full OpenUI forms/tables). | **Adopt** for the drawing layer inside an Application or Wildcard app. |
| [clawnify/OpenWhiteboard](https://github.com/clawnify/OpenWhiteboard) | MIT | 3 stars; minimal Excalidraw app template. | **Reference / reuse template ideas.** |
| [discord/embedded-app-sdk](https://github.com/discord/embedded-app-sdk) | MIT | 1,407 stars; runs web apps inside a Discord voice/text channel (`discordsays.com` iframe) with `SPEAKING_START`/`SPEAKING_STOP` and participant lists. **Constraint:** blocks `getUserMedia()`, so live audio capture requires a companion Discord voice bot. | **Adopt** if Discord voice calls are the target harness. |
| `@openuidev/channels` (`thesysdev/openui`, `v0.3.0`) | MIT | Official OpenUI compiler for Discord Components V2, Slack, Teams, Telegram, WhatsApp and rendered charts (`recharts` + `@resvg/resvg-js`). Text/channel cards only (no voice or screen share). | **Adopt** only for text-channel cards back into Discord. |
| [tldraw/tldraw](https://github.com/tldraw/tldraw) & [tldraw/agent-template](https://github.com/tldraw/agent-template) | Custom (`Other`) / MIT template | 51,797 stars; strong AI agent starter kit (`agent-template`), but `tldraw` SDK production/unwatermarked use requires a commercial license. | **Skip for now** in favor of MIT Excalidraw / OpenUI nodes. |
| [ysdragon/StreamBot](https://github.com/ysdragon/StreamBot) / [gabrielmaialva33/discord-video-stream](https://github.com/gabrielmaialva33/discord-video-stream) | MIT / Unspecified | Selfbot WebRTC H264/VP8 video streaming workarounds. Discord's official Bot API does not allow Go Live / video streaming from bots, and selfbots violate Discord ToS. | **Reject** (ToS risk and passive non-interactive video). |
| [SohailElskhawy/ai-live-tutor](https://github.com/SohailElskhawy/ai-live-tutor), [Gaigen/Mutty](https://github.com/Gaigen/Mutty), [hissinger/sync-canvas](https://github.com/hissinger/sync-canvas) | Other / Unspecified | Voice + shared `tldraw` canvas rooms (Gemini Live or LiveKit). None use OpenUI generative components or swappable harnesses. | **Reference only.** |

## 4. Meeting and call AI landscape (checked December 9, 2026)

| Tool / Category | What it actually does | Gap vs. `outdraw` |
|---|---|---|
| **Standard Meet/Zoom notetakers** (Krisp, Notta, Meeting.ai) | Transcribe calls and output post-call summaries, bullet notes, or static mind maps (*Visual Notes*). | Focused on meeting minutes after the call, not live visual teaching/accompaniment with OpenUI widgets. |
| **TalkGraph** (`talkgraph.ai`) | Listens to call/mic audio with speaker diarization and builds a live map of fixed corporate card types (decisions, actions, risks, open questions). | Corporate meeting tracker with rigid card types; no OpenUI interactive components, sketching or tutor dial. |
| **Zoom AI Companion + Whiteboard / Meet add-ons** (*Whiteboard AI Diagrams*) | Generates sticky notes, flowcharts or mind maps inside Zoom Whiteboard or Meet add-ons from prompts or transcripts. | Tied to Zoom/Google Meet meetings; not portable across Discord calls, classrooms and agent harnesses. |
| **CoHive** (`cohive.org`) | Local desktop overlay capturing call audio and screen context for private meeting assistance. | Private text/prompt overlay for the user, not a shared visual board. |
| **Burn The Chat Wildcard snapshot** (Dec 9, 2026, `22:25 UTC`) | Out of `227` makers and `21` listed builds, only `2` are in Wildcard (`1` verified: `FormulaBurn` compiling OpenUI Lang into offline Excel/Calc formulas; `1` unverified generic chat app). | Wide-open Track 3 field as long as the 1-minute demo clearly showcases OpenUI in an unexpected live context (such as a Discord call or live accompaniment without a chat UI) rather than looking like a generic meeting summarizer. |
