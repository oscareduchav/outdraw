/**
 * Integration tests against the real local ONNX models. They skip (and say so) until
 * `npm run models:download` has been run.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGate } from '../server/gate/index.js'
import { embeddingsEnabled, getEmbedder, cosine } from '../server/gate/embedder.js'
import { getSmartTurn, pcm16ToFloat, smartTurnEnabled } from '../server/gate/smartTurn.js'
import { rankMemes } from '../server/memes.js'
import { createApp } from '../server/index.js'
import { SESSIONS, replay } from './helpers/session.mjs'

const noEmbeddings = !embeddingsEnabled() && 'embedding model not downloaded'
const noTurn = !smartTurnEnabled() && 'smart turn model not downloaded'

// jfk-16k.wav: 11 s excerpt of John F. Kennedy's 1961 inaugural address (public domain).
const speech = () => readFileSync(new URL('./fixtures/jfk-16k.wav', import.meta.url)).subarray(44)
const seconds = (pcm, from, to) => pcm.subarray(Math.round(from * 32000), Math.round(to * 32000))

test('embeddings separate same-topic from off-topic speech in ES and EN', { skip: noEmbeddings }, async () => {
  const model = await getEmbedder()
  const scene = await model.embed('Hoy vemos cómo funciona un agente de IA: percibe, decide y ejecuta una herramienta en bucle.')
  const same = await model.embed('si la herramienta falla el modelo lee el error y vuelve a intentarlo')
  const sameEn = await model.embed('the agent keeps calling tools until the task is finished')
  const other = await model.embed('este finde hacemos paella en casa de mi abuela y luego vemos el partido')
  assert.ok(cosine(scene, same) > cosine(scene, other) + 0.08)
  assert.ok(cosine(scene, sameEn) > cosine(scene, other) + 0.08)
})

for (const session of SESSIONS) {
  test(`gate with real embeddings on a noisy session: ${session.name}`, { skip: noEmbeddings }, async () => {
    const results = await replay(createGate({ trainedHead: async () => null }), session)
    for (const { step, action, reason, signals } of results) {
      assert.equal(action, step.expect, `"${step.text}" (${reason}, similarity ${signals.similarity?.toFixed(3)})`)
    }
  })
}

test('meme matching understands situations that share no keywords', { skip: noEmbeddings }, async () => {
  const cases = [
    ['mañana entrego el proyecto y se me ha borrado todo, estoy atacado', 'desperate-man'],
    ['nobody in this lecture is paying any attention, total mayhem', 'village-school'],
    ['llevo media hora en la sala esperando a que os conectéis', 'rug-cat'],
    ['we shipped a risky release right before the weekend with the whole team aboard', 'delaware-deploy'],
  ]
  for (const [query, expected] of cases) {
    const top = await rankMemes(query, { k: 3 })
    assert.equal(top[0].method, 'semantic')
    assert.ok(
      top.some((r) => r.template.id === expected),
      `${query} → ${top.map((r) => `${r.template.id} ${r.score.toFixed(2)}`).join(', ')}`,
    )
  }
})

test('smart turn tells a finished phrase from a cut-off one on real speech', { skip: noTurn }, async () => {
  const model = await getSmartTurn()
  const pcm = speech()
  const finished = await model.predict(pcm16ToFloat(seconds(pcm, 0, 10.5)))
  const midPhrase = await model.predict(pcm16ToFloat(seconds(pcm, 0, 5)))
  assert.ok(finished > 0.5, `finished sentence: ${finished}`)
  assert.ok(midPhrase < 0.5, `mid sentence: ${midPhrase}`)
})

test('POST /api/turn runs the audio model over HTTP', { skip: noTurn }, async () => {
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: seconds(speech(), 2.5, 10.5),
    })
    const { probability } = await res.json()
    assert.equal(res.status, 200)
    assert.ok(probability > 0.5 && probability <= 1)
  } finally {
    server.close()
  }
})
