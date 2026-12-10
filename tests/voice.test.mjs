/** Closing the mic and several people talking must not cost any words. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createWhisperMicSession } from '../src/lib/harnesses/audioHarness.js'
import { createSpeechBuffer } from '../src/lib/gate/speechBuffer.js'
import { createVoiceBridge } from '../server/discordVoice.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Just enough of the browser's audio stack for a mic that is always hearing a voice. */
function fakeBrowserAudio(t, transcribe) {
  class FakeRecorder {
    static isTypeSupported = () => true
    state = 'inactive'
    start() {
      this.state = 'recording'
    }
    stop() {
      this.state = 'inactive'
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob([new Uint8Array(4000)]) })
        this.onstop?.()
      })
    }
  }
  class FakeAudioContext {
    createMediaStreamSource = () => ({ connect() {} })
    createAnalyser = () => ({ getFloatTimeDomainData: (pcm) => pcm.fill(0.2) })
    close = async () => {}
  }
  const globals = {
    navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } },
    MediaRecorder: FakeRecorder,
    AudioContext: FakeAudioContext,
    fetch: transcribe,
  }
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
    t.after(() => (original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]))
  }
}

test('closing the mic mid-sentence still delivers that sentence', async (t) => {
  fakeBrowserAudio(t, async () => {
    await sleep(30)
    return Response.json({ text: 'the last thing I said' })
  })
  const heard = []
  const mic = createWhisperMicSession({ onFinal: (text) => heard.push(text) })
  await mic.start()
  await sleep(120) // speaking, no pause yet
  await mic.stop()
  assert.deepEqual(heard, ['the last thing I said'])
})

test('a failed transcription is a warning, not the end of the mic', async (t) => {
  fakeBrowserAudio(t, async () => new Response('{}', { status: 503 }))
  const errors = []
  const mic = createWhisperMicSession({ onError: (message, info) => errors.push([message, info]) })
  await mic.start()
  await sleep(120)
  await mic.stop()
  assert.equal(errors.length, 1)
  assert.deepEqual(errors[0][1], { fatal: false })
})

test('flushing the speech buffer sends waiting words with their speakers', () => {
  const actions = []
  const buffer = createSpeechBuffer({
    evaluate: async () => ({ action: 'WAIT' }),
    getContext: () => ({}),
    onAction: (action, text, extra) => actions.push([action, text, extra.attributed]),
    setTimer: () => null,
    clearTimer: () => {},
  })
  buffer.push('we should ship', { speaker: 'Ana' })
  buffer.push('on friday', { speaker: 'Leo' })
  buffer.flush()
  assert.deepEqual(actions, [['EVOLVE', 'we should ship on friday', 'Ana: we should ship\nLeo: on friday']])
  assert.equal(buffer.pending(), '')
  buffer.push('um ok')
  buffer.flush()
  assert.equal(actions.length, 1, 'two stray words are not a turn')
})

test('a transcription that fails while an earlier one is still running is reported, not thrown', async () => {
  const published = []
  const errors = []
  let calls = 0
  const bridge = createVoiceBridge({
    transcribe: async () => {
      if (++calls === 2) throw new Error('whisper down')
      await sleep(30)
      return 'first speaker'
    },
    publish: (_event, data) => published.push(data.text),
    onError: (err) => errors.push(err.message),
  })
  const pcm = Buffer.alloc(48000 * 4)
  const first = bridge.utterance({ userId: '1', speaker: 'a', pcm })
  const second = bridge.utterance({ userId: '2', speaker: 'b', pcm })
  await Promise.all([first, second])
  assert.deepEqual(published, ['first speaker'])
  assert.deepEqual(errors, ['whisper down'])
})
