/**
 * Optional fine-tuned WAIT / EVOLVE / NEW_SCENE classifier exported by
 * ml/train_gate_colab.ipynb. Point OUTDRAW_GATE_MODEL at the unzipped folder
 * (model_int8.onnx, tokenizer files, gate_config.json). Without it the rule policy runs alone.
 *
 * The text and feature encoding here must match the notebook (tests/notebook.test.mjs).
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve, basename, dirname, join } from 'node:path'
import { words } from '../text.js'
import { ACTIONS } from './config.js'

export function gateInputText(sceneText = '', text = '') {
  return `scene: ${String(sceneText).slice(-300)}\nspeech: ${String(text).slice(-600)}`
}

export function gateFeatures({ pauseMs = 0, text = '', msSinceUpdate = Infinity, hasScene = false } = {}) {
  const clip = (v, max) => Math.max(0, Math.min(max, v)) / max
  return [
    clip(pauseMs / 1000, 10),
    clip(words(text).length, 100),
    clip(Number.isFinite(msSinceUpdate) ? msSinceUpdate / 1000 : 120, 120),
    hasScene ? 1 : 0,
  ]
}

export function softmax(logits) {
  const max = Math.max(...logits)
  const exps = logits.map((v) => Math.exp(v - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((v) => v / sum)
}

let loading = null

async function load(dir) {
  const config = JSON.parse(readFileSync(join(dir, 'gate_config.json'), 'utf8'))
  if (JSON.stringify(config.labels) !== JSON.stringify(ACTIONS)) {
    throw new Error(`unexpected labels ${JSON.stringify(config.labels)}`)
  }
  const ort = await import('onnxruntime-node')
  const { AutoTokenizer, env } = await import('@huggingface/transformers')
  env.localModelPath = dirname(dir)
  const tokenizer = await AutoTokenizer.from_pretrained(basename(dir), { local_files_only: true })
  const session = await ort.InferenceSession.create(join(dir, 'model_int8.onnx'))

  return {
    config,
    async predict(signals) {
      const encoded = await tokenizer(gateInputText(signals.sceneText, signals.text), {
        truncation: true,
        max_length: config.max_length,
      })
      const dims = encoded.input_ids.dims
      const feeds = {
        input_ids: new ort.Tensor('int64', encoded.input_ids.data, dims),
        attention_mask: new ort.Tensor('int64', encoded.attention_mask.data, dims),
        features: new ort.Tensor('float32', Float32Array.from(gateFeatures(signals)), [1, 4]),
      }
      const output = await session.run(feeds)
      const probs = softmax(Array.from(output.logits.data))
      return Object.fromEntries(ACTIONS.map((label, i) => [label, probs[i]]))
    },
  }
}

export async function getTrainedHead() {
  const dir = process.env.OUTDRAW_GATE_MODEL ? resolve(process.env.OUTDRAW_GATE_MODEL) : ''
  if (!dir || !existsSync(join(dir, 'model_int8.onnx'))) return null
  loading ??= load(dir).catch((err) => {
    console.warn(`[outdraw] trained gate unavailable: ${err?.message || err}`)
    return null
  })
  return loading
}
