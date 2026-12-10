/**
 * Holds transcribed speech until the gate says the board should change. Both voice feeds
 * (browser mic and Discord bridge) push into this, so `Asiduidad` behaves the same.
 */
import { cadenceProfile } from '../../../server/gate/cadence.js'

export function createSpeechBuffer({
  evaluate,
  getContext,
  onAction,
  onDecision = () => {},
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
}) {
  let parts = []
  let turnProbability = null
  const joined = () => parts.map((p) => p.text).join(' ')
  // In a call it matters who said what; the gate only needs the words.
  const attributed = () =>
    parts.some((p) => p.speaker) ? parts.map((p) => (p.speaker ? `${p.speaker}: ${p.text}` : p.text)).join('\n') : ''
  let lastSpeechAt = 0
  let timer = null
  let checking = false
  let dirty = false

  function schedule(ms) {
    clearTimer(timer)
    timer = setTimer(check, Math.max(0, ms))
  }

  async function check() {
    if (checking) {
      dirty = true
      return
    }
    if (!parts.length) return
    checking = true
    dirty = false
    const text = joined()
    const pauseMs = Math.max(0, now() - lastSpeechAt)
    const context = getContext()
    let decision
    try {
      decision = await evaluate({ ...context, text, pauseMs, turnProbability })
    } catch {
      // Without a gate the board still has to work: behave like before it existed.
      decision = { action: 'EVOLVE', reason: 'gate-unreachable' }
    }
    checking = false
    if (!parts.length) return // reset() ran while we were waiting
    onDecision(decision, { ...context, text, pauseMs, turnProbability })

    // More speech arrived while deciding: judge the whole thing again.
    if (dirty || joined() !== text) return schedule(0)

    if (decision.action === 'WAIT') {
      const { minPauseMs, maxWaitMs, minIntervalMs } = cadenceProfile(context.cadence)
      const cooldownDue =
        context.hasScene && Number.isFinite(context.msSinceUpdate)
          ? pauseMs + Math.max(0, minIntervalMs - context.msSinceUpdate)
          : 0
      // Look again at the next moment the answer could differ; give up until new speech after that.
      const next = [minPauseMs, cooldownDue, maxWaitMs].filter((t) => t > pauseMs + 50).sort((a, b) => a - b)[0]
      if (next) schedule(next - pauseMs)
      return
    }
    const { attributed: who } = take()
    onAction(decision.action, text, { attributed: who })
  }

  function take() {
    const text = joined()
    const who = attributed()
    parts = []
    turnProbability = null
    return { text, attributed: who }
  }

  return {
    /** The voice input closed: send what is waiting without asking the gate. Stray words are dropped. */
    flush() {
      clearTimer(timer)
      const { text, attributed: who } = take()
      if (text.split(/\s+/).length >= 3) onAction('EVOLVE', text, { attributed: who })
    },
    /** A finished transcription segment. `pauseMs` is the silence already heard after it. */
    push(text, meta = {}) {
      const clean = String(text || '').trim()
      if (!clean) return
      parts.push({ text: clean, speaker: meta.speaker || '' })
      turnProbability = meta.turnProbability ?? null
      lastSpeechAt = now() - (meta.pauseMs || 0)
      schedule(0)
    },
    /** The speaker is talking again: the pause is over. */
    speaking() {
      if (!parts.length) return
      lastSpeechAt = now()
      turnProbability = null
      schedule(cadenceProfile(getContext().cadence).minPauseMs)
    },
    pending: joined,
    reset() {
      parts = []
      turnProbability = null
      clearTimer(timer)
    },
  }
}

export async function requestGate(signals) {
  const res = await fetch('/api/gate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Infinity is not valid JSON; the server treats a missing value as "long ago".
    body: JSON.stringify(signals, (_key, value) => (value === Infinity ? null : value)),
    signal: AbortSignal.timeout(4000),
  })
  if (!res.ok) throw new Error(`gate HTTP ${res.status}`)
  return res.json()
}
