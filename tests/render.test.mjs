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

test('sketch arrows never run over a box', async () => {
  const { buildGraphSkeletons } = await vite.ssrLoadModule('/src/lib/excalidraw/mountExcalidraw.js')
  const graph = (kinds, edges, direction) => ({
    nodes: Object.entries(kinds).map(([id, kind]) => ({ id, label: id, kind })),
    edges: edges.map(([from, to, label]) => ({ from, to, label })),
    direction,
  })
  const graphs = [
    // Both class boards drew arrows over their own labels before routing existed.
    graph({ run: 'box', broke: 'diamond', read: 'box', decide: 'box', works: 'ellipse' }, [
      ['run', 'broke'], ['broke', 'read', 'Yes'], ['read', 'decide'], ['decide', 'run', 'Try again'], ['broke', 'works', 'No'],
    ]),
    graph({ run: 'box', pass: 'diamond', ok: 'ellipse', cap: 'diamond', stop: 'ellipse', read: 'box', decide: 'box' }, [
      ['run', 'pass'], ['pass', 'ok', 'Yes'], ['pass', 'cap', 'No'], ['cap', 'stop', 'Yes'], ['cap', 'read', 'No'], ['read', 'decide'], ['decide', 'run', 'Try again'],
    ]),
    graph({ run: 'box', pass: 'diamond', cap: 'diamond', read: 'box', edit: 'box', ok: 'ellipse', stop: 'ellipse' }, [
      ['run', 'pass'], ['pass', 'ok', 'Yes'], ['pass', 'cap', 'No'], ['cap', 'read', 'No'], ['cap', 'stop', 'Yes'], ['read', 'edit'], ['edit', 'run', 'Try again'],
    ]),
    graph({ a: 'box', b: 'diamond', c: 'ellipse', d: 'box' }, [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a', 'again'], ['a', 'c']], 'TB'),
  ]
  for (const { nodes, edges, direction } of graphs) {
    const skeletons = buildGraphSkeletons(nodes, edges, direction)
    const boxes = skeletons.filter((s) => s.type !== 'arrow')
    const arrows = skeletons.filter((s) => s.type === 'arrow')
    assert.equal(arrows.length, edges.length)
    for (const arrow of arrows) {
      const points = arrow.points.map(([x, y]) => [x + arrow.x, y + arrow.y])
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]]
        for (const box of boxes) {
          const over =
            Math.max(a[0], b[0]) > box.x && Math.min(a[0], b[0]) < box.x + box.width &&
            Math.max(a[1], b[1]) > box.y && Math.min(a[1], b[1]) < box.y + box.height
          assert.ok(!over, `${arrow.id} runs over ${box.id}`)
        }
      }
      // An arrow has to leave its box, not slide along its edge.
      const edge = edges[Number(arrow.id.slice('edge_'.length))]
      const ends = [[edge.from, points[0], points[1]], [edge.to, points.at(-1), points.at(-2)]]
      for (const [id, tip, next] of ends) {
        const box = boxes.find((b) => b.id === id)
        const away = [tip[0] - (box.x + box.width / 2), tip[1] - (box.y + box.height / 2)]
        assert.ok(away[0] * (next[0] - tip[0]) + away[1] * (next[1] - tip[1]) > 0, `${arrow.id} slides along ${id}`)
      }
    }
  }
  assert.equal(buildGraphSkeletons([{ id: 'a' }], [{ from: 'a', to: 'missing' }]).length, 1)
})
