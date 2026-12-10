/**
 * Layer-2 gate configuration: model identifiers, cache location and the `Asiduidad` cadence
 * profiles that turn model signals into WAIT / EVOLVE / NEW_SCENE decisions.
 */
import { homedir } from 'node:os'
import { join } from 'node:path'

export const MODEL_CACHE_DIR =
  process.env.OUTDRAW_MODEL_CACHE || join(homedir(), '.cache', 'outdraw', 'models')

export const EMBEDDING_MODEL = process.env.OUTDRAW_EMBEDDING_MODEL || 'onnx-community/embeddinggemma-300m-ONNX'
export const EMBEDDING_DTYPE = process.env.OUTDRAW_EMBEDDING_DTYPE || 'q4'

export const SMART_TURN_REPO = 'pipecat-ai/smart-turn-v3'
export const SMART_TURN_FILE = 'smart-turn-v3.2-cpu.onnx'

export const ACTIONS = ['WAIT', 'EVOLVE', 'NEW_SCENE']

/**
 * minWords       new meaningful words needed before the board may change.
 * minIntervalMs  quiet period after the previous board update.
 * minPauseMs     silence that counts as the speaker finishing a thought.
 * maxWaitMs      silence after which buffered speech is flushed even if it looks unfinished.
 * maxBufferWords buffered words that force a flush during a non-stop monologue.
 * shiftMargin    how far similarity must fall below the topic's own baseline to open a scene.
 * cueIntervalMs  minimum spacing between teacher whispers.
 */
export const CADENCE_PROFILES = {
  low: {
    minWords: 22,
    minIntervalMs: 20000,
    minPauseMs: 1400,
    maxWaitMs: 12000,
    maxBufferWords: 90,
    shiftMargin: 0.04,
    cueIntervalMs: 180000,
  },
  medium: {
    minWords: 9,
    minIntervalMs: 6000,
    minPauseMs: 800,
    maxWaitMs: 6000,
    maxBufferWords: 55,
    shiftMargin: 0,
    cueIntervalMs: 90000,
  },
  live: {
    minWords: 4,
    minIntervalMs: 1500,
    minPauseMs: 450,
    maxWaitMs: 3000,
    maxBufferWords: 30,
    shiftMargin: -0.02,
    cueIntervalMs: 45000,
  },
}

export function cadenceProfile(cadence) {
  return CADENCE_PROFILES[cadence] || CADENCE_PROFILES.medium
}
