/**
 * One-way live feed of call transcripts to the board (Server-Sent Events), plus the check that
 * decides who may listen: requests from this machine, or Discord users who are in the call.
 * It is not a shared room: each board reads the feed and builds its own scenes.
 */
import { randomBytes } from 'node:crypto'

const TICKET_TTL_MS = 6 * 60 * 60 * 1000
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

export function createVoiceFeed({ now = () => Date.now() } = {}) {
  const clients = new Set()
  const tickets = new Map()

  return {
    publish(event, data) {
      const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
      for (const res of clients) res.write(frame)
    },
    issueTicket() {
      const ticket = randomBytes(24).toString('base64url')
      tickets.set(ticket, now() + TICKET_TTL_MS)
      return ticket
    },
    allows(headers, ticket) {
      return isLocalRequest(headers) || (tickets.get(String(ticket || '')) || 0) > now()
    },
    handler(req, res) {
      if (!this.allows(req.headers, req.query.ticket)) return res.status(403).json({ error: 'feed-forbidden' })
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      res.write('event: ready\ndata: {}\n\n')
      clients.add(res)
      const heartbeat = setInterval(() => res.write(': ping\n\n'), 25000)
      req.on('close', () => {
        clearInterval(heartbeat)
        clients.delete(res)
      })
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
