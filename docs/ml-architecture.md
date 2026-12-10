# ML Architecture and the Wake-Up Gate

During continuous speech, turning every short pause into a new board creates slide spam. outdraw puts a local gate between transcription and the LLM.

## 1. The three layers

| Layer | Role | Output |
|---|---|---|
| **1. Voice → text** | Browser VAD + local Whisper, or the Discord bot per speaker | Transcript segments, pause length |
| **2. Gate** (`/api/gate`) | Rules + local ONNX models decide whether the board should change | `WAIT`, `EVOLVE`, `NEW_SCENE` |
| **3. Generator** | LLM (or the local fallback) writes or updates the OpenUI board | OpenUI Lang stream |

Typed text and the demo button skip the gate: they are explicit requests.

## 2. The gate as implemented

`server/gate/policy.js` is a pure function. Each model only sharpens a signal the rules can already approximate, so it keeps working when nothing is downloaded.

| Signal | Source | Without the model |
|---|---|---|
| Filler, unfinished sentence, announced topic change | Bilingual rules in `server/text.js` | (rules only) |
| Has the speaker finished? | [`pipecat-ai/smart-turn`](https://huggingface.co/pipecat-ai/smart-turn-v3) v3.2, int8 ONNX on the audio (`/api/turn`, BSD-2) | Punctuation and dangling words |
| Is this still the same topic? | [EmbeddingGemma](https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX) `q4` ONNX, cosine against the current scene (Gemma licence) | Only announced changes split |
| Optional trained 3-class head | `ml/train_gate_colab.ipynb`, via `OUTDRAW_GATE_MODEL` | Not used |

The decision order: filler → wait. Mid-sentence, short pause, too few words or just updated → wait. Long silence or a very long monologue forces a release. Then: first sentence or announced topic change → new scene; similarity below the threshold → new scene; otherwise evolve.

### Cadence (`Asiduidad`)

| | `Baja` | `Media` | `Continua` |
|---|---|---|---|
| New words needed | 22 | 8 | 4 |
| Pause that ends a thought | 1.4 s | 0.7 s | 0.4 s |
| Quiet period after an update | 20 s | 6 s | 1.5 s |
| Forced release after silence | 12 s | 6 s | 3 s |
| Topic-shift similarity threshold | 0.40 | 0.43 | 0.44 |
| Teacher whisper at most every | 180 s | 90 s | 45 s |

Values live in `server/gate/cadence.js`, shared by the server, the browser speech buffer and the teacher whispers.

## 3. What was measured

On a 6-core Linux container, CPU only (December 2026):

| | Observed |
|---|---|
| EmbeddingGemma `q4` | ~200 MB download, 110–200 ms per short sentence, ~510 MB process memory, 4 s to load |
| Smart Turn v3.2 | 8.7 MB, ~230–300 ms per decision including the mel features, one thread |
| Gate without models | under 5 ms |

- **Topic similarity:** over 24 hand-written ES/EN pairs with the `task: sentence similarity` prefix, same-topic sentences scored 0.45–0.74 and unrelated ones 0.26–0.44. The margin is thin, which is why announced changes are detected by rules too.
- **Test transcripts** (`tests/fixtures/sessions.json`, noisy ES+EN lecture and Discord speech): rules alone match 22/23 expected decisions, with models 23/23. The thresholds were tuned on this kind of material, so treat it as a regression test, not a benchmark.
- **Smart Turn on real speech:** a finished sentence scores above 0.9 and a cut-off phrase below 0.1 on the English sample in the tests. Spanish audio has not been measured here.
- **Browser, end to end:** a fake microphone playing that sample through a real local Whisper produced `WAIT`, `WAIT`, then one `NEW_SCENE` containing all three fragments.

## 4. Training your own gate

The notebook [`ml/train_gate_colab.ipynb`](../ml/train_gate_colab.ipynb) fine-tunes `intfloat/multilingual-e5-small` (MIT) with a 3-class head over the text plus four timing features, and exports `int8` ONNX.

- **Data:** [YTSeg](https://huggingface.co/datasets/retkowski/ytseg) chapter boundaries (English, **CC BY-NC-SA 4.0**, so treat the model as non-commercial), a small synthetic Spanish seed, and your own session logs.
- **Your logs:** open the side panel (`T`) after talking and press *Exportar decisiones*. Fix wrong labels by hand, upload the file next to the notebook. See `ml/session_log.example.jsonl`.
- **Loss:** class-weighted cross-entropy with an extra penalty for false `NEW_SCENE`.
- **Install:** unzip the result into `ml/artifacts/outdraw-gate` and start with `OUTDRAW_GATE_MODEL=ml/artifacts/outdraw-gate`.

The notebook has been executed start to finish in smoke mode (tiny random encoder, a few videos), and the exported model loaded in Node with identical probabilities to Python. **The real training run has not happened**, so there are no accuracy figures yet.

## 5. Research notes (checked December 2026)

- **End-of-turn:** [`livekit/turn-detector`](https://huggingface.co/livekit/turn-detector) v1.1 reports lower false cut-off rates on `eot-bench` than Smart Turn, at a much larger size. Smart Turn was chosen for its 8 MB footprint. Both predict only whether an utterance ended, not whether the topic changed.
- **Embedding alternatives under ~600M:** `Qwen3-Embedding-0.6B` (Apache 2.0, larger ONNX weights: ~600 MB int8), `Nomic Embed v2 MoE`, `LiquidAI LFM2.5-Embedding-350M`.
- **Online segmentation:** MiniSeg / YTSeg (Retkowski et al., EACL 2024), *Reading Between the Waves* (text plus pause/prosody cues).
