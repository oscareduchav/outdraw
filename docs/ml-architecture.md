# ML Architecture & Streaming Wake-Up Gate

During continuous classroom or Discord voice sessions, transcribing every short acoustic pause into a brand-new board scene creates slide spam and breaks reading flow. **outdraw** addresses this in two layers: immediate **in-place scene evolution** (`src/App.vue` + `server/promptBuilder.js`) already shipped in the base app, and a **3-layer cascaded ML pipeline** planned for automatic pacing and zero-waste triggers.

## 1. 3-Layer Cascaded Pipeline

| Layer | Role | Target Latency | Outputs |
|---|---|---|---|
| **1. Acoustic VAD + Whisper** | Captures speech segments cleanly without cloud browser speech dependencies (`faster-whisper small int8` or Whisper endpoint) | `~100–350 ms` | Sliding transcript buffer + inter-turn pause duration (`ms`) |
| **2. Turn + Semantic Policy Gate** | Local compact ML gate evaluating whether speech finished a thought and whether the board should change | `~15–50 ms` (CPU ONNX) | `0 = WAIT` (filler/pause), `1 = EVOLVE` (enrich current scene), `2 = NEW_SCENE` (topic boundary) |
| **3. OpenUI Generator LLM** | Cloud/API LLM generating or evolving `Board([...])` OpenUI Lang | `~1–3 s` (only when Layer 2 emits `1` or `2`) | Streamed OpenUI scene |

The Layer 2 gate maps directly onto the **`Asiduidad` (`cadence`)** control (`low`, `medium`, `live`) by adjusting trigger thresholds with hysteresis.

## 2. Verified SOTA Landscape (2025–2026)

### A. End-of-Utterance / Turn Detection (*pause-to-think vs. finished thought*)

Evaluated on causal streaming benchmarks such as **`eot-bench`** (false cut-off rate vs. response latency budget):

- **`livekit/turn-detector` (`v1.1`):** distilled from `Qwen2.5-7B` to **`Qwen2.5-0.5B-Instruct`** (`model_q8.onnx` for CPU, 14 languages including Spanish). Reaches **~13.2% false cut-off rate** at a 300 ms budget by combining text context and prosodic/acoustic cues.
- **`pipecat-ai/smart-turn` (`v3` / `v3.2`):** audio-native turn detector quantized down to **~8 MB (`int8` ONNX)** supporting 23 languages including Spanish with `<100 ms` CPU inference (~35%–46% false cut-offs under strict `eot-bench` latency caps, at a tiny footprint).
- **Related baselines & systems:** Deepgram Flux (commercial streaming leader), Voice Activity Projection (**VAP**), **`TurnGPT`**, **`MM-F2F`**, **`p99lab turn-1` / `DuplexJev`**, and **`xzf-thu/Pask` (`IntentFlow`)** (cataloged in `LowEntropyAI/awesome-proactive-ai` and `MM-Speech/DuplexSurvey`).

*Key boundary:* turn detectors predict **binary utterance completion**, not **topic shift** or **visual density** (`WAIT` vs. `EVOLVE` vs. `NEW_SCENE`).

### B. Lightweight Multilingual Embeddings & Online Segmentation

For real-time Spanish/English semantic novelty and boundary detection under ~500M parameters (superceding `intfloat/multilingual-e5-small` ~118M):

- **Google `EmbeddingGemma` (~308M v1 / ~270M text tower v2):** top-ranked multilingual text-only model `<500M` on MTEB (100+ languages including Spanish), supporting Matryoshka Representation Learning (MRL) to truncate vector dimensions and run in ~200–500 MB quantized.
- **`Qwen3-Embedding-0.6B` (Apache 2.0):** ~600M parameters, **32K token context**, strong Spanish + code retrieval rivaling older 7B models on MTEB v2 multilingual.
- **Additional compact alternatives (`<=500M`):** **`Nomic Embed v2 MoE`** (~475M total / ~305M active) and **`LiquidAI LFM2.5-Embedding-350M`**.
- **Online discourse / topic segmentation research:** **MiniSeg** (`YTSeg`, Retkowski et al., EACL), **Reading Between the Waves** (fuses text embeddings with inter-sentence pause/prosody cues for ASR resilience), **BeDiscovER** (EACL 2026 discourse benchmark), and **Semantic Embedding Recycling** (incremental `[SEG]` / `[INFO]` memory tokens instead of recomputing full history).

## 3. Dual Reuse & Training Workflow

1. **Dual reuse inside outdraw:** a single quantized multilingual encoder (`EmbeddingGemma` ~300M or `Qwen3-Embedding-0.6B`) serves both:
   - **Layer 2 semantic gate:** `cosine_distance(buffer, active_scene)` + pause duration + accumulated tokens.
   - **Local Gen-Z meme RAG:** matches conversational situations against a pre-downloaded curated meme template catalog without inflating the OpenUI system prompt.
2. **Local inference vs. cloud training split:**
   - **Inference:** runs locally on laptop CPU/GPU (`ONNX int8`, `<50 ms`) alongside Whisper (`small int8`) with zero cloud round-trip.
   - **Training:** fine-tuning a lightweight 3-class head (`MLP` or `LightGBM` over frozen embeddings + acoustic timing features, or LoRA on a small encoder using `YTSeg` + labeled session logs with class-weighted cross-entropy penalizing false `NEW_SCENE` splits) fits comfortably in cloud GPU notebooks (e.g., Colab Pro T4/L4/A100), exporting `<1–300 MB` `int8` ONNX weights back to local runtime.
