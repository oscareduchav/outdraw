/**
 * Runs board turns one at a time, so each one builds on the board the previous one left.
 * Speech that arrives while a turn is running is merged into the next turn: nothing is lost
 * and the board does not fall further behind with every sentence.
 */
export function createTurnQueue({ run, onBusyChange = () => {} }) {
  let waiting = []
  let running = null
  let draining = false
  let drained = Promise.resolve()

  async function drain() {
    while (waiting.length) {
      const turn = waiting.shift()
      running = new AbortController()
      try {
        await run(turn, running.signal)
      } catch (err) {
        console.error('[outdraw] turn failed', err)
      }
    }
    running = null
    draining = false
    onBusyChange(false)
  }

  return {
    /** `voice` turns may be merged; a turn with `newScene` always starts its own. */
    push(turn) {
      const last = waiting.at(-1)
      if (last?.voice && turn.voice && !turn.newScene) {
        waiting[waiting.length - 1] = { ...last, ...mergeSpeech(last, turn), history: turn.history }
      } else {
        waiting.push(turn)
      }
      if (draining) return
      draining = true
      onBusyChange(true)
      drained = drain()
    },
    /** Drops what is waiting and aborts the turn in progress. */
    clear() {
      waiting = []
      running?.abort()
    },
    idle: () => drained,
  }
}

/** Joins two pieces of speech, keeping who said what when either one knows. */
export function mergeSpeech(first, second) {
  const attributed =
    first.attributed || second.attributed
      ? `${first.attributed || first.text}\n${second.attributed || second.text}`
      : ''
  return { text: `${first.text} ${second.text}`, attributed }
}
