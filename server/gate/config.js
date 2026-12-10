/**
 * Model identifiers and cache location for the local ONNX models.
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
