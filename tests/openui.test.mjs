import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSystemPrompt } from '../server/promptBuilder.js'
import { generateFallbackOpenUI } from '../server/fallbackOpenUI.js'
import { resolveMemeTemplate } from '../server/memes.js'
import { searchWebImages } from '../server/imageSearch.js'

test('buildSystemPrompt includes active packs and orthogonal context', () => {
  const prompt = buildSystemPrompt({
    mode: 'teacher',
    packs: ['elastic', 'excali', 'genz'],
    layout: 'canvas',
    cadence: 'low',
    depth: 'technical',
    harness: 'discord',
  })

  assert.match(prompt, /### Pack: elastic/)
  assert.match(prompt, /### Pack: excali/)
  assert.match(prompt, /### Pack: genz/)
  assert.match(prompt, /MODE = TEACHER/)
  assert.match(prompt, /HARNESS = DISCORD CALL/)
  assert.match(prompt, /WebImage/)

  const contPrompt = buildSystemPrompt({
    mode: 'visualizer',
    packs: ['elastic'],
    currentCode: 'root = Board([h1])\nh1 = Heading("Test")',
  })
  assert.match(contPrompt, /CONTINUOUS SPEECH MODE/)
  assert.match(contPrompt, /@new-scene/)
})

test('generateFallbackOpenUI emits Board root across all packs and modes', () => {
  const combos = [
    { text: 'Hoy vemos cómo un agente percibe, decide y guarda memoria', mode: 'visualizer', packs: ['elastic'], harness: 'mic' },
    { text: 'Comparamos 400ms rápido contra 4 segundos grande', mode: 'teacher', packs: ['elastic', 'excali'], harness: 'mic' },
    { text: 'Nuestro bot de Discord se quedó pillado al desplegar el viernes', mode: 'visualizer', packs: ['genz'], harness: 'discord' },
    { text: 'Presentamos Outdraw en directo sin slides', mode: 'teacher', packs: ['elastic', 'excali', 'genz'], harness: 'pitch' },
  ]

  for (const cfg of combos) {
    const out = generateFallbackOpenUI(cfg)
    assert.ok(out.startsWith('root = Board(['), `Expected Board root for ${JSON.stringify(cfg.packs)}`)
    if (cfg.packs.includes('excali')) {
      assert.match(out, /(SketchDiagram|MermaidSketch|SketchNotes)/)
    }
    if (cfg.packs.includes('genz')) {
      assert.match(out, /(MemeCard|HotTakePoll|VibeCheck|ReactionBurst)/)
    }
    if (cfg.mode === 'teacher') {
      assert.match(out, /Callout\("tip"/)
    }
  }
})

test('resolveMemeTemplate matches Imgflip templates cleanly', async () => {
  const drake = await resolveMemeTemplate({ templateId: '181913649' })
  assert.equal(drake.id, '181913649')
  assert.match(drake.url, /^https:\/\/i\.imgflip\.com\//)

  const byQuery = await resolveMemeTemplate({ query: 'disaster girl' })
  assert.ok(byQuery.url)
})

test('searchWebImages returns verified image metadata for real queries', async () => {
  const res = await searchWebImages('Alan Turing', 2)
  assert.ok(Array.isArray(res))
  assert.ok(res.length >= 1, 'Expected at least 1 image result for Alan Turing')
  assert.match(res[0].thumbUrl || res[0].url, /^https:\/\//)
})
