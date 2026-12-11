import './env.js'
import express from 'express'
import { pathToFileURL } from 'node:url'
import { proxyWebImage, searchWebImages } from './imageSearch.js'
import { MEME_PACKS, listTemplates, matchMeme, rankMemes } from './memes.js'
import { buildSystemPrompt } from './promptBuilder.js'
import { generateFallbackOpenUI } from './fallbackOpenUI.js'
import { createGate } from './gate/index.js'
import { getEmbedder, embeddingsEnabled } from './gate/embedder.js'
import { getSmartTurn, smartTurnEnabled, pcm16ToFloat } from './gate/smartTurn.js'
import { createVoiceFeed, discordTokenHandler } from './voiceFeed.js'
import { discordBotConfig, startDiscordBot } from './discordBot.js'

const WHISPER_URL = (process.env.WHISPER_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '')

async function isWhisperReady() {
  try {
    const r = await fetch(`${WHISPER_URL}/health`, { signal: AbortSignal.timeout(1200) })
    return r.ok
  } catch {
    return false
  }
}

function sendSse(res, event, payload) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)
}

export function createApp({
  gate = createGate(),
  voiceFeed = createVoiceFeed(),
  isInCall = () => false,
  llmIdleTimeoutMs = 25000,
} = {}) {
  const app = express()
  app.use(express.json({ limit: '1mb' }))

  // Live transcripts from the Discord bot, and the Activity sign-in that unlocks them remotely.
  app.get('/api/voice/feed', (req, res) => voiceFeed.handler(req, res))
  app.post('/api/voice/board', (req, res) => voiceFeed.boardHandler(req, res))
  app.post(
    '/api/discord/token',
    discordTokenHandler({
      feed: voiceFeed,
      isInCall,
      clientId: process.env.VITE_DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
    }),
  )

  app.get('/api/health', async (_req, res) => {
    res.json({
      ok: true,
      llmConfigured: Boolean(process.env.LLM_API_KEY),
      whisperReady: await isWhisperReady(),
      imageProvider: process.env.THESYS_API_KEY ? 'thesys+open-fallback' : 'wikipedia+openverse+commons',
      models: {
        embeddings: embeddingsEnabled(),
        smartTurn: smartTurnEnabled(),
        trainedGate: Boolean(process.env.OUTDRAW_GATE_MODEL),
      },
      discordBot: Boolean(discordBotConfig()),
    })
  })

  // Layer 2: should the board wait, evolve the current scene or open a new one?
  app.post('/api/gate', async (req, res) => {
    try {
      res.json(await gate.evaluate(req.body || {}))
    } catch (err) {
      res.status(500).json({ error: err?.message || 'gate-error' })
    }
  })

  // End-of-turn probability from raw audio (16 kHz mono signed 16-bit PCM).
  app.post('/api/turn', express.raw({ type: 'application/octet-stream', limit: '1mb' }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length < 3200) return res.status(400).json({ error: 'need-audio' })
    const model = await getSmartTurn()
    if (!model) return res.status(503).json({ error: 'smart-turn-not-downloaded' })
    try {
      res.json({ probability: await model.predict(pcm16ToFloat(req.body)) })
    } catch (err) {
      res.status(500).json({ error: err?.message || 'turn-error' })
    }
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

  app.get('/api/image-proxy', async (req, res) => {
    try {
      const out = await proxyWebImage(req.query.url)
      if (!out.buffer) return res.status(out.status || 400).json({ error: out.error || 'proxy-failed' })
      res.setHeader('Content-Type', out.contentType)
      res.setHeader('Cache-Control', 'public, max-age=3600')
      res.send(out.buffer)
    } catch (err) {
      res.status(502).json({ error: err?.message || 'proxy-error' })
    }
  })

  app.get('/api/memes/templates', (req, res) => {
    const pack = req.query.pack ? String(req.query.pack) : undefined
    const memes = listTemplates(pack)
    res.json({ count: memes.length, packs: MEME_PACKS, memes })
  })

  app.get('/api/memes/match', async (req, res) => {
    const match = await matchMeme({
      templateId: req.query.templateId ? String(req.query.templateId) : undefined,
      query: req.query.q ? String(req.query.q).slice(0, 500) : undefined,
      pack: req.query.pack ? String(req.query.pack) : undefined,
    })
    if (!match) return res.status(404).json({ error: 'no-template' })
    res.json(match)
  })

  app.post('/api/board/stream', async (req, res) => {
    const {
      text = '',
      attributed = '',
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

    const memes = Array.isArray(packs) && packs.includes('genz') ? await rankMemes(text, { k: 6 }) : []
    // The offline generator only uses a strong match; otherwise it quotes the speaker, which never
    // misses. Observed with EmbeddingGemma: fitting situations score 0.60+, forced ones 0.58 or less.
    const memeId = memes[0] && memes[0].score >= (memes[0].method === 'semantic' ? 0.59 : 2) ? memes[0].template.id : ''
    const fallback = () => generateFallbackOpenUI({ text, mode, packs, depth, harness, memeId })

    // If no LLM API key is configured, stream realistic valid OpenUI Lang locally so every pack works live.
    if (!apiKey) {
      const code = fallback()
      const lines = code.split('\n')
      for (const line of lines) {
        sendSse(res, 'delta', { text: line + '\n' })
        await new Promise((r) => setTimeout(r, 35))
      }
      sendSse(res, 'done', { source: 'local-fallback', code, newScene: false })
      return res.end()
    }

    const memeCandidates = memes.map((m) => m.template)
    const systemPrompt = buildSystemPrompt({ mode, packs, layout, cadence, depth, harness, currentCode, memeCandidates })
    const contextLines = Array.isArray(history) ? history.slice(-6).join('\n') : ''
    const turnBody = String(attributed || '').trim() || text
    const userMessage = [
      contextLines ? `Recent context:\n${contextLines}\n` : '',
      `Latest spoken turn:\n${turnBody}`,
    ]
      .filter(Boolean)
      .join('\n')

    // A model that goes quiet would hold up every turn behind this one.
    const llm = new AbortController()
    res.on('close', () => llm.abort())
    let idle
    const arm = () => {
      clearTimeout(idle)
      idle = setTimeout(() => llm.abort(new Error('llm-timeout')), llmIdleTimeoutMs)
    }
    // While evolving, the browser already has a good board: report the failure instead of
    // painting the local generator over it.
    const fail = (error, source) => {
      if (String(currentCode).trim()) sendSse(res, 'error', { error })
      else sendSse(res, 'done', { source, error, code: fallback(), newScene: false })
      res.end()
    }

    try {
      arm()
      const upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        signal: llm.signal,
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

      if (!upstream.ok || !upstream.body) return fail(`llm-http-${upstream.status}`, 'upstream-fallback')

      const reader = upstream.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      let full = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        arm()
        res.write(': ping\n\n')
        buf += decoder.decode(value, { stream: true })
        const parts = buf.split(/\r?\n\r?\n/)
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
      if (!cleanCode) return fail('llm-empty', 'upstream-fallback')

      sendSse(res, 'done', { source: 'llm', code: cleanCode, newScene })
      res.end()
    } catch (err) {
      fail(err?.message || 'stream-error', 'error-fallback')
    } finally {
      clearTimeout(idle)
    }
  })

  return app
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const PORT = Number(process.env.PORT) || 3001
  const voiceFeed = createVoiceFeed()
  let bot = null
  createApp({ voiceFeed, isInCall: (userId) => bot?.isInCall(userId) ?? false }).listen(PORT, '127.0.0.1', () => {
    console.log(`outdraw server listening on http://127.0.0.1:${PORT}`)
    const config = discordBotConfig()
    if (config) {
      startDiscordBot(config, { feed: voiceFeed, whisperUrl: WHISPER_URL })
        .then((started) => (bot = started))
        .catch((err) => console.warn(`[discord] bot did not start: ${err?.message || err}`))
    }
    // Load the local models and embed the meme bank now, not on the first spoken sentence.
    getSmartTurn()
    getEmbedder()
    rankMemes('warm up', { k: 1 })
      .then(([best]) => console.log(`[outdraw] meme matching: ${best?.method || 'unavailable'}`))
      .catch((err) => console.warn(`[outdraw] warm-up failed: ${err?.message || err}`))
  })
}
