/**
 * One-way live feed of call transcripts to the board (Server-Sent Events), plus the check that
 * decides who may listen: requests from this machine, or Discord users who are in the call.
 * One server serves one configured voice channel. A single connected board produces updates;
 * other boards receive its latest snapshot over the same authenticated feed.
 */
import { randomBytes } from 'node:crypto'

const TICKET_TTL_MS = 6 * 60 * 60 * 1000
const BOARD_IDLE_TTL_MS = 5 * 60 * 1000
const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
const LOOPBACK_IP = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

const list = (header) => String(header || '').split(',').map((s) => s.trim()).filter(Boolean)

/** True only when no proxy or tunnel hop came from outside this machine. */
export function isLocalRequest(headers = {}) {
  if (headers['cf-connecting-ip']) return false
  const hosts = list(headers['x-forwarded-host'] || headers.host)
  if (!hosts.length || !hosts.every((h) => LOOPBACK_HOST.test(h))) return false
  return list(headers['x-forwarded-for']).every((ip) => LOOPBACK_IP.has(ip))
}

export function createVoiceFeed({ now = () => Date.now(), boardIdleTtlMs = BOARD_IDLE_TTL_MS, ticketTtlMs = TICKET_TTL_MS } = {}) {
  const clients = new Set()
  const tickets = new Map()
  let leader = null
  let scenes = []
  let completedScenes = []
  let context = { sceneSpeech: '', sceneOpenedAt: 0, boardUpdatedAt: 0, transcript: [] }
  let completedContext = context
  let idleTimer = null

  const send = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
  const elect = () => {
    leader = [...clients].find((client) => client.shared) || null
    if (leader) {
      leader.key = randomBytes(24).toString('base64url')
      send(leader.res, 'board-role', { leader: true, key: leader.key })
    }
  }

  return {
    publish(event, data) {
      const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
      for (const client of clients) client.res.write(frame)
    },
    issueTicket() {
      const ticket = randomBytes(24).toString('base64url')
      tickets.set(ticket, now() + ticketTtlMs)
      return ticket
    },
    allows(headers, ticket) {
      return isLocalRequest(headers) || (tickets.get(String(ticket || '')) || 0) > now()
    },
    handler(req, res) {
      const local = LOOPBACK_IP.has(req.socket.remoteAddress) && isLocalRequest(req.headers)
      const expiresAt = tickets.get(String(req.query.ticket || '')) || 0
      if (!local && expiresAt <= now()) return res.status(403).json({ error: 'feed-forbidden' })
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      res.write('event: ready\ndata: {}\n\n')
      const client = { res, shared: req.query.shared === '1', key: null }
      clients.add(client)
      if (client.shared) {
        clearTimeout(idleTimer)
        send(res, 'board-snapshot', { scenes, context })
        if (!leader) elect()
        else if (leader !== client) send(res, 'board-role', { leader: false })
      }
      const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000)
      const expiry = local ? null : setTimeout(() => res.end(), Math.max(0, expiresAt - now()))
      expiry?.unref?.()
      req.on('close', () => {
        clearInterval(heartbeat)
        clearTimeout(expiry)
        clients.delete(client)
        if (leader === client) {
          leader = null
          scenes = completedScenes
          context = completedContext
          for (const other of clients) if (other.shared) send(other.res, 'board-snapshot', { scenes, context })
          elect()
        }
        if (client.shared && ![...clients].some((other) => other.shared)) {
          idleTimer = setTimeout(() => {
            scenes = []; completedScenes = []
            context = { sceneSpeech: '', sceneOpenedAt: 0, boardUpdatedAt: 0, transcript: [] }
            completedContext = context
          }, boardIdleTtlMs)
          idleTimer.unref?.()
        }
      })
    },
    boardHandler(req, res) {
      const local = LOOPBACK_IP.has(req.socket.remoteAddress) && isLocalRequest(req.headers)
      const ticket = String(req.get('x-outdraw-ticket') || '')
      if (!local && (tickets.get(ticket) || 0) <= now()) return res.status(403).json({ error: 'feed-forbidden' })
      if (!leader || req.get('x-outdraw-leader') !== leader.key) return res.status(403).json({ error: 'not-board-producer' })
      const next = req.body?.scenes
      const nextContext = req.body?.context || { sceneSpeech: '', sceneOpenedAt: 0, boardUpdatedAt: 0, transcript: [] }
      if (!Array.isArray(next) || next.length > 100 || next.some((s) => !s || typeof s.id !== 'string' || typeof s.code !== 'string' || !Array.isArray(s.packs) || typeof s.mode !== 'string' || typeof s.prompt !== 'string' || typeof s.streaming !== 'boolean')) {
        return res.status(400).json({ error: 'invalid-board' })
      }
      if (typeof nextContext.sceneSpeech !== 'string' || nextContext.sceneSpeech.length > 1200 || !Number.isFinite(nextContext.sceneOpenedAt) || !Number.isFinite(nextContext.boardUpdatedAt) || !Array.isArray(nextContext.transcript) || nextContext.transcript.length > 6 || nextContext.transcript.some((line) => typeof line !== 'string' || line.length > 2000)) {
        return res.status(400).json({ error: 'invalid-context' })
      }
      scenes = next.map(({ id, code, packs, mode, prompt, streaming }) => ({ id, code, packs, mode, prompt, streaming }))
      context = nextContext
      const old = new Map(completedScenes.map((scene) => [scene.id, scene]))
      completedScenes = scenes.map((scene) => scene.streaming ? old.get(scene.id) : scene).filter(Boolean)
      if (scenes.every((scene) => !scene.streaming)) completedContext = context
      for (const client of clients) if (client.shared && client !== leader) send(client.res, 'board-snapshot', { scenes, context })
      res.status(204).end()
    },
    size: () => clients.size,
  }
}

/**
 * OAuth code exchange for the embedded Activity. A feed ticket is only issued when Discord
 * confirms who the user is and the bot sees that user in its voice channel.
 */
export function discordTokenHandler({ feed, isInCall, clientId, clientSecret, fetchImpl = fetch }) {
  return async (req, res) => {
    const code = String(req.body?.code || '')
    if (!clientId || !clientSecret) return res.status(503).json({ error: 'discord-oauth-not-configured' })
    if (!code) return res.status(400).json({ error: 'missing-code' })
    try {
      const tokenRes = await fetchImpl('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code,
        }),
      })
      if (!tokenRes.ok) return res.status(401).json({ error: 'code-rejected' })
      const { access_token: accessToken } = await tokenRes.json()
      const meRes = await fetchImpl('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (!meRes.ok) return res.status(401).json({ error: 'user-unknown' })
      const { id } = await meRes.json()
      const ticket = (await isInCall(id)) ? feed.issueTicket() : null
      res.json({ access_token: accessToken, ticket })
    } catch (err) {
      res.status(502).json({ error: err?.message || 'discord-unreachable' })
    }
  }
}
