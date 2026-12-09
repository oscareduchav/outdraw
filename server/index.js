import express from 'express'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { searchWebImages } from './imageSearch.js'
import { getMemeTemplates, resolveMemeTemplate } from './memes.js'
import { buildSystemPrompt } from './promptBuilder.js'
import { generateFallbackOpenUI } from './fallbackOpenUI.js'

// Load .env cleanly if present without external dotenv dependency
function loadEnvFile() {
  const envPath = resolve(process.cwd(), '.env')
  if (!existsSync(envPath)) return
  const raw = readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const k = trimmed.slice(0, eq).trim()
    const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
    if (!(k in process.env)) process.env[k] = v
  }
}

loadEnvFile()

const app = express()
app.use(express.json({ limit: '1mb' }))

const WHISPER_URL = (process.env.WHISPER_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '')

async function isWhisperReady() {
  try {
    const r = await fetch(`${WHISPER_URL}/health`, { signal: AbortSignal.timeout(1200) })
    return r.ok
  } catch {
    return false
  }
}

app.get('/api/health', async (_req, res) => {
  res.json({
    ok: true,
    llmConfigured: Boolean(process.env.LLM_API_KEY),
    whisperReady: await isWhisperReady(),
    imageProvider: process.env.THESYS_API_KEY ? 'thesys+open-fallback' : 'wikipedia+openverse+commons',
  })
})

app.post(
  '/api/transcribe',
  express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '15mb' }),
  async (req, res) => {
    const body = req.body
    if (!body || !Buffer.isBuffer(body) || !body.length) {
      return res.status(400).json({ error: 'empty-audio' })
    }
    const lang = String(req.query.lang || 'es').slice(0, 5)
    try {
      const upstream = await fetch(`${WHISPER_URL}/transcribe?lang=${encodeURIComponent(lang)}`, {
        method: 'POST',
        headers: { 'Content-Type': req.headers['content-type'] || 'audio/webm' },
        body,
        signal: AbortSignal.timeout(20000),
      })
      const data = await upstream.json().catch(() => ({}))
      if (!upstream.ok) return res.status(upstream.status).json(data)
      res.json(data)
    } catch (err) {
      res.status(503).json({ error: err?.message || 'whisper-unreachable' })
    }
  },
)

app.get('/api/image-search', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const limit = Math.max(1, Math.min(8, Number(req.query.limit) || 4))
  if (!q) return res.json({ query: '', results: [] })
  const results = await searchWebImages(q, limit)
  res.json({ query: q, results })
})

app.get('/api/memes/templates', async (_req, res) => {
  const list = await getMemeTemplates()
  res.json({ count: list.length, memes: list.slice(0, 40) })
})

app.get('/api/memes/match', async (req, res) => {
  const meme = await resolveMemeTemplate({
    templateId: req.query.templateId ? String(req.query.templateId) : undefined,
    query: req.query.q ? String(req.query.q) : undefined,
  })
  res.json(meme)
})

function sendSse(res, event, payload) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
}

app.post('/api/board/stream', async (req, res) => {
  const {
    text = '',
    history = [],
    currentCode = '',
    mode = 'visualizer',
    packs = ['elastic'],
    layout = 'centered',
    cadence = 'medium',
    depth = 'simple',
    harness = 'mic',
  } = req.body || {}

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const apiKey = process.env.LLM_API_KEY || ''
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.thesys.dev/v1/embed').replace(/\/+$/, '')
  const model = process.env.LLM_MODEL || 'google/gemini-3.7-flash'

  // If no LLM API key is configured, stream realistic valid OpenUI Lang locally so every pack works live.
  if (!apiKey) {
    const code = generateFallbackOpenUI({ text, mode, packs, depth, harness })
    const lines = code.split('\n')
    for (const line of lines) {
      sendSse(res, 'delta', { text: line + '\n' })
      await new Promise((r) => setTimeout(r, 35))
    }
    sendSse(res, 'done', { source: 'local-fallback', code, newScene: false })
    return res.end()
  }

  const systemPrompt = buildSystemPrompt({ mode, packs, layout, cadence, depth, harness, currentCode })
  const contextLines = Array.isArray(history) ? history.slice(-6).join('\n') : ''
  const userMessage = [
    contextLines ? `Recent context:\n${contextLines}\n` : '',
    `Latest spoken turn:\n${text}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      }),
    })

    if (!upstream.ok || !upstream.body) {
      const code = generateFallbackOpenUI({ text, mode, packs, depth, harness })
      sendSse(res, 'delta', { text: code })
      sendSse(res, 'done', { source: 'upstream-fallback', status: upstream.status, code })
      return res.end()
    }

    const reader = upstream.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    let full = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const parts = buf.split('\n\n')
      buf = parts.pop() || ''

      for (const part of parts) {
        for (const line of part.split('\n')) {
          if (!line.startsWith('data:')) continue
          const raw = line.slice(5).trim()
          if (!raw || raw === '[DONE]') continue
          try {
            const parsed = JSON.parse(raw)
            const chunk = parsed?.choices?.[0]?.delta?.content
            if (chunk) {
              full += chunk
              sendSse(res, 'delta', { text: chunk })
            }
          } catch {
            // Ignore malformed SSE lines.
          }
        }
      }
    }

    const trimmed = full.trim()
    const newScene = /^\/\/\s*@new-scene\b/i.test(trimmed)
    const cleanCode = trimmed.replace(/^\/\/\s*@new-scene[^\n]*\n?/i, '').trim()

    sendSse(res, 'done', { source: 'llm', code: cleanCode, newScene })
    res.end()
  } catch (err) {
    const code = generateFallbackOpenUI({ text, mode, packs, depth, harness })
    sendSse(res, 'delta', { text: code })
    sendSse(res, 'done', { source: 'error-fallback', error: err?.message || 'stream-error', code, newScene: false })
    res.end()
  }
})

const PORT = Number(process.env.PORT) || 3001
app.listen(PORT, '127.0.0.1', () => {
  console.log(`outdraw server listening on http://127.0.0.1:${PORT}`)
})
