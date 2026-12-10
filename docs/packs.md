# UI Packs and Live Image Components

**outdraw** mounts modular OpenUI Lang packs (`@openuidev/vue-lang`) on one shared Vue 3 board (`src/lib/openui/packs/`). Each pack combination is deduplicated by component name (`WebImage` is shared across packs) and memoized at module scope.

## 1. Elastic (`src/lib/openui/packs/elastic.js`)

Built on `elastic-ui` (`0.35.3`) with `ink` / Rough.js hand-drawn diagram toggle (`src/lib/ink.js`):

- **Visual blocks:** `Heading`, `Text`, `Callout`, `Steps` (`StepItem`), `Table`, `DescriptionList` (`DescriptionItem`), `Cards` (`Card`), `CodeBlock`, `CodeWalkthrough` (`WalkthroughStep`).
- **Diagrams & interactive pieces:** `Figure` (`Group`, `Area`, `Chip`, `Label`, `Arrow`), `Chart` (`ChartSeries`), `Diagram` (custom `<svg>`), `Artifact` (`SandboxFrame`).
- **Web visuals:** `WebImage`.

## 2. Excalidraw (`src/lib/openui/packs/excali.js`)

Lazy-loaded (`defineAsyncComponent`) React bridge (`src/lib/excalidraw/mountExcalidraw.js` + `src/components/ExcalidrawBoard.vue`) running `@excalidraw/excalidraw` (`0.18.1`) and `@excalidraw/mermaid-to-excalidraw` (`3.6.0`), drawn on a transparent canvas with local fonts in `public/fonts/`:

- `SketchDiagram(title, nodes, edges?, direction?, caption?, height?)`: auto-lays out `SketchNode` (`box`, `ellipse`, `diamond`) and `SketchEdge` arrows via `convertToExcalidrawElements` without overlapping shapes.
- `MermaidSketch(title, mermaid, caption?, height?)`: parses Mermaid syntax (`flowchart`, `sequence`, `state`, `class`, `timeline`) into an editable Excalidraw scene.
- `SketchNotes(title, points, caption?, height?)`: sticky-note grids in Excalidraw.

## 3. Gen-Z (`src/lib/openui/packs/genz.js`)

Lowercase, deadpan, in the speaker's language. Flat warm-neutral surfaces, no sticker badges or card frames. The voice rules and their sources are in [genz-voice.md](genz-voice.md).

| Component | Signature | Use |
|---|---|---|
| `MemeCard` | `(template, slots, caption?, query?)` | A meme from the local bank; `slots` fill its text boxes in order |
| `ReactionBurst` | `(headline, reactions, subtext?)` | One flat line with tappable reactions |
| `HotTakePoll` | `(prompt, options, note?)` | 2–4 option click poll |
| `VibeCheck` | `(label, score, verdict, leftPole?, rightPole?, tags?)` | 0–100 gauge with a dry verdict |
| `ThermalReceipt` | `(title, items, total?, footer?)` | Till receipt with perforated edges: recaps, the bill for an excuse |
| `TierList` | `(title, tiers)` | S–F rows, rank shown as tone |
| `AlignmentMatrix` | `(title, xAxis, yAxis, cells)` | 2×2 or 3×3 grid on two axes |
| `IcebergChart` | `(title, layers)` | Surface to abyss; deeper layers reveal on click |
| `RetroDialog` | `(title, message, kind?, buttons?, lines?)` | Monochrome old-OS window: `alert`, `confirm`, `log` |
| `BingoCard` | `(title, cells)` | Clickable 3×3 or 4×4, detects a line |
| `StarterPack` | `(title, items)` | Uneven collage of 3–6 things |
| `DmThreadCard` | `(messages, title?, status?)` | Short chat thread |

Without an LLM key, `server/fallbackGenz.js` picks one format from what was said (a deploy, an exam, a comparison, "bingo", "recap"…) and fills it with written copy in Spanish or English.

## 4. Meme bank (`server/memeBank.json` + `public/memes/`)

19 templates in four packs: **Reactions**, **Tech / Dev**, **Gaming**, **Classroom**. Images are Wikimedia Commons files in the public domain or CC0, plus three original SVG formats (no/yes, two buttons, four levels). Author, license and source are recorded per template.

Each template declares anchored text boxes in percentages of the image, so the model only writes the lines:

```json
{ "x": 58, "y": 38, "w": 42, "h": 12, "rot": 3, "align": "center", "style": "tag", "hint": "the enormous pile" }
```

`style` is `strip` (white caption bar), `tag` (label stuck on the picture), `plain` (white outlined text) or `ink` (black text on a light area). Text is sized to fit its box.

**Matching** (`server/memes.js`): with the local EmbeddingGemma model downloaded, templates are ranked by similarity to their Spanish and English descriptions; otherwise by keywords. Only the six closest templates are listed in the LLM prompt. `GET /api/memes/templates?pack=dev` lists them, `GET /api/memes/match?q=…` returns the best one.

**Reactions:** each meme has upvote / meh / downvote buttons on hover, scored like Make it Meme (everyone upvoting = 1000). Tallies stay on that screen; they are not synced between devices.

To add a template: drop the image in `public/memes/`, add an entry with its slots, and run `npm test` (it checks the file, license, bounds and that the examples fit).

## 5. `WebImage` & Server Image Cascade (`server/imageSearch.js`)

Models emit `WebImage(query="...", alt="...", caption="...", frame="editorial")` **sparingly**, only when a real photo, map, portrait, or chart is clearer than a diagram or sketch. `src/components/WebImageCard.vue` resolves `GET /api/image-search?q=...` once (cached in memory) through:

1. **OpenUI Gateway (`POST https://api.thesys.dev/v1/search/images`)** when `THESYS_API_KEY` is configured.
2. **Zero-key fallback cascade:** Wikipedia PageImages (`en.wikipedia.org/w/api.php`) -> Openverse (`api.openverse.org/v1/images/`) -> Wikimedia Commons (`commons.wikimedia.org/w/api.php`), displaying source/author attribution below the image.
