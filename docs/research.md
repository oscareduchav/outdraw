# Research Notes

Distilled technical findings from earlier Generative UI and sketch-diagram research relevant to **outdraw**.

## 1. Drawn and sketchy generative UI

- **Rough.js + JSON scenes:** compact node/edge/group scene JSON rendered progressively with Rough.js (`MIT`, ~170 KB uncompressed) avoids heavy SVG hallucination from the model while giving a hand-drawn feel.
- **Excalidraw agent skills:** text-to-diagram pipelines often generate Mermaid or structured nodes first and convert them into Excalidraw elements for editable export.
- **Legibility rules (do not ignore):**
  - Empirical studies (`Plimmer, BHCI 2008`) show sketchy lines make an output look like an unfinished draft rather than a final system.
  - **Never apply hand-drawn jitter/distortion to readable text or data labels** (keep labels crisp while sketches frame or connect concepts).
  - Pencil fill textures (`hachure` / heavy sketchy fills) lower readability inside dense diagrams.

## 2. Empirical evidence: watching visuals build live

Verified findings from earlier literature review (`generative-ui-notas-dibujadas.md`):

- **Fiorella & Mayer (2016, *Journal of Educational Psychology*, 108, 528-546):** watching an instructor draw a diagram step by step produces better learning transfer than seeing the finished static diagram, especially when prior knowledge is low. Attributed to signaling, segmentation and temporal contiguity.
- **JCAL (2025, `10.1111/jcal.13121`):** for learners with low prior knowledge, instructor-generated dynamic drawings outperform both dynamic slides and static visuals in retention and experience.
- **APS Poster (2026):** progressive drawn diagrams matched static diagrams in comprehension while demanding less cognitive effort and holding higher attention and preference.
- **2025 Meta-analysis (*Educational Psychology Review*):** active drawing helps comprehension when scaffolding helps integrate the material (`g = 0.35`).

## 3. Collaborative companion & interruption control ("Level 4" GenUI)

Across static dashboards (Level 1), declarative JSON/OpenUI renderers (Level 2) and full UI regeneration (Level 3), **shared collaborative canvases** act as a companion inside the conversation rather than a separate prompt box:

- Neither pure text chat nor one-shot output replacement: humans and models act on the same spatial surface side by side.
- Multi-agent **Blackboard** patterns pair cleanly with this surface: independent input harnesses (voice transcription, Discord context, local notes or specialist models) write updates to a shared board state while each active preset controls prompt, model and component library.
- **Variable interruption / scaffolding fading:** instead of interrupting like a chatbot, an embedded companion or tutor can dial its intervention level from silent visual accompaniment (just drawing/structuring what is said) to subtle margin hints when hesitation appears, up to active interactive guidance on demand.
