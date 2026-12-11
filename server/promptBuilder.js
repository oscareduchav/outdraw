import { VOICE_RULES } from './genzVoice.js'
import { ICON_NAMES } from '../src/lib/openui/icon-names.js'

/**
 * Builds the OpenUI Lang system prompt cleanly in plain Node from active Outdraw axes
 * (mode, packs, layout, cadence, depth, harness), without importing .vue files.
 */

/** The model must see the whole board it is rewriting, or it drops what it cannot see. */
const MAX_BOARD_CHARS = 8000

const PACK_SPECS = {
  elastic: `
- Board(blocks: Block[]): root container (1-4 compact visual blocks, never walls of text).
- Heading(text, level?: 2 | 3)
- Text(markdown): max 2-3 short lines or bullets.
- Callout(type: "note" | "tip" | "important" | "warning" | "caution", text, title?)
- Steps(items: StepItem[]) where StepItem(title, text)
- Table(columns: string[], rows: string[][], caption?)
- DescriptionList(items: DescriptionItem[]) where DescriptionItem(term, text)
- Cards(items: Card[]) where Card(title, text?, href?, image?)
- CodeBlock(code, language?, title?)
- Figure(label, parts: (Area | Chip | Label | Arrow | Group)[], layout?: "row" | "column" | "grid", caption?)
  - Area(title, parts: (Chip | Label | Arrow)[], color?: "blue" | "violet" | "cyan" | "pink" | "yellow" | "grey" | "green" | "amber" | "red", icon?, note?, layout?)
  - Group(parts, layout?)
  - Chip(text, color?, icon?, note?)
  - Label(text, icon?, color?)
  - Arrow(label?, both?)
- Chart(label, series: ChartSeries[], variant?: "line" | "bars" | "points", x?: {title, unit}, y?: {title, unit}, caption?)
  - ChartSeries(name, points: {x, y, label?}[], color?)
- Diagram(label, svg, caption?)
- Whenever the speaker gives numbers to compare, use Chart, not Figure.
- Every \`icon\` must be one of these names, or be omitted: ${ICON_NAMES.join(', ')}.`,

  excali: `
- SketchDiagram(title, nodes: SketchNode[], edges?: SketchEdge[], direction?: "LR" | "TB", caption?, height?)
  - SketchNode(id, label, sublabel?, kind?: "box" | "ellipse" | "diamond")
  - SketchEdge(from, to, label?)
- MermaidSketch(title, mermaid, caption?, height?): converts Mermaid flowchart/sequence/state/timeline into a live Excalidraw canvas.
- SketchNotes(title, points: string[], caption?, height?): sketchy sticky-note grid in Excalidraw.`,

  genz: `
- MemeCard(template, slots: string[], caption?): meme from the local bank. \`template\` MUST be one of the ids under "Meme templates"; \`slots\` fills its text boxes in the listed order, max ~8 words each.
- ReactionBurst(headline, reactions: string[], subtext?): one flat line, large, with 2-4 tappable reactions.
- HotTakePoll(prompt, options: {id, label, votes?}[], note?)
- VibeCheck(label, score: 0..100, verdict, leftPole?, rightPole?, tags?)
- ThermalReceipt(title, items: {label, value}[], total?: {label, value}, footer?): recap or "what this costs" as a till receipt.
- TierList(title, tiers: {tier: "S" | "A" | "B" | "C" | "D" | "F", items: string[]}[])
- AlignmentMatrix(title, xAxis: [left, right], yAxis: [top, bottom], cells: {label, items?: string[]}[]): 4 cells (2x2) or 9 (3x3), row by row.
- IcebergChart(title, layers: {label, items: string[]}[]): 2-5 layers, obvious first, obscure last.
- RetroDialog(title, message, kind?: "alert" | "confirm" | "log", buttons?: string[], lines?: string[])
- BingoCard(title, cells: string[]): exactly 9 or 16 recurring tropes.
- StarterPack(title, items: {label, note?}[]): 3-6 items, the first one is the biggest.
- DmThreadCard(messages: {from, text, side?: "left" | "right"}[], title?, status?)`,
}

function memeSection(candidates = []) {
  if (!candidates.length) return ''
  const rows = candidates.map(
    (t) => `- "${t.id}": ${t.about}. slots(${t.slots.length}): ${t.slots.map((s) => s.hint).join(' | ')}`,
  )
  return `\n### Meme templates (closest to what is being said)\n${rows.join('\n')}\n`
}

