import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { buildSystemPrompt } from '../server/promptBuilder.js'
import { generateFallbackOpenUI } from '../server/fallbackOpenUI.js'
import { searchWebImages } from '../server/imageSearch.js'
import { listTemplates } from '../server/memes.js'
import { loadPackLibrary, parseProblems } from './helpers/library.mjs'

let lib
before(async () => {
  lib = await loadPackLibrary()
})
after(() => lib?.close())

test('buildSystemPrompt includes active packs and orthogonal context', () => {
  const prompt = buildSystemPrompt({
    mode: 'teacher',
    packs: ['elastic', 'excali', 'genz'],
    layout: 'canvas',
    cadence: 'low',
    depth: 'technical',
    harness: 'discord',
    memeCandidates: listTemplates('dev').slice(0, 2),
  })

  assert.match(prompt, /### Pack: elastic/)
  assert.match(prompt, /### Pack: excali/)
  assert.match(prompt, /### Pack: genz/)
  assert.match(prompt, /MODE = TEACHER/)
  assert.match(prompt, /HARNESS = DISCORD CALL/)
  assert.match(prompt, /WebImage/)
  assert.match(prompt, /Voice for the genz pack/)
  assert.match(prompt, /"hamilton-stack"/)
  assert.doesNotMatch(prompt, /"wanderer-syllabus"/, 'only the shortlisted templates are listed')

  const contPrompt = buildSystemPrompt({
    mode: 'visualizer',
    packs: ['elastic'],
    currentCode: 'root = Board([h1])\nh1 = Heading("Test")',
  })
  assert.match(contPrompt, /CONTINUOUS SPEECH MODE/)
  assert.match(contPrompt, /@new-scene/)
  assert.doesNotMatch(contPrompt, /Voice for the genz pack/)
})

test('the system prompt documents every genz component the library accepts', () => {
  const names = Object.keys(lib.getBoardLibrary(['genz'], { stub: true }).library.components)
  const prompt = buildSystemPrompt({ packs: ['genz'] })
  for (const name of names) assert.match(prompt, new RegExp(`\\b${name}\\(`), `${name} is missing from the prompt`)
})

test('fallback output parses with the real OpenUI parser across packs, modes and languages', () => {
  const texts = [
    'Hoy vemos cómo un agente percibe, decide y guarda memoria',
    'Comparamos 400ms rápido contra 4 segundos grande',
    'Nuestro bot de Discord se quedó pillado al desplegar el viernes',
    'Today we look at how an agent loop calls tools until the task is done',
    'He said "it works on my machine" again, can you show the typical error?',
  ]
  const combos = [['elastic'], ['excali'], ['genz'], ['elastic', 'excali', 'genz']]
  for (const packs of combos) {
    const bundle = lib.getBoardLibrary(packs, { stub: true })
    for (const text of texts) {
      for (const mode of ['visualizer', 'teacher']) {
        const code = generateFallbackOpenUI({ text, mode, packs })
        assert.deepEqual(parseProblems(bundle, code), [], `${packs} / ${mode} / ${text}\n${code}`)
        if (packs.includes('excali')) assert.match(code, /(SketchDiagram|MermaidSketch|SketchNotes)/)
        if (mode === 'teacher') assert.match(code, /^tc1 = (Callout\("tip"|RetroDialog\(|SketchNotes\()/m)
      }
    }
  }
})

test('an icon the model made up costs the icon, not the block', () => {
  const bundle = lib.getBoardLibrary(['elastic'], { stub: true })
  const code = 'root = Board([f])\nf = Figure("x", [a])\na = Area("a", [l], "blue", "alert-circle")\nl = Label("hi", "sliders")'
  assert.deepEqual(parseProblems(bundle, code), [])
})

// Each rule answers a failure seen with a real model: nested quotes broke a TierList, it
// invented a Cell() component and icon names, and it dropped Spanish accents.
test('the system prompt guards against the mistakes a real model made', () => {
  const prompt = buildSystemPrompt({ packs: ['elastic', 'genz'] })
  assert.match(prompt, /Never put a double quote inside a string/)
  assert.match(prompt, /There is no Cell, Item/)
  assert.match(prompt, /Every `icon` must be one of these names.*\bbrain\b/)
  assert.match(prompt, /Spanish keeps every accent/)
  assert.match(prompt, /one block is usually the whole joke/)
})

test('the test run never loads the developer .env', async () => {
  await import('../server/env.js')
  assert.ok(process.env.NODE_TEST_CONTEXT, 'node --test sets this')
  const { createApp } = await import('../server/index.js')
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  try {
    const health = await (await fetch(`http://127.0.0.1:${server.address().port}/api/health`)).json()
    assert.equal(health.llmConfigured, Boolean(process.env.LLM_API_KEY))
  } finally {
    server.close()
  }
})

test('the parser check itself catches broken OpenUI', () => {
  const bundle = lib.getBoardLibrary(['genz'], { stub: true })
  const problems = parseProblems(bundle, 'root = Board([a, b])\na = MemeCard("tabby-stare")')
  assert.ok(problems.some((p) => /slots/.test(p)))
})

test('searchWebImages returns verified image metadata for real queries', async () => {
  const res = await searchWebImages('Alan Turing', 2)
  assert.ok(Array.isArray(res))
  assert.ok(res.length >= 1, 'Expected at least 1 image result for Alan Turing')
  assert.match(res[0].thumbUrl || res[0].url, /^https:\/\//)
})

test('GET /api/image-proxy rejects private and non-http targets', async () => {
  const { createApp } = await import('../server/index.js')
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    for (const url of ['http://127.0.0.1:8787/health', 'http://localhost:3001/', 'file:///etc/passwd', 'not-a-url']) {
      const res = await fetch(`${base}/api/image-proxy?url=${encodeURIComponent(url)}`)
      assert.equal(res.status, 400, url)
    }
  } finally {
    server.close()
  }
})
