/**
 * What the board does while an answer streams, when turns overlap and when generation fails.
 * Runs against the real OpenUI parser.
 */
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { completeSource, finalizeBoard, previewEvolution } from '../src/lib/board/evolve.js'
import { readBoardStream, readSceneMarker } from '../src/lib/board/boardStream.js'
import { createTurnQueue } from '../src/lib/board/turnQueue.js'
import { createBoardSession } from '../src/lib/board/session.js'
import { createApp } from '../server/index.js'
import { generateFallbackOpenUI } from '../server/fallbackOpenUI.js'
import { loadPackLibrary, parseProblems } from './helpers/library.mjs'

let lib
let bundle
before(async () => {
  lib = await loadPackLibrary()
  bundle = lib.getBoardLibrary(['elastic'], { stub: true })
})
after(() => lib?.close())

/** The text each block on the board shows, in order. Enough to tell what a viewer would see. */
function shown(code) {
  const strings = (value) => {
    if (typeof value === 'string') return [value]
    if (Array.isArray(value)) return value.flatMap(strings)
    if (value?.props) return strings(Object.values(value.props))
    return []
  }
  return (bundle.parser.parse(code).root?.props?.blocks ?? []).map((b) => strings(b).join(' '))
}

const BOARD = `root = Board([h, s])
h = Heading("Agent loop")
s = Steps([s1, s2])
s1 = StepItem("Perceive", "reads")
s2 = StepItem("Decide", "picks")`

const EVOLVED = `root = Board([h, s, c])
h = Heading("Agent loop and memory")
s = Steps([s1, s2, s3])
s1 = StepItem("Perceive", "reads")
s2 = StepItem("Decide", "picks")
s3 = StepItem("Act", "runs")
c = Callout("tip", "memory matters")
`

test('comments and prose after a fenced answer do not discard valid blocks', () => {
  const answer = '```openui\nroot = Board([\n h, // title\n c\n]) // the agent\'s board\nh = Heading("https://example.com")\nc = Callout("tip", "memory matters")\n```\nHere\'s your updated board.'
  const result = finalizeBoard('', answer, bundle.parser)
  assert.equal(result.ok, true)
  assert.deepEqual(shown(result.code), ['https://example.com', 'tip memory matters'])
})

test('a cut-off rewrite does not mix old and new child statements in one block', () => {
  const answer = 'root = Board([h, s])\nh = Heading("New topic")\ns = Steps([s1, s2])\ns1 = StepItem("New", "first")\ns2 = StepItem("incomplete'
  const result = finalizeBoard(BOARD, answer, bundle.parser)
  assert.equal(result.ok, true)
  assert.deepEqual(shown(result.code), ['New topic', 'Perceive reads Decide picks'])
})

test('streaming an evolution never removes or empties a block that was on screen', () => {
  const seen = []
  for (let end = 1; end <= EVOLVED.length; end++) {
    const code = previewEvolution(BOARD, EVOLVED.slice(0, end), bundle.parser)
    const blocks = shown(code)
    assert.ok(blocks.length >= 2, `blocks disappeared at char ${end}:\n${code}`)
    assert.match(blocks[0], /Agent loop/)
    assert.match(blocks[1], /Perceive reads Decide picks/)
    assert.deepEqual(parseProblems(bundle, code), [], code)
    seen.push(blocks.join(' | '))
  }
  const stages = [...new Set(seen)]
  assert.ok(stages.length >= 4, `expected visible progress, got ${stages.length} stages`)
  assert.equal(stages[0], 'Agent loop | Perceive reads Decide picks')
  assert.equal(stages.at(-1), 'Agent loop and memory | Perceive reads Decide picks Act runs | tip memory matters')
})

test('a block is only swapped once its new version is whole', () => {
  const partial = 'root = Board([h, s])\nh = Heading("New title")\ns = Steps([s1, s2])\ns1 = StepItem("Look", "x")\n'
  const blocks = shown(previewEvolution(BOARD, partial, bundle.parser))
  assert.deepEqual(blocks, ['New title', 'Perceive reads Decide picks'])
})

