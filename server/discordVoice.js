/**
 * Discord voice-channel receiver bridge: each speaker's Opus stream is decoded on its own,
 * cut at silences, transcribed, scored for end-of-turn and published to the board feed.
 * Nothing here talks to Discord directly, so it runs the same against a fake connection.
 */

const DISCORD_RATE = 48000
const STT_RATE = 16000
const BYTES_PER_STEREO_FRAME = 4

/** 48 kHz stereo s16le (what Discord sends) to 16 kHz mono s16le (what the models take). */
export function toMono16k(pcm48kStereo) {
  const ratio = DISCORD_RATE / STT_RATE
  const frames = Math.floor(pcm48kStereo.length / BYTES_PER_STEREO_FRAME / ratio)
  const out = Buffer.alloc(frames * 2)
  for (let i = 0; i < frames; i++) {
    let sum = 0
    // Averaging the covered samples doubles as a cheap anti-alias filter.
    for (let k = 0; k < ratio; k++) {
      const offset = (i * ratio + k) * BYTES_PER_STEREO_FRAME
      sum += pcm48kStereo.readInt16LE(offset) + pcm48kStereo.readInt16LE(offset + 2)
    }
    out.writeInt16LE(Math.round(sum / (ratio * 2)), i * 2)
  }
  return out
}

export function wavFromPcm16(pcm, rate = STT_RATE) {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

export function createVoiceBridge({ transcribe, scoreTurn = async () => null, publish, minSpeechMs = 350, onError = () => {} }) {
  // Several people can finish at once; transcripts still go out in the order they finished.
  let outbox = Promise.resolve()

  return {
    utterance({ userId, speaker, pcm, pauseMs = 0 }) {
      const mono = toMono16k(pcm)
      const durationMs = (mono.length / 2 / STT_RATE) * 1000
      if (durationMs < minSpeechMs) return Promise.resolve(null)

      const work = Promise.all([
        transcribe(wavFromPcm16(mono)),
        scoreTurn(mono).catch(() => null),
      ])
      // It is only awaited once earlier utterances are out; until then a rejection must not
      // count as unhandled, which would take the server down.
      work.catch(() => {})
      const sent = outbox.then(async () => {
        const [text, turnProbability] = await work
        if (!text?.trim()) return null
        const event = { userId, speaker, text: text.trim(), turnProbability, pauseMs, durationMs: Math.round(durationMs) }
        publish('transcript', event)
        return event
      })
      outbox = sent.catch((err) => onError(err))
      return outbox
    },
  }
}

/**
 * Wires a @discordjs/voice connection to the bridge.
 * `createDecoder()` returns an object with `decode(opusPacket) -> 48 kHz stereo PCM`.
 */
export function attachVoiceReceiver(connection, bridge, {
  createDecoder,
  resolveName = async (userId) => userId,
  publish = () => {},
  silenceMs = 800,
  endBehavior, // EndBehaviorType.AfterSilence in production
  maxSegmentBytes = DISCORD_RATE * BYTES_PER_STEREO_FRAME * 20,
  onError = () => {},
}) {
  const listening = new Map()
  const pending = new Set()

  function onStart(userId) {
    if (listening.has(userId)) return
    const stream = connection.receiver.subscribe(userId, { end: { behavior: endBehavior, duration: silenceMs } })
    const decoder = createDecoder()
    const name = Promise.resolve(resolveName(userId)).catch(() => userId)
    let chunks = []
    let bytes = 0
    listening.set(userId, stream)
    name.then((speaker) => publish('speaking', { userId, speaker }))

    function cut(pauseMs) {
      if (!chunks.length) return
      const pcm = Buffer.concat(chunks)
      chunks = []
      bytes = 0
      const job = name.then((speaker) => bridge.utterance({ userId, speaker, pcm, pauseMs }))
      pending.add(job)
      job.finally(() => pending.delete(job))
    }

    stream.on('data', (packet) => {
      try {
        const pcm = decoder.decode(packet)
        chunks.push(pcm)
        bytes += pcm.length
        // Someone who never pauses still has to reach the board.
        if (bytes >= maxSegmentBytes) cut(0)
      } catch (err) {
        onError(err) // A corrupt or undecryptable packet only loses itself.
      }
    })
    const finish = () => {
      if (listening.get(userId) !== stream) return
      listening.delete(userId)
      cut(silenceMs)
      decoder.delete?.()
    }
    stream.once('end', finish)
    stream.once('close', finish)
    stream.once('error', (err) => {
      onError(err)
      finish()
    })
  }

  connection.receiver.speaking.on('start', onStart)

  return {
    activeSpeakers: () => [...listening.keys()],
    /** Resolves once every utterance heard so far has been published. */
    idle: () => Promise.all(pending),
    detach() {
      connection.receiver.speaking.off('start', onStart)
      for (const stream of listening.values()) stream.destroy?.()
      listening.clear()
    },
  }
}

/** Transcribes through the same local Whisper endpoint the browser mic uses. */
export function whisperTranscriber(whisperUrl, lang = 'es') {
  return async (wav) => {
    const res = await fetch(`${whisperUrl}/transcribe?lang=${encodeURIComponent(lang)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: wav,
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) throw new Error(`whisper HTTP ${res.status}`)
    return String((await res.json())?.text || '')
  }
}
