/**
 * `Asiduidad` profiles: how eager the board is. Shared by the server gate, the browser's
 * speech buffer and the teacher whispers, so it must stay free of Node imports.
 *
 * minWords        new meaningful words needed before the board may change.
 * minIntervalMs   quiet period after the previous board update.
 * minPauseMs      silence that counts as the speaker finishing a thought.
 * maxWaitMs       silence after which buffered speech is flushed even if it looks unfinished.
 * maxBufferWords  buffered words that force a flush during a non-stop monologue.
 * shiftThreshold  cosine similarity to the current scene below which a new scene opens.
 * cueIntervalMs   minimum spacing between teacher whispers.
 */
export const CADENCE_PROFILES = {
  low: {
    minWords: 22,
    minIntervalMs: 20000,
    minPauseMs: 1400,
    maxWaitMs: 12000,
    maxBufferWords: 90,
    shiftThreshold: 0.4,
    cueIntervalMs: 180000,
  },
  medium: {
    minWords: 8,
    minIntervalMs: 6000,
    minPauseMs: 700,
    maxWaitMs: 6000,
    maxBufferWords: 55,
    shiftThreshold: 0.43,
    cueIntervalMs: 90000,
  },
  live: {
    minWords: 4,
    minIntervalMs: 1500,
    minPauseMs: 400,
    maxWaitMs: 3000,
    maxBufferWords: 30,
    shiftThreshold: 0.44,
    cueIntervalMs: 45000,
  },
}

export function cadenceProfile(cadence) {
  return CADENCE_PROFILES[cadence] || CADENCE_PROFILES.medium
}
