/**
 * Local meme/reaction bank (server/memeBank.json + public/memes/) with a small RAG matcher:
 * semantic when the local embedding model is present, lexical otherwise. No network calls.
 */
import { readFileSync } from 'node:fs'
import { getEmbedder, cosine } from './gate/embedder.js'
import { fold, stems } from './text.js'

const bank = JSON.parse(readFileSync(new URL('./memeBank.json', import.meta.url), 'utf8'))

export const MEME_PACKS = bank.packs
export const MEME_TEMPLATES = bank.templates

export function getTemplate(id) {
  return MEME_TEMPLATES.find((t) => t.id === id) || null
}

export function listTemplates(pack) {
  return pack ? MEME_TEMPLATES.filter((t) => t.pack === pack) : MEME_TEMPLATES
}

const searchDoc = (t) => `${t.about}. ${t.aboutEs}. ${t.keywords.join(', ')}`

export function lexicalScores(query, templates = MEME_TEMPLATES) {
  const q = stems(query)
  const folded = ` ${fold(query)} `
  return templates.map((template) => {
    const doc = stems(searchDoc(template))
    let score = 0
    for (const s of q) if (doc.has(s)) score += 1
    // A whole keyword phrase ("who me", "otra vez") is stronger evidence than a shared stem.
    for (const k of template.keywords) if (folded.includes(` ${fold(k)} `)) score += 2
    return { template, score }
  })
}

let templateVectors = null

async function semanticScores(query, templates, embedder) {
  templateVectors ??= Promise.all(
    MEME_TEMPLATES.map(async (t) => [t.id, { en: await embedder.embed(t.about), es: await embedder.embed(t.aboutEs) }]),
  ).then((entries) => new Map(entries))
  const vectors = await templateVectors
  const q = await embedder.embed(query)
  const lexical = new Map(lexicalScores(query, templates).map((r) => [r.template.id, r.score]))
  return templates.map((template) => {
    const v = vectors.get(template.id)
    // Small lexical bonus breaks ties when the speaker literally names the format.
    const score = Math.max(cosine(q, v.en), cosine(q, v.es)) + Math.min(0.09, (lexical.get(template.id) || 0) * 0.03)
    return { template, score }
  })
}

/** Top-k templates for a spoken situation. */
export async function rankMemes(query, { pack, k = 5, embedder } = {}) {
  const templates = listTemplates(pack)
  const text = String(query || '').trim()
  const model = embedder === undefined ? await getEmbedder() : embedder
  const method = model && text ? 'semantic' : 'lexical'
  const scored = method === 'semantic' ? await semanticScores(text, templates, model) : lexicalScores(text, templates)
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((r) => ({ ...r, method }))
}

/** Resolve an explicit id first; otherwise the best match for the query. */
export async function matchMeme({ templateId, query, pack, embedder } = {}) {
  const exact = templateId && getTemplate(templateId)
  if (exact) return { template: exact, score: 1, method: 'id' }
  const [best] = await rankMemes(query || templateId || '', { pack, k: 1, embedder })
  return best
}
