import { reactive } from 'vue'

/**
 * Per-meme reaction tallies for the people looking at this screen. Kept in memory so a scene
 * re-render does not reset them; there is deliberately no cross-device sync.
 */
const tallies = reactive(new Map())
const EMPTY = Object.freeze({ up: 0, meh: 0, down: 0 })

export function votesFor(key) {
  return tallies.get(key) || EMPTY
}

export function castVote(key, kind) {
  const current = votesFor(key)
  if (!(kind in EMPTY)) return
  tallies.set(key, { ...current, [kind]: current[kind] + 1 })
}
