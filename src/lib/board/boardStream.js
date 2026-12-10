/**
 * Client side of /api/board/stream. Either resolves with the `done` payload or throws: a stream
 * that goes quiet, reports an error or ends early must not look like a finished board.
 */
export async function readBoardStream({
  body,
  signal,
  onDelta = () => {},
  idleTimeoutMs = 30000,
  fetchImpl = (...args) => fetch(...args),
}) {
  const controller = new AbortController()
  const abort = () => controller.abort(signal.reason)
  signal?.addEventListener('abort', abort, { once: true })
  let timer
  const arm = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(new Error('board-timeout')), idleTimeoutMs)
  }

  try {
    signal?.throwIfAborted()
    arm()
    const res = await fetchImpl('/api/board/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      arm()
      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split('\n\n')
      buffer = frames.pop() || ''

      for (const frame of frames) {
        const lines = frame.split('\n')
        const event = lines.find((l) => l.startsWith('event:'))?.slice(6).trim()
        const data = lines.find((l) => l.startsWith('data:'))?.slice(5).trim()
        if (!data) continue
        let payload
        try {
          payload = JSON.parse(data)
        } catch {
          continue
        }
        if (event === 'delta' && payload.text) onDelta(payload.text)
        else if (event === 'error') throw new Error(payload.error || 'board-error')
        else if (event === 'done') {
          reader.cancel().catch(() => {})
          return payload
        }
      }
    }
    throw new Error('board-stream-cut')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

/**
 * Whether the answer opens with `// @new-scene`. Returns null until enough has streamed to tell.
 */
export function readSceneMarker(buffer) {
  const text = buffer.replace(/^\s*(```[^\n]*\n)?\s*/, '')
  if (!text || text.startsWith('`')) return null
  if (!text.startsWith('/')) return { newScene: false }
  if (!text.includes('\n')) return null
  return { newScene: /^\/\/\s*@new-scene\b/i.test(text) }
}
