/**
 * Audio end-of-turn detection with pipecat-ai/smart-turn v3.2 (int8 ONNX, CPU).
 * Input: 16 kHz mono PCM. Output: probability that the speaker has finished their turn.
 * Preprocessing mirrors the upstream inference.py: keep the last 8 s (left-padded with
 * silence), normalise to zero mean / unit variance, then Whisper log-mel features.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { MODEL_CACHE_DIR, SMART_TURN_REPO, SMART_TURN_FILE } from './config.js'

export const SAMPLE_RATE = 16000
const WINDOW = 8 * SAMPLE_RATE

export function smartTurnPath() {
  return join(MODEL_CACHE_DIR, SMART_TURN_REPO, SMART_TURN_FILE)
}

export function smartTurnEnabled() {
  return process.env.OUTDRAW_SMART_TURN !== 'off' && existsSync(smartTurnPath())
}

export function prepareWindow(samples) {
  const window = new Float32Array(WINDOW)
  const tail = samples.subarray(Math.max(0, samples.length - WINDOW))
  window.set(tail, WINDOW - tail.length)
  let mean = 0
  for (const v of window) mean += v
  mean /= WINDOW
  let variance = 0
  for (const v of window) variance += (v - mean) ** 2
  const std = Math.sqrt(variance / WINDOW + 1e-7)
  for (let i = 0; i < WINDOW; i++) window[i] = (window[i] - mean) / std
  return window
}

let loading = null

async function load() {
  const ort = await import('onnxruntime-node')
  const { WhisperFeatureExtractor } = await import('@huggingface/transformers')
  const extractor = new WhisperFeatureExtractor({
    feature_size: 80,
    sampling_rate: SAMPLE_RATE,
    hop_length: 160,
    chunk_length: 8,
    n_fft: 400,
    n_samples: WINDOW,
    nb_max_frames: 800,
  })
  // One thread is both faster and steadier than the default for a model this small.
  const session = await ort.InferenceSession.create(smartTurnPath(), {
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
    executionMode: 'sequential',
  })

  async function run(samples) {
    const { input_features } = await extractor(prepareWindow(samples))
    const output = await session.run({
      input_features: new ort.Tensor('float32', input_features.data, input_features.dims),
    })
    return output[session.outputNames[0]].data[0]
  }

  let queue = Promise.resolve()
  return {
    predict(samples) {
      const job = queue.then(() => run(samples))
      queue = job.catch(() => {})
      return job
    },
  }
}

export async function getSmartTurn() {
  if (!smartTurnEnabled()) return null
  loading ??= load().catch((err) => {
    console.warn(`[outdraw] smart turn unavailable: ${err?.message || err}`)
    return null
  })
  return loading
}

/** Little-endian signed 16-bit PCM bytes to floats in [-1, 1]. */
export function pcm16ToFloat(buffer) {
  const out = new Float32Array(Math.floor(buffer.length / 2))
  for (let i = 0; i < out.length; i++) out[i] = buffer.readInt16LE(i * 2) / 32768
  return out
}