test('renamed blocks replace their equivalent instead of piling up', () => {
  const partial = 'root = Board([title])\ntitle = Heading("New title")\n'
  assert.deepEqual(shown(previewEvolution(BOARD, partial, bundle.parser)), ['New title', 'Perceive reads Decide picks'])
})

test('retained and new blocks that reuse a statement name do not overwrite each other', () => {
  const partial = 'root = Board([extra])\nextra = DescriptionList([s1])\ns1 = DescriptionItem("memory", "long term")\n'
  const code = previewEvolution(BOARD, partial, bundle.parser)
  assert.deepEqual(parseProblems(bundle, code), [], code)
  const all = shown(code).join(' | ')
  assert.match(all, /Perceive reads Decide picks/)
  assert.match(all, /memory long term/)
})

test('the finished answer decides what stays', () => {
  const result = finalizeBoard(BOARD, 'root = Board([h])\nh = Heading("Only this")', bundle.parser)
  assert.equal(result.ok, true)
  assert.equal(result.degraded, false)
  assert.deepEqual(shown(result.code), ['Only this'])
})

test('answers that cannot draw anything are rejected', () => {
  const bad = [
    '',
    'Sure! Here is your board.',
    'root = Board([])',
    'root = Board([x, y])',
    'root = Board([c])\nc = Cell("invented")',
    'root = Board([c])\nc = Callout("not-a-type", "x")',
    'root = Board([s])\ns = Steps([s1, s2',
    'unused = Heading("never referenced")',
  ]
  for (const answer of bad) {
    const result = finalizeBoard(BOARD, answer, bundle.parser)
    assert.equal(result.ok, false, answer)
    assert.equal(result.code, BOARD)
    assert.equal(finalizeBoard('', answer, bundle.parser).ok, false, answer)
  }
})

test('one broken block keeps its previous version and the rest updates', () => {
  const answer = `root = Board([h, s])
h = Heading("New title")
s = Steps([s1, s9])
s1 = StepItem("Perceive", "reads")`
  const result = finalizeBoard(BOARD, answer, bundle.parser)
  assert.equal(result.ok, true)
  assert.equal(result.degraded, true)
  assert.deepEqual(shown(result.code), ['New title', 'Perceive reads Decide picks'])
})

test('a truncated answer keeps what was not rewritten', () => {
  const result = finalizeBoard(BOARD, 'root = Board([h, s])\nh = Heading("New title")\ns = Steps([s1, ', bundle.parser)
  assert.equal(result.ok, true)
  assert.equal(result.degraded, true)
  assert.deepEqual(shown(result.code), ['New title', 'Perceive reads Decide picks'])
})

test('a model that only sends the changed statements patches the board', () => {
  const patch = finalizeBoard(BOARD, 's2 = StepItem("Decide", "chooses a tool")', bundle.parser)
  assert.equal(patch.ok, true)
  assert.deepEqual(shown(patch.code), ['Agent loop', 'Perceive reads Decide chooses a tool'])

  const withRoot = finalizeBoard(BOARD, 'root = Board([h, s, c])\nc = Callout("tip", "added")', bundle.parser)
  assert.equal(withRoot.ok, true)
  assert.deepEqual(parseProblems(bundle, withRoot.code), [], withRoot.code)
  assert.deepEqual(shown(withRoot.code), ['Agent loop', 'Perceive reads Decide picks', 'tip added'])
})

test('fences, comments and object literals survive the merge', () => {
  const answer = '```openui\n// a comment\nroot = Board([t])\nt = Table(["a"], [["cell"]])\n```'
  const result = finalizeBoard('', answer, bundle.parser)
  assert.equal(result.ok, true)
  assert.deepEqual(parseProblems(bundle, result.code), [], result.code)
  assert.equal(completeSource('root = Board([h])\nh = Heading("x")\ns = Steps([s1,'), 'root = Board([h])\nh = Heading("x")')
})

