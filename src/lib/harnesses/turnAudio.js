/**
 * Prepares a recorded mic segment for the end-of-turn model (/api/turn): 16 kHz mono PCM,
 * with the long tail of silence that ended the segment cut down to what the model expects.
 */
const RATE = 16000

/** Keep at most `keepMs` of quiet after the last audible sample. */
export function trimTrailingSilence(samples, { rate = RATE, threshold = 0.012, keepMs = 200 } = {}) {
  let last = samples.length - 1
  while (last > 0 && Math.abs(samples[last]) < threshold) last--
  return samples.subarray(0, Math.min(samples.length, last + 1 + Math.round((keepMs / 1000) * rate)))
}

export function floatToPcm16(samples) {
  const out = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) out[i] = Math.max(-1, Math.min(1, samples[i])) * 32767
  return out
}

async function decodeTo16k(blob, audioCtx) {
  const decoded = await audioCtx.decodeAudioData(await blob.arrayBuffer())
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * RATE), RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  return (await offline.startRendering()).getChannelData(0)
}

/** Resolves to the probability that the speaker finished, or null if unknown. */
export async function turnProbabilityFromBlob(blob, audioCtx) {
  try {
    const samples = trimTrailingSilence(await decodeTo16k(blob, audioCtx))
    const pcm = floatToPcm16(samples.subarray(Math.max(0, samples.length - 8 * RATE)))
    const res = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: pcm.buffer,
      signal: AbortSignal.timeout(2500),
    })
    return res.ok ? (await res.json()).probability : null
  } catch {
    return null
  }
}
