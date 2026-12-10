#!/usr/bin/env node
/**
 * Replays the test transcripts through the gate and prints every decision, rules-only next to
 * whatever models are available (set OUTDRAW_GATE_MODEL to include a trained one).
 *
 *   npm run gate:eval
 */
import { createGate } from '../server/gate/index.js'
import { SESSIONS, replay } from '../tests/helpers/session.mjs'

const rules = createGate({ embedder: async () => null, trainedHead: async () => null })
const full = createGate()

const total = { rules: 0, full: 0, steps: 0 }
for (const session of SESSIONS) {
  console.log(`\n${session.name} (cadence: ${session.cadence})`)
  const [a, b] = [await replay(rules, session), await replay(full, session)]
  session.steps.forEach((step, i) => {
    total.steps++
    total.rules += a[i].action === step.expect
    total.full += b[i].action === step.expect
    const mark = (r) => `${r.action}${r.action === step.expect ? ' ' : '!'}`.padEnd(11)
    console.log(`  rules ${mark(a[i])} models ${mark(b[i])} ${step.text.slice(0, 70) || '(silence)'}`)
  })
}
console.log(`\nmatching the expected decision: rules ${total.rules}/${total.steps}, with models ${total.full}/${total.steps}`)
