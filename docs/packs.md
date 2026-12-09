# UI Packs and Live Image Components

**outdraw** mounts modular OpenUI Lang packs (`@openuidev/vue-lang`) on one shared Vue 3 board (`src/lib/openui/packs/`). Each pack combination is deduplicated by component name (`WebImage` is shared across packs) and memoized at module scope.

## 1. Elastic (`src/lib/openui/packs/elastic.js`)

Built on `elastic-ui` (`0.35.3`) with `ink` / Rough.js hand-drawn diagram toggle (`src/lib/ink.js`):

- **Visual blocks:** `Heading`, `Text`, `Callout`, `Steps` (`StepItem`), `Table`, `DescriptionList` (`DescriptionItem`), `Cards` (`Card`), `CodeBlock`, `CodeWalkthrough` (`WalkthroughStep`).
- **Diagrams & interactive pieces:** `Figure` (`Group`, `Area`, `Chip`, `Label`, `Arrow`), `Chart` (`ChartSeries`), `Diagram` (custom `<svg>`), `Artifact` (`SandboxFrame`).
- **Web visuals:** `WebImage`.

## 2. Excalidraw (`src/lib/openui/packs/excali.js`)

Lazy-loaded (`defineAsyncComponent`) React bridge (`src/lib/excalidraw/mountExcalidraw.js` + `src/components/ExcalidrawBoard.vue`) running `@excalidraw/excalidraw` (`0.18.1`) and `@excalidraw/mermaid-to-excalidraw` (`3.6.0`), styled flat with neutral tokens and local fonts in `public/fonts/`:

- `SketchDiagram(title, nodes, edges?, direction?, caption?, height?)`: auto-lays out `SketchNode` (`box`, `ellipse`, `diamond`) and `SketchEdge` arrows via `convertToExcalidrawElements` without overlapping shapes.
- `MermaidSketch(title, mermaid, caption?, height?)`: parses Mermaid syntax (`flowchart`, `sequence`, `state`, `class`, `timeline`) into an editable Excalidraw scene.
- `SketchNotes(title, points, caption?, height?)`: generates clean sticky-note grids in Excalidraw.
- Includes `WebImage`.

## 3. Gen-Z / Memes (`src/lib/openui/packs/genz.js`)

Combines Swiss structural framing (`1px` ink borders, corner metadata tags) with die-cut sticker badges and instant meme templates (`src/components/MemeCard.vue`, `ReactionBurst.vue`, `HotTakePoll.vue`, `VibeCheck.vue`):

- `MemeCard`: renders `trap-card`, `classic`, `two-panel` and `reaction-quote` layouts using cached Imgflip templates (`GET https://api.imgflip.com/get_memes`) or `/api/image-search`, with local CSS captions (no Imgflip API key required).
- `ReactionBurst`: 1-5 tilted die-cut badges (`pill`, `starburst`, `oval`, `tape`).
- `HotTakePoll`: interactive live click-voting poll card (`2-4` options).
- `VibeCheck`: segmented `0-100` status gauge with inverted verdict pill.
- Includes `WebImage`.

## 4. `WebImage` & Server Image Cascade (`server/imageSearch.js`)

Models emit `WebImage(query="...", alt="...", caption="...", frame="editorial")` without needing pre-fetched URLs. `src/components/WebImageCard.vue` resolves `GET /api/image-search?q=...` once (cached in memory) through:

1. **OpenUI Gateway (`POST https://api.thesys.dev/v1/search/images`)** when `THESYS_API_KEY` is configured.
2. **Zero-key fallback cascade:** Wikipedia PageImages (`en.wikipedia.org/w/api.php`) -> Openverse (`api.openverse.org/v1/images/`) -> Wikimedia Commons (`commons.wikimedia.org/w/api.php`), displaying source/author attribution below the image.
