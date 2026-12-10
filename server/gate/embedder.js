/**
 * Local multilingual sentence embeddings (EmbeddingGemma ONNX on CPU via transformers.js).
 * Loads only from the on-disk cache filled by `npm run models:download`; when the files or
 * the optional runtime are missing, callers get `null` and fall back to lexical matching.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { MODEL_CACHE_DIR, EMBEDDING_MODEL, EMBEDDING_DTYPE } from './config.js'

// EmbeddingGemma is trained with task prefixes; this one separated same-topic from
// off-topic ES/EN speech better than the clustering and search prefixes.
const PREFIX = 'task: sentence similarity | query: '

let loading = null

export function embeddingsEnabled() {
  return process.env.OUTDRAW_EMBEDDINGS !== 'off' && existsSync(join(MODEL_CACHE_DIR, EMBEDDING_MODEL, 'config.json'))
}

async function load() {
  const { AutoModel, AutoTokenizer, env } = await import('@huggingface/transformers')
  env.cacheDir = MODEL_CACHE_DIR
  const options = { local_files_only: true }
  const tokenizer = await AutoTokenizer.from_pretrained(EMBEDDING_MODEL, options)
  const model = await AutoModel.from_pretrained(EMBEDDING_MODEL, { ...options, dtype: EMBEDDING_DTYPE })
  const cache = new Map()

  async function embedOne(text) {
    const key = String(text).slice(0, 1200)
    if (cache.has(key)) return cache.get(key)
    const inputs = await tokenizer([PREFIX + key], { truncation: true, max_length: 256 })
    const { sentence_embedding } = await model(inputs)
    const vector = Float32Array.from(sentence_embedding.data)
    cache.set(key, vector)
    if (cache.size > 500) cache.delete(cache.keys().next().value)
    return vector
  }

  // One inference at a time keeps CPU and memory flat under bursts of speech events.
  let queue = Promise.resolve()
  return {
    model: EMBEDDING_MODEL,
    dtype: EMBEDDING_DTYPE,
    embed(text) {
      const job = queue.then(() => embedOne(text))
      queue = job.catch(() => {})
      return job
    },
  }
}

export async function getEmbedder() {
  if (!embeddingsEnabled()) return null
  loading ??= load().catch((err) => {
    console.warn(`[outdraw] embeddings unavailable, using lexical fallback: ${err?.message || err}`)
    return null
  })
  return loading
}

/** Vectors are L2-normalised by the model, so the dot product is the cosine similarity. */
export function cosine(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i]
  return sum
}
