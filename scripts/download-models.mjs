#!/usr/bin/env node
/**
 * Pre-downloads the local ONNX models used by the Layer-2 gate and the meme matcher.
 * The server never downloads on its own: without these files it falls back to rules + lexical
 * matching, so a fresh clone keeps working offline.
 *
 *   npm run models:download
 */
import '../server/env.js'
import { mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { join, dirname } from 'node:path'
import {
  MODEL_CACHE_DIR,
  EMBEDDING_MODEL,
  EMBEDDING_DTYPE,
  SMART_TURN_REPO,
  SMART_TURN_FILE,
} from '../server/gate/config.js'

async function downloadSmartTurn() {
  const target = join(MODEL_CACHE_DIR, SMART_TURN_REPO, SMART_TURN_FILE)
  if (existsSync(target)) {
    console.log(`smart turn: cached`)
    return
  }
  const url = `https://huggingface.co/${SMART_TURN_REPO}/resolve/main/${SMART_TURN_FILE}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`smart turn download failed: HTTP ${res.status}`)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(`${target}.part`, Buffer.from(await res.arrayBuffer()))
  renameSync(`${target}.part`, target)
  console.log(`smart turn: downloaded`)
}

async function downloadEmbedder() {
  const { AutoModel, AutoTokenizer, env } = await import('@huggingface/transformers')
  env.cacheDir = MODEL_CACHE_DIR
  console.log(`embeddings: fetching ${EMBEDDING_MODEL} (${EMBEDDING_DTYPE})`)
  await AutoTokenizer.from_pretrained(EMBEDDING_MODEL)
  const model = await AutoModel.from_pretrained(EMBEDDING_MODEL, { dtype: EMBEDDING_DTYPE })
  await model.dispose?.()
  console.log('embeddings: ready')
}

await downloadSmartTurn()
await downloadEmbedder()
console.log(`models stored in ${MODEL_CACHE_DIR}`)