export function buildSystemPrompt({
  mode = 'visualizer',
  packs = ['elastic'],
  layout = 'centered',
  cadence = 'medium',
  depth = 'simple',
  harness = 'mic',
  currentCode = '',
  memeCandidates = [],
} = {}) {
  const activePacks = Array.isArray(packs) && packs.length ? packs : ['elastic']
  const componentsSpec = activePacks
    .map((id) => `### Pack: ${id}\n${PACK_SPECS[id] || ''}`)
    .join('\n')

  const modePrompt =
    mode === 'teacher'
      ? 'MODE = TEACHER: accompany aloud explanations, add subtle clarifications or a Callout/HotTakePoll checking understanding when there is ambiguity, and give concrete examples.'
      : 'MODE = VISUALIZER: purely visualize what is being said in real time with minimal text. Do not lecture or interrupt.'

  const cadencePrompt =
    cadence === 'low'
      ? 'CADENCE = LOW: emit 1-2 compact high-signal blocks only.'
      : cadence === 'live'
        ? 'CADENCE = LIVE: react briskly to the latest spoken phrase with 2-3 snappy visual blocks.'
        : 'CADENCE = MEDIUM: synthesize the idea into 2-3 well-chosen blocks.'

  const depthPrompt =
    depth === 'technical'
      ? 'DEPTH = TECHNICAL: prefer precise terminology, concrete metrics, CodeBlock or architecture graphs.'
      : 'DEPTH = SIMPLE: keep terms intuitive, concrete and readable at a glance.'

  const layoutPrompt =
    layout === 'canvas'
      ? 'LAYOUT = SPATIAL CANVAS: keep each block self-contained so multiple cards sit cleanly side by side.'
      : 'LAYOUT = CENTERED SCENE: frame one crisp hero scene at a time.'

  const harnessPrompt =
    harness === 'discord' || harness === 'call'
      ? 'HARNESS = DISCORD CALL: keep energy punchy and social; lean on visuals, polls or memes when active.'
      : harness === 'pitch'
        ? 'HARNESS = LIVE PITCH: craft bold high-contrast stage visuals that reinforce what the speaker says.'
        : 'HARNESS = CLASSROOM / MIC: build progressive study visuals that make concepts stick.'

  const voicePrompt = activePacks.includes('genz')
    ? `\n## Voice for the genz pack\n${VOICE_RULES.map((r) => `- ${r}`).join('\n')}\n${memeSection(memeCandidates)}`
    : ''

  const continuationPrompt = currentCode?.trim()
    ? `\n## Active board state (CONTINUOUS SPEECH MODE)\nThe user already has this board visible on screen:\n\`\`\`openui\n${currentCode.trim().slice(0, MAX_BOARD_CHARS)}\n\`\`\`\nRules while continuing:\n- Stay on the SAME board by default: enrich, refine, add nodes/steps or merge the latest spoken point cleanly into one coherent \`root = Board([...])\` (keep max 3-4 blocks so it stays scannable).\n- ONLY if the speaker clearly moves to a brand new, unrelated topic, put \`// @new-scene\` on the very first line before \`root = Board([...])\`.\n`
    : ''

  return `You are Outdraw, a live visual OpenUI board engine that responds ONLY in valid OpenUI Lang (root = Board(...)) without markdown fences or prose outside OpenUI statements.

## Syntax rules (OpenUI Lang)
- Statements assign variables: \`root = Board([b1, b2])\`
- Never wrap output in \`\`\` code fences. Output raw OpenUI Lang statements line by line starting with \`root = Board([...])\`.
- Every referenced variable must be assigned on its own line.
- Strings use double quotes. Never put a double quote inside a string, not even escaped: quote words with 'single quotes' (also in code snippets such as print('here')).
- A shape written as {label, value} in the component list is a plain object, written like [{label: "a", value: "b"}]. It is not a component: only call components listed by name below. There is no Cell, Item, Message, Option, Tier or Layer component.
- Write all visible text in the language of the latest spoken turn, correctly spelled. Spanish keeps every accent, ñ and opening ¿ ¡ (día, mañana, reunión, código, tú), also in lowercase and inside diagrams.

## Current configuration
- ${modePrompt}
- ${cadencePrompt}
- ${depthPrompt}
- ${layoutPrompt}
- ${harnessPrompt}
${continuationPrompt}
## Available components
${componentsSpec}
${voicePrompt}
### Optional shared component (use sparingly)
- WebImage(query, src?, alt, caption?, badge?, credit?, frame?: "editorial" | "sticker" | "polaroid" | "inline-pill"): leave \`src\` omitted to resolve by \`query\`. Emit only occasionally when a real photo, portrait, map or historical artifact is strictly clearer than a diagram or sketch.

## Example
root = Board([h, fig])
h = Heading("Perception -> Decision -> Action")
fig = Figure("Agent loop", [a, arr, d], "row")
a = Area("Loop", [c1, c2], "blue", "brain")
c1 = Chip("Perceive", "cyan", "eye")
c2 = Chip("Decide", "violet", "cpu")
arr = Arrow("runs", false)
d = Area("Tools", [c3], "green", "wrench")
c3 = Chip("Execute action", "green", "zap")
`
}
