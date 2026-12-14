# Roadmap

## Next

- [ ] **Connect Discord for real**: register the application, set the tokens and run through [docs/discord.md](docs/discord.md), first with the bot and a browser, then as an Activity.
- [ ] **Train the gate**: collect a few real Spanish sessions with *Exportar decisiones*, fix the labels and run [ml/train_gate_colab.ipynb](ml/train_gate_colab.ipynb) on a GPU. Compare with `npm run gate:eval` before switching it on.
- [ ] **Spanish voice check**: measure Smart Turn and the gate thresholds on real Spanish speech and adjust `server/gate/cadence.js`.
- [ ] **Browser call check**: try tab audio, the host microphone and screen sharing together in a real call; browser audio availability varies.
- [ ] **Demo video and submission**: record about one minute and submit to Burn The Chat Track 3 before December 20, 2026.

## Ideas, not committed

- [ ] **A board that discovers tools during a conversation**: explore Monid as a way for outdraw to find external capabilities when a conversation needs them. For example, friends discussing a trip ask about flights; the board finds a flight-data tool and draws a comparison. When the conversation turns to weather, it discovers another tool and evolves the same board. The point is to make the board acquire different capabilities in response to the conversation, rather than hard-code one integration per topic.
  - Monid exposes a [semantic discovery API](https://monid.ai/docs/api-reference/discover/semantic-endpoint-search-ranked-cards), an [inspection API](https://monid.ai/docs/api-reference/inspect/get-full-endpoint-details) for schemas and prices, and a [run API](https://monid.ai/docs/api-reference/runs/start-an-endpoint-run). It does not itself decide when outdraw should act or how to render the result. Its documentation does not confirm whether discovery also uses lexical search.
  - Explore how to distinguish a request for external information from ordinary conversation, select and combine tools, and turn results into useful OpenUI scenes without interrupting the speakers. Verify real catalog coverage, latency, costs and source attribution; flight and weather queries are examples, not verified implementations.
  - The official [Reddit Times example](https://github.com/thesysdev/burn-the-chat-cookbook/tree/main/monid/reddit-times) combines Monid data with interactive OpenUI, but uses preselected Reddit endpoints. [Activegraph + Monid](https://github.com/monid-ai/activegraph-monid) demonstrates runtime discovery, selection and execution in a research agent. Neither demonstrates this outdraw interaction.
  - Burn The Chat offers a $1,500 [Best Use of Monid bonus](https://www.burnthechat.com/), available alongside a track prize. The FAQ says to select the bonus on the entry and show Monid in the demo; existing submissions can still integrate it. Treat this as a possible Wildcard direction, not a commitment or an implemented feature.
- Make it Meme's *Same Meme* mode: everyone fills the same template and the call votes.
- A reaction from the call (voice or Discord emoji) counting toward a meme's score.

## Done

- [x] **Landing page and logo**: standalone npm workspace in `apps/landing` with scroll-driven sketches, illustrated rooms and the circled-o logo; the app remains at the repository root.
- [x] **Base app**: Vue 3 + Express + OpenUI Lang with `elastic`, `excali` and `genz` packs, web images, centred and canvas layouts, browser speech and local Whisper input, in-place scene evolution.
- [x] **Gen-Z rewrite**: deadpan lowercase ES/EN voice ([docs/genz-voice.md](docs/genz-voice.md)), eight new blocks, and a local bank of 19 slot-anchored memes with themed packs and reactions.
- [x] **Zero-chrome interface**: only the explanation at rest; controls on edge hover, focus, shortcuts or tap.
- [x] **Wake-up gate**: `WAIT / EVOLVE / NEW_SCENE` with Smart Turn v3.2 and EmbeddingGemma on CPU, `Asiduidad` profiles and teacher whispers ([docs/ml-architecture.md](docs/ml-architecture.md)). Pending: Spanish audio measurements.
- [x] **Training notebook**: 3-class head on YTSeg plus session logs, `int8` ONNX export. Run only in smoke mode.
- [x] **Discord**: Activity handshake with web fallback and a per-speaker voice bridge, tested against a fake voice connection. Pending: real tokens.
- [x] **Shared Discord board**: one connected client generates scenes and the server shares snapshots with the call. Tested with simulated clients; a real Activity test is pending.
- [x] **Browser call capture**: capture a call tab and the host microphone for a single screen-shared board. Permission and cleanup paths are tested with fakes; a real call is pending.
- [x] **Real LLM check**: all three packs in Spanish and English against `gemini-3.8-flash` through Google's OpenAI-compatible endpoint, including every `genz` block and meme slot filling. Fixed what only a real model triggered: nested quotes, invented components and icon names, missing Spanish accents, clipped Excalidraw text and sketches freezing mid-stream.
- [x] **Live polish & image proxy**: preserved hand edits in Excalidraw when leaving edit mode, debounced streaming lookups, proxied remote `WebImage` URLs through `/api/image-proxy` (with private-IP SSRF checks), fixed `speechBuffer` cooldown wakeups and mic/Discord reconnection edges.
- [x] **Live stability**: scenes evolve block by block while streaming, turns run one at a time (speech arriving meanwhile is merged into the next one), and a failed, silent or undrawable answer keeps the last good board, shows a short notice and retries the words once. Closing the mic still transcribes the last sentence. Tested with a fake LLM and fake browser audio; pending a real voice session.
- [x] **Fixes found while verifying**: `Steps`, `Callout` and `DescriptionList` items rendered empty; Excalidraw strokes were invisible in dark mode; the local generator emitted OpenUI the parser rejected.
- [x] **Research**: prototypes, prior art and learning evidence ([docs/prior-art.md](docs/prior-art.md), [docs/research.md](docs/research.md)).