test('every pack can evolve from one board to another without a broken frame', () => {
  const said = [
    'Hoy vemos cómo un agente percibe, decide y guarda memoria',
    'Comparamos 400ms rápido contra 4 segundos grande',
    'Nuestro bot de Discord se quedó pillado al desplegar el viernes',
  ]
  for (const packs of [['elastic'], ['excali'], ['genz'], ['elastic', 'excali', 'genz']]) {
    const { parser } = lib.getBoardLibrary(packs, { stub: true })
    const boards = said.map((text) => generateFallbackOpenUI({ text, packs, mode: 'teacher' }))
    for (const previous of boards) {
      for (const next of boards) {
        const count = parser.parse(previous).root.props.blocks.length
        for (let end = 1; end <= next.length; end += 7) {
          const code = previewEvolution(previous, next.slice(0, end), parser)
          const where = `${packs} at ${end}\n${code}`
          // A brand new block may still be waiting for its children; nothing may be invalid.
          const invalid = parseProblems({ parser }, code).filter((p) => !p.startsWith('unresolved:'))
          assert.deepEqual(invalid, [], where)
          assert.ok(parser.parse(code).root.props.blocks.length >= count, where)
        }
        const result = finalizeBoard(previous, next, parser)
        assert.deepEqual([result.ok, result.degraded, result.code], [true, false, next])
      }
    }
  }
})

test('the new-scene marker is recognised as soon as its line is complete', () => {
  assert.equal(readSceneMarker(''), null)
  assert.equal(readSceneMarker('// @new-'), null)
  assert.deepEqual(readSceneMarker('// @new-scene\nroot'), { newScene: true })
  assert.deepEqual(readSceneMarker('```openui\n// @new-scene\n'), { newScene: true })
  assert.deepEqual(readSceneMarker('root = Board('), { newScene: false })
})

const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

/** A fetch whose response the test writes by hand. */
function fakeServer() {
  const requests = []
  const fetchImpl = async (_url, { body, signal }) => {
    let controller
    const stream = new ReadableStream({ start: (c) => (controller = c) })
    signal.addEventListener('abort', () => controller.error(signal.reason))
    const write = (text) => controller.enqueue(new TextEncoder().encode(text))
    requests.push({
      body: JSON.parse(body),
      delta: (text) => write(frame('delta', { text })),
      done: (code, extra = {}) => write(frame('done', { source: 'llm', code, newScene: false, ...extra })),
      fail: () => write(frame('error', { error: 'llm-http-500' })),
      cut: () => controller.close(),
    })
    return new Response(stream)
  }
  return { fetchImpl, requests }
}

const tick = () => new Promise((r) => setTimeout(r, 5))

function session(options = {}) {
  const server = fakeServer()
  let scenes = []
  const notices = []
  const board = createBoardSession({
    getScenes: () => scenes,
    setScenes: (next) => (scenes = next),
    getSettings: () => ({ mode: 'visualizer', packs: ['elastic'] }),
    loadCompiler: async () => ({
      preview: (previous, partial) => previewEvolution(previous, partial, bundle.parser),
      finalize: (previous, answer) => finalizeBoard(previous, answer, bundle.parser),
      complete: completeSource,
    }),
    onNotice: (kind) => notices.push(kind),
    fetchImpl: server.fetchImpl,
    ...options,
  })
  const say = (text, extra = {}) => board.submit({ text, voice: true, ...extra })
  /** Puts one finished scene on the board. */
  const seed = async () => {
    say('agent loop')
    await tick()
    server.requests[0].done(BOARD)
    await board.idle()
  }
  return { board, say, seed, requests: server.requests, notices, scenes: () => scenes }
}

test('turns run one at a time and speech that arrives meanwhile is merged, not lost', async () => {
  const { board, say, seed, requests, scenes } = session()
  await seed()
  say('first')
  await tick()
  say('second', { attributed: 'Ana: second' })
  say('third')
  await tick()
  assert.equal(requests.length, 2, 'the next request waits for the running one')

  requests[1].done(EVOLVED)
  await tick()
  assert.equal(requests.length, 3)
  assert.equal(requests[2].body.text, 'second third')
  assert.equal(requests[2].body.attributed, 'Ana: second\nthird')
  assert.equal(requests[2].body.currentCode, EVOLVED.trim(), 'it builds on the board the previous turn left')
  requests[2].done(EVOLVED)
  await board.idle()
  assert.equal(scenes().length, 1)
})

