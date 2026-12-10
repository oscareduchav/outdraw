/**
 * Server-renders real OpenUI output. Parsing succeeding does not prove a component draws:
 * a local name shadowing an imported one once made Steps and Callout render as nothing.
 */
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
// Vite externalises node_modules during SSR, so these are the same instances the packs use.
import * as vue from 'vue'
import * as ssr from 'vue/server-renderer'

let vite
let render

before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const packs = await vite.ssrLoadModule('/src/lib/openui/packs/index.js')
  const lang = await import('@openuidev/vue-lang')
  render = async (packIds, code) => {
    const { library } = packs.getBoardLibrary(packIds)
    const app = vue.createSSRApp({ render: () => vue.h(lang.Renderer, { response: code, library, isStreaming: false }) })
    const warnings = []
    app.config.warnHandler = (message) => warnings.push(message)
    const html = await ssr.renderToString(app)
    return { html, warnings }
  }
})
after(() => vite?.close())

async function expectText(packIds, code, texts) {
  const { html, warnings } = await render(packIds, code)
  assert.deepEqual(warnings.filter((w) => /missing template or render function|Failed to resolve/.test(w)), [])
  for (const text of texts) assert.ok(html.includes(text), `"${text}" did not render`)
}

test('elastic blocks draw their content', async () => {
  await expectText(
    ['elastic'],
    `root = Board([h, c, s, d, t])
h = Heading("titulo-visible")
c = Callout("tip", "callout-visible", "aviso")
s = Steps([s1])
s1 = StepItem("paso-visible", "detalle-del-paso")
d = DescriptionList([d1])
d1 = DescriptionItem("termino-visible", "definicion-visible")
t = Table(["columna-visible"], [["celda-visible"]])`,
    ['titulo-visible', 'callout-visible', 'paso-visible', 'detalle-del-paso', 'termino-visible', 'definicion-visible', 'columna-visible', 'celda-visible'],
  )
})

test('every genz block draws its content', async () => {
  await expectText(
    ['genz'],
    `root = Board([a, b, c, d, e, f, g, h, i, j, k, l])
a = MemeCard("tabby-stare", ["slot-visible"])
b = ReactionBurst("burst-visible", ["reaction-visible"])
c = HotTakePoll("poll-visible", [{id: "x", label: "option-visible"}, {id: "y", label: "other"}])
d = VibeCheck("gauge", 40, "verdict-visible")
e = ThermalReceipt("receipt-visible", [{label: "item-visible", value: "x1"}])
f = TierList("tiers-visible", [{tier: "S", items: ["tier-item-visible"]}, {tier: "F", items: ["z"]}])
g = AlignmentMatrix("matrix-visible", ["l", "r"], ["t", "b"], [{label: "cell-visible"}, {label: "2"}, {label: "3"}, {label: "4"}])
h = IcebergChart("iceberg-visible", [{label: "top", items: ["surface-visible"]}, {label: "deep", items: ["abyss"]}])
i = RetroDialog("dialog-visible", "message-visible", "confirm")
j = BingoCard("bingo-visible", ["c1-visible", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"])
k = StarterPack("pack-visible", [{label: "starter-visible"}, {label: "b"}, {label: "c"}])
l = DmThreadCard([{from: "a", text: "dm-visible"}, {from: "b", text: "reply"}])`,
    [
      '/memes/tabby.jpg', 'slot-visible', 'burst-visible', 'reaction-visible', 'poll-visible', 'option-visible',
      'verdict-visible', 'receipt-visible', 'item-visible', 'tiers-visible', 'tier-item-visible', 'matrix-visible',
      'cell-visible', 'iceberg-visible', 'surface-visible', 'dialog-visible', 'message-visible', 'bingo-visible',
      'c1-visible', 'pack-visible', 'starter-visible', 'dm-visible',
    ],
  )
})

test('long Excalidraw notes grow their row instead of overlapping the next one', async () => {
  const { buildNoteSkeletons } = await vite.ssrLoadModule('/src/lib/excalidraw/mountExcalidraw.js')
  const long = 'a sentence as long as the ones a real model writes into a sticky note, then a bit more'
  const notes = buildNoteSkeletons([long, 'short', 'next row', 'also next row'])
  assert.ok(notes[0].height > 98)
  assert.equal(notes[1].height, notes[0].height, 'a row shares its tallest height')
  assert.ok(notes[2].y >= notes[0].y + notes[0].height, 'rows do not overlap')
})

test('3x3 AlignmentMatrix renders all three axis labels per side', async () => {
  await expectText(
    ['genz'],
    `root = Board([m])
m = AlignmentMatrix("m", ["x1", "x2", "x3"], ["y1", "y2", "y3"], [{label: "a"}, {label: "b"}, {label: "c"}, {label: "d"}, {label: "e"}, {label: "f"}, {label: "g"}, {label: "h"}, {label: "i"}])`,
    ['x1', 'x2', 'x3', 'y1', 'y2', 'y3'],
  )
})
