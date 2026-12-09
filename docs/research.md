# Research Notes

Distilled technical findings from earlier Generative UI and sketch-diagram research relevant to **cueboard**.

## 1. Drawn and sketchy generative UI

- **Rough.js + JSON scenes:** compact node/edge/group scene JSON rendered progressively with Rough.js (`MIT`, ~170 KB uncompressed) avoids heavy SVG hallucination from the model while giving a hand-drawn feel.
- **Excalidraw agent skills:** text-to-diagram pipelines often generate Mermaid or structured nodes first and convert them into Excalidraw elements for editable export.
- **Legibility rules (do not ignore):**
  - Empirical studies (`Plimmer, BHCI 2008`) show sketchy lines make an output look like an unfinished draft rather than a final system.
  - **Never apply hand-drawn jitter/distortion to readable text or data labels** (keep labels crisp while sketches frame or connect concepts).
  - Pencil fill textures (`hachure` / heavy sketchy fills) lower readability inside dense diagrams.

## 2. Collaborative shared canvas ("Level 4" GenUI)

Across static dashboards (Level 1), declarative JSON/OpenUI renderers (Level 2) and full UI regeneration (Level 3), **shared collaborative canvases** represent a fourth interaction pattern:

- Neither pure text chat nor one-shot output replacement: humans and models act on the same spatial surface side by side.
- Multi-agent **Blackboard** patterns pair cleanly with this surface: instead of routing everything through a single conversational thread, independent input sources (voice transcription, Discord context, local notes or specialist models) write updates to a shared board state while each active preset controls tone, model and component library.