test('a new-scene turn is never merged into the one before it', async () => {
  const ran = []
  let release
  const queue = createTurnQueue({
    run: async (turn) => {
      ran.push(turn.text)
      if (ran.length === 1) await new Promise((r) => (release = r))
    },
  })
  queue.push({ text: 'a', voice: true })
  queue.push({ text: 'b', voice: true })
  queue.push({ text: 'c', voice: true, newScene: true })
  queue.push({ text: 'd', voice: true })
  queue.push({ text: 'typed' })
  release()
  await queue.idle()
  assert.deepEqual(ran, ['a', 'b', 'c d', 'typed'])
})

test('the scene evolves on screen while the answer streams', async () => {
  const { board, say, seed, requests, scenes } = session()
  await seed()
  say('now memory')
  await tick()
  requests[1].delta('root = Board([h, s, c])\nh = Heading("Agent loop and memory")\n')
  await tick()
  assert.deepEqual(shown(scenes()[0].code), ['Agent loop and memory', 'Perceive reads Decide picks'])
  assert.equal(scenes()[0].streaming, true)
  requests[1].done(EVOLVED)
  await board.idle()
  assert.equal(scenes()[0].streaming, false)
  assert.equal(shown(scenes()[0].code).length, 3)
})

test('a failed or unusable answer keeps the last good board and resends the words', async () => {
  const failures = {
    'server error': (r) => r.fail(),
    'stream cut halfway': (r) => (r.delta('root = Board([h])\nh = Heading("half")\n'), r.cut()),
    'invalid answer': (r) => r.done('I cannot help with that.'),
  }
  for (const [name, break_] of Object.entries(failures)) {
    const { board, say, seed, requests, notices, scenes } = session()
    await seed()
    say('lost words')
    await tick()
    break_(requests[1])
    await board.idle()
    assert.equal(scenes().length, 1, name)
    assert.equal(scenes()[0].code, BOARD, name)
    assert.equal(scenes()[0].streaming, false, name)
    assert.deepEqual(notices, ['kept'], name)

    say('and more')
    await tick()
    assert.equal(requests[2].body.text, 'lost words and more', name)
    requests[2].done(EVOLVED)
    await board.idle()
  }
})

test('failed words are retried once, so one bad phrase cannot break every turn after it', async () => {
  const { board, say, seed, requests } = session()
  await seed()
  for (const text of ['poison', 'second', 'third']) {
    say(text)
    await tick()
    requests.at(-1).fail()
    await board.idle()
  }
  assert.deepEqual(requests.slice(1).map((r) => r.body.text), ['poison', 'poison second', 'second third'])
})

test('a failed turn is retried on its original scene before a new topic', async () => {
  const { board, say, seed, requests } = session()
  await seed()
  say('old topic')
  await tick()
  requests[1].fail()
  await board.idle()
  say('new topic', { newScene: true })
  await tick()
  assert.equal(requests[2].body.text, 'old topic')
  assert.equal(requests[2].body.currentCode, BOARD)
  requests[2].done(EVOLVED)
  await tick()
  assert.equal(requests[3].body.text, 'new topic')
  assert.equal(requests[3].body.currentCode, '')
  requests[3].done(BOARD)
  await board.idle()
})

test('a server that goes quiet times out instead of blocking every later turn', async () => {
  const { board, say, requests, notices, scenes } = session({ idleTimeoutMs: 30 })
  say('hello')
  await board.idle()
  assert.deepEqual(notices, ['dropped'])
  assert.deepEqual(scenes(), [])
  say('again')
  await tick()
  assert.equal(requests[1].body.text, 'hello again')
  requests[1].done(BOARD)
  await board.idle()
  assert.equal(scenes().length, 1)
})

