/**
 * Discord Activity bridge. Outdraw is the same web app inside and outside Discord: in a normal
 * tab (or without VITE_DISCORD_CLIENT_ID) everything here resolves to "web" and stays out of
 * the way. Voice never comes from the Activity iframe (Discord blocks getUserMedia there); it
 * arrives from the companion bot through /api/voice/feed.
 */

export function isInsideDiscordActivity(location = globalThis.window?.location) {
  if (!location) return false
  return (
    location.hostname.endsWith('.discordsays.com') || new URLSearchParams(location.search).has('frame_id')
  )
}

export function getDiscordClientId() {
  const env = import.meta.env || {}
  return env.VITE_DISCORD_CLIENT_ID || ''
}

const withTimeout = (promise, ms, label) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })

/**
 * Handshake with the Discord client. Never throws.
 * Resolves to `{ mode: 'web', reason }` or `{ mode: 'activity', channelId, instanceId, ticket }`,
 * where `ticket` (may be null) grants access to the call transcript feed.
 */
export async function connectDiscordActivity({
  clientId = getDiscordClientId(),
  location = globalThis.window?.location,
  loadSdk = () => import('@discord/embedded-app-sdk'),
  fetchImpl = (...args) => fetch(...args),
  timeoutMs = 8000,
} = {}) {
  if (!isInsideDiscordActivity(location)) return { mode: 'web', reason: 'not-in-discord', ticket: null }
  if (!clientId) return { mode: 'web', reason: 'no-client-id', ticket: null }

  let sdk
  try {
    const { DiscordSDK } = await loadSdk()
    sdk = new DiscordSDK(clientId)
    await withTimeout(sdk.ready(), timeoutMs, 'Discord handshake')
  } catch (err) {
    return { mode: 'web', reason: err?.message || 'sdk-failed', ticket: null }
  }

  let ticket = null
  try {
    const { code } = await sdk.commands.authorize({
      client_id: clientId,
      response_type: 'code',
      state: '',
      prompt: 'none',
      scope: ['identify'],
    })
    const res = await fetchImpl('/api/discord/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
    if (res.ok) {
      const data = await res.json()
      await sdk.commands.authenticate({ access_token: data.access_token })
      ticket = data.ticket
    }
  } catch {
    // The board still works without sign-in; it just cannot read the call feed.
  }
  return { mode: 'activity', channelId: sdk.channelId, instanceId: sdk.instanceId, ticket }
}

/** Subscribes to what the bot hears. Returns a function that closes the connection. */
export function subscribeVoiceFeed({
  ticket = null,
  onTranscript,
  onSpeaking,
  onBoardSnapshot,
  onBoardRole,
  onDisconnect,
  EventSourceImpl = globalThis.EventSource,
} = {}) {
  const query = new URLSearchParams({ shared: '1' })
  if (ticket) query.set('ticket', ticket)
  const source = new EventSourceImpl(`/api/voice/feed?${query}`)
  source.addEventListener('speaking', (e) => onSpeaking?.(JSON.parse(e.data)))
  source.addEventListener('transcript', (e) => onTranscript?.(JSON.parse(e.data)))
  source.addEventListener('board-snapshot', (e) => onBoardSnapshot?.(JSON.parse(e.data)))
  source.addEventListener('board-role', (e) => onBoardRole?.(JSON.parse(e.data)))
  source.addEventListener('error', () => onDisconnect?.())
  return () => source.close()
}
