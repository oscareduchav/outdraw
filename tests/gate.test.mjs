import test from 'node:test'
import assert from 'node:assert/strict'
import { createGate } from '../server/gate/index.js'
import { decide } from '../server/gate/policy.js'
import { CADENCE_PROFILES } from '../server/gate/cadence.js'
import { gateFeatures, gateInputText, softmax } from '../server/gate/trainedHead.js'
import { contentWords, detectLang, hasTopicShiftCue, looksUnfinished } from '../server/text.js'
import { createSpeechBuffer } from '../src/lib/gate/speechBuffer.js'
import { createCueScheduler } from '../src/lib/gate/teacherCues.js'
import { trimTrailingSilence } from '../src/lib/harnesses/turnAudio.js'
import { createApp } from '../server/index.js'
import { SESSIONS, replay } from './helpers/session.mjs'

const rulesOnly = () => createGate({ embedder: async () => null, trainedHead: async () => null })

test('transcript heuristics handle Spanish and English speech', () => {
  assert.deepEqual(contentWords('eh, o sea, bueno, pues, em'), [])
  assert.deepEqual(contentWords('um, you know, like, yeah'), [])
  assert.equal(looksUnfinished('y esto pasa porque'), true)
  assert.equal(looksUnfinished('and the reason is that'), true)
  assert.equal(looksUnfinished('primero percibe, luego decide,'), true)
  assert.equal(looksUnfinished('el ciclo se repite hasta terminar'), false)
  assert.equal(looksUnfinished('that is the whole loop.'), false)
  assert.equal(hasTopicShiftCue('vale, cambiando de tema, mañana hay examen'), true)
  assert.equal(hasTopicShiftCue('ok moving on to the second part'), true)
  assert.equal(hasTopicShiftCue('el agente repite el ciclo'), false)
  assert.equal(detectLang('vamos a ver cómo funciona'), 'es')
  assert.equal(detectLang('let us see how this works'), 'en')
})

test('policy: cadence changes how much speech the board waits for', () => {
  const signals = { text: 'the tree stays balanced after rotating.', pauseMs: 1500, hasScene: true }
  assert.equal(decide({ ...signals, cadence: 'live' }).action, 'EVOLVE')
  assert.equal(decide({ ...signals, cadence: 'low' }).action, 'WAIT')
  assert.ok(CADENCE_PROFILES.low.cueIntervalMs > CADENCE_PROFILES.live.cueIntervalMs)
})

test('policy: the audio turn model overrides weak text evidence', () => {
  const base = { text: 'so the next step is to look at what happens when it fails', pauseMs: 900, hasScene: true }
  assert.equal(decide({ ...base, turnProbability: 0.05 }).reason, 'mid-sentence')
  assert.equal(decide({ ...base, turnProbability: 0.95 }).action, 'EVOLVE')
  // A confident end of turn skips the silence requirement.
  assert.equal(decide({ ...base, pauseMs: 100, turnProbability: 0.95 }).action, 'EVOLVE')
  assert.equal(decide({ ...base, pauseMs: 100 }).reason, 'short-pause')
})

test('policy: long silence or a non-stop monologue flushes the buffer', () => {
  assert.equal(decide({ text: 'y entonces la memoria larga de', pauseMs: 7000, hasScene: true }).action, 'EVOLVE')
  const monologue = Array.from({ length: 60 }, (_, i) => `palabra${i}`).join(' ')
  assert.equal(decide({ text: monologue, pauseMs: 0, hasScene: true }).action, 'EVOLVE')
  assert.equal(decide({ text: 'eh vale', pauseMs: 60000, hasScene: true }).action, 'WAIT')
})

test('policy: trained head probabilities can hold or split', () => {
  const base = { text: 'and the second property of these trees is their height bound', pauseMs: 900, hasScene: true }
  assert.equal(decide({ ...base, head: { WAIT: 0.9, EVOLVE: 0.05, NEW_SCENE: 0.05 } }).reason, 'model')
  assert.equal(decide({ ...base, head: { WAIT: 0.1, EVOLVE: 0.1, NEW_SCENE: 0.8 } }).action, 'NEW_SCENE')
  assert.equal(decide({ ...base, similarity: 0.1, head: { WAIT: 0, EVOLVE: 0.9, NEW_SCENE: 0.1 } }).action, 'EVOLVE')
})

for (const session of SESSIONS) {
  test(`rules-only gate on a noisy session: ${session.name}`, async () => {
    const results = await replay(rulesOnly(), session)
    for (const { step, action, reason } of results) {
      assert.equal(action, step.rulesExpect || step.expect, `"${step.text}" (${reason})`)
    }
  })
}

test('trained-head input encoding is bounded and stable', () => {
  const features = gateFeatures({ pauseMs: 25000, text: 'a b c', msSinceUpdate: Infinity, hasScene: false })
  assert.deepEqual(features, [1, 0.03, 1, 0])
  assert.equal(gateInputText('x'.repeat(900), 'hola'), `scene: ${'x'.repeat(300)}\nspeech: hola`)
  const probs = softmax([2, 1, 0])
  assert.ok(Math.abs(probs.reduce((a, b) => a + b) - 1) < 1e-9 && probs[0] > probs[1])
})

/** Minimal fake clock for the browser-side buffer. */
function fakeTimers() {
  let now = 0
  let timers = []
  let id = 0
  const flush = () => new Promise((r) => setImmediate(r))
  return {
    now: () => now,
    setTimer(fn, ms) {
      timers.push({ id: ++id, at: now + ms, fn })
      return id
    },
    clearTimer(target) {
      timers = timers.filter((t) => t.id !== target)
    },
    async advance(ms) {
      const end = now + ms
      for (;;) {
        await flush()
        const next = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0]
        if (!next) break
        timers = timers.filter((t) => t !== next)
        now = next.at
        next.fn()
      }
      now = end
      await flush()
    },
  }
}