test('a new scene that breaks is removed, one that got part of the way is kept', async () => {
  const broken = session()
  await broken.seed()
  broken.say('other topic', { newScene: true })
  await tick()
  broken.requests[1].done('nonsense')
  await broken.board.idle()
  assert.deepEqual(broken.scenes().map((s) => s.code), [BOARD])
  broken.say('still the other topic')
  await tick()
  assert.equal(broken.requests[2].body.currentCode, '', 'the retry still opens its own scene')
  broken.board.clear()

  const partial = session()
  partial.say('topic')
  await tick()
  partial.requests[0].delta('root = Board([h, s])\nh = Heading("arrived")\ns = Steps([')
  await tick()
  partial.requests[0].cut()
  await partial.board.idle()
  assert.deepEqual(shown(partial.scenes()[0].code), ['arrived'])
  assert.deepEqual(partial.notices, ['partial'])
})

test('when the model opens a new scene mid-stream the old one stays untouched', async () => {
  let opened = 0
  const { board, say, seed, requests, scenes } = session({ onSceneOpened: () => opened++ })
  await seed()
  say('photosynthesis')
  await tick()
  requests[1].delta('// @new-scene\nroot = Board([p])\np = Heading("Photosynthesis")\n')
  await tick()
  assert.equal(scenes().length, 2)
  assert.equal(scenes()[0].code, BOARD)
  assert.equal(scenes()[0].streaming, false)
  assert.match(scenes()[1].code, /Photosynthesis/)
  requests[1].done('root = Board([p])\np = Heading("Photosynthesis")', { newScene: true })
  await board.idle()
  assert.equal(scenes().length, 2)
  assert.equal(opened, 1)
})

test('clearing the board cancels the running turn and drops the waiting ones', async () => {
  const { board, say, requests, notices, scenes } = session()
  say('one')
  await tick()
  say('two')
  board.clear()
  await board.idle()
  assert.equal(requests.length, 1)
  assert.deepEqual(notices, [])
  say('fresh start')
  await tick()
  assert.equal(requests[1].body.text, 'fresh start')
  requests[1].done(BOARD)
  await board.idle()
  assert.equal(scenes().at(-1).streaming, false)
})

test('a stream that ends without a result is an error', async () => {
  const fetchImpl = async () => new Response(frame('delta', { text: 'root' }))
  await assert.rejects(readBoardStream({ body: {}, fetchImpl }), /board-stream-cut/)
})

/** An OpenAI-compatible endpoint that misbehaves on demand, in front of the real app. */
async function withLlm(handler, check) {
  const llm = createServer(handler)
  await new Promise((r) => llm.listen(0, '127.0.0.1', r))
  const saved = { key: process.env.LLM_API_KEY, url: process.env.LLM_BASE_URL }
  process.env.LLM_API_KEY = 'test'
  process.env.LLM_BASE_URL = `http://127.0.0.1:${llm.address().port}`
  const app = createApp({ llmIdleTimeoutMs: 100 }).listen(0, '127.0.0.1')
  await new Promise((r) => app.once('listening', r))
  const base = `http://127.0.0.1:${app.address().port}`
  try {
    await check((body) => readBoardStream({ body, fetchImpl: (path, init) => fetch(base + path, init) }))
  } finally {
    app.close()
    llm.close()
    llm.closeAllConnections()
    for (const [name, value] of [['LLM_API_KEY', saved.key], ['LLM_BASE_URL', saved.url]]) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
}

const BROKEN_LLMS = {
  'HTTP 500': (_req, res) => res.writeHead(500).end(),
  'empty answer': (_req, res) => res.end('data: [DONE]\n\n'),
  'goes quiet': (_req, res) => res.writeHead(200).write(': hello\n\n'),
}

for (const [name, handler] of Object.entries(BROKEN_LLMS)) {
  test(`server, LLM ${name}: reports an error when a board exists, falls back when none does`, async () => {
    await withLlm(handler, async (ask) => {
      await assert.rejects(ask({ text: 'more detail', currentCode: BOARD }), /llm|abort/i)
      const done = await ask({ text: 'how an agent works' })
      assert.match(done.source, /fallback$/)
      assert.equal(finalizeBoard('', done.code, bundle.parser).ok, true)
    })
  })
}
