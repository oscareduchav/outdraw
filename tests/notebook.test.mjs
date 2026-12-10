/**
 * The training notebook and the runtime must encode inputs identically. This runs the
 * notebook's stdlib-only contract cell with python3 and compares it with trainedHead.js.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { gateFeatures, gateInputText } from '../server/gate/trainedHead.js'
import { ACTIONS } from '../server/gate/config.js'
import { createDecisionLog } from '../src/lib/gate/decisionLog.js'

const notebook = JSON.parse(readFileSync(new URL('../ml/train_gate_colab.ipynb', import.meta.url), 'utf8'))
const cells = notebook.cells.filter((c) => c.cell_type === 'code').map((c) => c.source.join(''))

const hasPython = spawnSync('python3', ['--version']).status === 0

const CASES = [
  { scene: '', speech: 'eh pues o sea bueno', pauseMs: 500, sinceMs: null },
  { scene: 'hoy vemos cómo funciona un agente. '.repeat(20), speech: "it's the 2nd ¿vale? última, canción", pauseMs: 25000, sinceMs: 9000 },
  { scene: 'a', speech: 'word '.repeat(300), pauseMs: 0, sinceMs: 500000 },
]

test('notebook declares the same labels as the runtime', () => {
  const contract = cells.find((c) => c.includes('def gate_features'))
  assert.ok(contract.includes(`LABELS = ${JSON.stringify(ACTIONS).replaceAll(',', ', ')}`))
})

test('notebook and runtime encode inputs identically', { skip: !hasPython && 'python3 not available' }, () => {
  const contract = cells.find((c) => c.includes('def gate_features'))
  const script = `import re, unicodedata, json, sys\n${contract}\ncases = json.load(sys.stdin)\nprint(json.dumps([[gate_input_text(c["scene"], c["speech"]), gate_features(c["pauseMs"], c["speech"], c["sinceMs"], bool(c["scene"]))] for c in cases]))`
  const run = spawnSync('python3', ['-I', '-c', script], { input: JSON.stringify(CASES), encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  const fromPython = JSON.parse(run.stdout)
  CASES.forEach((c, i) => {
    const [text, features] = fromPython[i]
    assert.equal(text, gateInputText(c.scene, c.speech))
    const js = gateFeatures({ pauseMs: c.pauseMs, text: c.speech, msSinceUpdate: c.sinceMs ?? Infinity, hasScene: Boolean(c.scene) })
    features.forEach((v, j) => assert.ok(Math.abs(v - js[j]) < 1e-9, `case ${i} feature ${j}: ${v} vs ${js[j]}`))
  })
})

test('exported decision logs use the schema the notebook reads', () => {
  const log = createDecisionLog()
  log.add({ action: 'EVOLVE' }, { text: 'hola', sceneText: 'x', pauseMs: 912.4, msSinceUpdate: Infinity, hasScene: true })
  const record = JSON.parse(log.toJsonl().trim())
  assert.deepEqual(record, { scene_text: 'x', text: 'hola', pause_ms: 912, ms_since_update: null, has_scene: true, label: 'EVOLVE' })
  const loaderCell = cells.find((c) => c.includes('def load_session_log'))
  for (const key of ['scene_text', 'text', 'pause_ms', 'ms_since_update', 'has_scene', 'label']) {
    assert.ok(loaderCell.includes(`"${key}"`), `loader does not read ${key}`)
  }
})

test('the example session log is valid', () => {
  const lines = readFileSync(new URL('../ml/session_log.example.jsonl', import.meta.url), 'utf8').trim().split('\n')
  for (const line of lines) assert.ok(ACTIONS.includes(JSON.parse(line).label))
})