function bufferHarness(cadence = 'medium') {
  const clock = fakeTimers()
  const gate = rulesOnly()
  const actions = []
  const buffer = createSpeechBuffer({
    evaluate: (s) => gate.evaluate(s),
    getContext: () => ({ cadence, hasScene: actions.length > 0, sceneText: '' }),
    onAction: (action, text) => actions.push({ action, text, at: clock.now() }),
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  })
  return { clock, buffer, actions }
}

test('speech buffer joins fragments and waits for the thought to finish', async () => {
  const { clock, buffer, actions } = bufferHarness()
  buffer.push('hoy vamos a ver cómo funciona un agente y por qué', { pauseMs: 900 })
  await clock.advance(1000)
  assert.equal(actions.length, 0)
  buffer.speaking()
  buffer.push('repite el mismo bucle hasta resolver la tarea.', { pauseMs: 900 })
  await clock.advance(100)
  assert.equal(actions.length, 1)
  assert.equal(actions[0].action, 'NEW_SCENE')
  assert.match(actions[0].text, /hoy vamos .* hasta resolver la tarea\./)
  assert.equal(buffer.pending(), '')
})

test('speech buffer flushes an unfinished sentence after a long silence', async () => {
  const { clock, buffer, actions } = bufferHarness()
  buffer.push('la segunda memoria guarda lo importante entre un día y el', { pauseMs: 0 })
  await clock.advance(4000)
  assert.equal(actions.length, 0)
  await clock.advance(3000)
  assert.equal(actions.length, 1)
  assert.ok(actions[0].at >= CADENCE_PROFILES.medium.maxWaitMs)
})

test('speech buffer never loses speech when the gate is down', async () => {
  const clock = fakeTimers()
  const actions = []
  const buffer = createSpeechBuffer({
    evaluate: async () => {
      throw new Error('offline')
    },
    getContext: () => ({ cadence: 'medium' }),
    onAction: (action, text) => actions.push([action, text]),
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  })
  buffer.push('hola')
  await clock.advance(10)
  assert.deepEqual(actions, [['EVOLVE', 'hola']])
})

test('teacher whispers respect the cadence interval and the speaker language', () => {
  let t = 0
  const cues = createCueScheduler({ now: () => t })
  const say = (text, cadence = 'medium') => cues.observe({ text, action: 'EVOLVE', cadence })
  assert.equal(say('the agent perceives the environment and decides'), null, 'never on the first sentence')
  t = 60000
  assert.equal(say('then it executes a tool'), null, 'too soon for medium (90 s)')
  t = 95000
  const cue = say('the observation goes back into memory')
  assert.equal(cue.kind, 'Check')
  assert.match(cue.text, /observation/)
  t = 100000
  assert.equal(say('and the loop repeats'), null)
  t = 150000
  assert.ok(say('la memoria larga guarda lo importante entre sesiones', 'live'), 'live cadence whispers every 45 s')
})

test('teacher whispers flag filler-heavy stretches', () => {
  let t = 0
  const cues = createCueScheduler({ now: () => t })
  const messy = 'eh pues o sea bueno em como que vale pues eso eh o sea la cosa ya sabes'
  cues.observe({ text: messy, action: 'EVOLVE', cadence: 'live' })
  t = 50000
  assert.equal(cues.observe({ text: messy, action: 'EVOLVE', cadence: 'live' }).kind, 'Ritmo')
})

test('trailing silence is cut before the turn model sees the audio', () => {
  const samples = new Float32Array(32000)
  samples.fill(0.3, 0, 8000)
  assert.equal(trimTrailingSilence(samples).length, 8000 + 3200)
})

test('POST /api/gate and /api/turn over HTTP', async () => {
  const server = createApp({ gate: rulesOnly() }).listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const res = await fetch(`${base}/api/gate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'cambiando de tema, la fotosíntesis ocurre en los cloroplastos.', sceneText: 'agentes', pauseMs: 1200 }),
    })
    const body = await res.json()
    assert.equal(res.status, 200)
    assert.equal(body.action, 'NEW_SCENE')
    assert.equal(body.reason, 'topic-cue')

    const short = await fetch(`${base}/api/turn`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: new Uint8Array(10) })
    assert.equal(short.status, 400)
  } finally {
    server.close()
  }
})

test('speech buffer wakes as soon as cooldown expires instead of waiting for maxWaitMs', async () => {
  const clock = fakeTimers()
  const gate = rulesOnly()
  const actions = []
  const lastUpdateAt = -4500 // 1500 ms remaining on medium's 6000 ms cooldown
  const buffer = createSpeechBuffer({
    evaluate: (s) => gate.evaluate(s),
    getContext: () => ({
      cadence: 'medium',
      hasScene: true,
      sceneText: 'agentes',
      msSinceUpdate: clock.now() - lastUpdateAt,
    }),
    onAction: (action, text) => actions.push({ action, text, at: clock.now() }),
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  })
  buffer.push('los cloroplastos usan la energía del sol para fabricar glucosa.', { pauseMs: 1200 })
  await clock.advance(100)
  assert.equal(actions.length, 0)
  await clock.advance(1600)
  assert.equal(actions.length, 1)
  assert.ok(actions[0].at < CADENCE_PROFILES.medium.maxWaitMs - 1200)
})
