import test from 'node:test'
import assert from 'node:assert/strict'
import { captureCallAudio } from '../src/lib/harnesses/callAudio.js'
import { createCallSession } from '../src/lib/harnesses/audioHarness.js'

function fixture({ audio = true, micFails = false } = {}) {
  const calls = []
  const track = () => ({
    readyState: 'live',
    stop() { this.readyState = 'ended'; calls.push('stop') },
    addEventListener(_name, fn) { this.ended = fn },
  })
  const video = track()
  const sound = track()
  const microphone = track()
  const display = {
    getAudioTracks: () => audio ? [sound] : [],
    getVideoTracks: () => [video],
    getTracks: () => audio ? [video, sound] : [video],
  }
  const mic = { getTracks: () => [microphone] }
  const mediaDevices = {
    getDisplayMedia() { calls.push('display'); return Promise.resolve(display) },
    async getUserMedia() { calls.push('microphone'); if (micFails) throw new Error('denied'); return mic },
  }
  class AudioContextImpl {
    createMediaStreamDestination() { return { stream: { mixed: true } } }
    createMediaStreamSource(stream) { return { connect: () => calls.push(stream === display ? 'connect-call' : 'connect-mic') } }
    async resume() { calls.push('resume') }
    async close() { calls.push('close') }
  }
  return { calls, video, sound, microphone, mediaDevices, AudioContextImpl }
}

test('one capture combines the call and host mic and releases both', async () => {
  const f = fixture()
  let ended = 0
  const pending = captureCallAudio({ ...f, onEnded: () => ended++ })
  assert.deepEqual(f.calls, ['display'], 'capture begins in the user gesture')
  const capture = await pending
  assert.equal(capture.stream.mixed, true)
  assert.deepEqual(f.calls.slice(0, 5), ['display', 'microphone', 'connect-call', 'connect-mic', 'resume'])
  f.video.ended()
  assert.equal(ended, 1)
  capture.close()
  capture.close()
  assert.equal(f.calls.filter((call) => call === 'stop').length, 3)
  assert.equal(f.calls.filter((call) => call === 'close').length, 1)
})

test('a selection without audio releases the screen and explains what to select', async () => {
  const f = fixture({ audio: false })
  await assert.rejects(captureCallAudio(f), /activa compartir audio/)
  assert.equal(f.video.readyState, 'ended')
  assert.ok(!f.calls.includes('microphone'))
})

test('a denied microphone releases the call capture', async () => {
  const f = fixture({ micFails: true })
  await assert.rejects(captureCallAudio(f), /denied/)
  assert.equal(f.video.readyState, 'ended')
  assert.equal(f.sound.readyState, 'ended')
})

test('cancelling while microphone permission is pending releases both streams', async () => {
  const f = fixture()
  let grant
  f.mediaDevices.getUserMedia = () => new Promise((resolve) => { grant = resolve })
  const controller = new AbortController()
  const pending = captureCallAudio({ ...f, signal: controller.signal })
  await Promise.resolve()
  controller.abort()
  assert.equal(f.video.readyState, 'ended')
  grant({ getTracks: () => [f.microphone] })
  await assert.rejects(pending, /stopped/)
  assert.equal(f.microphone.readyState, 'ended')
})

test('stopping a track while audio is starting does not leave capture open', async () => {
  const f = fixture()
  class SlowAudio extends f.AudioContextImpl { resume() { return new Promise(() => {}) } }
  const pending = captureCallAudio({ ...f, AudioContextImpl: SlowAudio })
  await Promise.resolve()
  await Promise.resolve()
  f.video.ended()
  await assert.rejects(pending, /detenido/)
  assert.equal(f.microphone.readyState, 'ended')
})

test('a call capture is released if Whisper is unavailable', async (t) => {
  const old = globalThis.fetch
  globalThis.fetch = async () => Response.json({ whisperReady: false })
  t.after(() => { globalThis.fetch = old })
  let closed = false
  await assert.rejects(createCallSession({ close: () => { closed = true } }), /Inicia Whisper/)
  assert.equal(closed, true)
})
