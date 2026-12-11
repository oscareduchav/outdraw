/**
 * Discord bridge, end to end with a fake voice connection: real speech is encoded to Opus
 * like Discord sends it, decoded per speaker, "transcribed", pushed over the real HTTP feed,
 * through the gate and into the board stream. Only Discord itself and Whisper are faked.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { readFileSync } from 'node:fs'
import OpusScript from 'opusscript'
import { attachVoiceReceiver, createVoiceBridge, toMono16k, wavFromPcm16 } from '../server/discordVoice.js'
import { createVoiceFeed, discordTokenHandler, isLocalRequest } from '../server/voiceFeed.js'
import { discordBotConfig } from '../server/discordBot.js'
import { getSmartTurn, pcm16ToFloat, smartTurnEnabled } from '../server/gate/smartTurn.js'
import { createGate } from '../server/gate/index.js'
import { createApp } from '../server/index.js'
import { createSpeechBuffer } from '../src/lib/gate/speechBuffer.js'
import { connectDiscordActivity, subscribeVoiceFeed } from '../src/lib/harnesses/discordHarness.js'
import { enqueueSnapshot } from '../src/lib/board/snapshotQueue.js'

const speech16k = () => readFileSync(new URL('./fixtures/jfk-16k.wav', import.meta.url)).subarray(44)

/** 16 kHz mono to the 48 kHz stereo Discord uses. */
function toDiscordPcm(mono16k) {
  const out = Buffer.alloc(mono16k.length * 6)
  for (let i = 0; i < mono16k.length / 2; i++) {
    const sample = mono16k.readInt16LE(i * 2)
    for (let k = 0; k < 6; k++) out.writeInt16LE(sample, i * 12 + k * 2)
  }
  return out
}

function opusPackets(pcm48k) {
  const encoder = new OpusScript(48000, 2, OpusScript.Application.AUDIO)
  const frameBytes = 960 * 4 // 20 ms
  const packets = []
  for (let i = 0; i + frameBytes <= pcm48k.length; i += frameBytes) {
    packets.push(Buffer.from(encoder.encode(pcm48k.subarray(i, i + frameBytes), 960)))
  }
  encoder.delete()
  return packets
}

function fakeConnection() {
  const streams = new Map()
  return {
    streams,
    receiver: {
      speaking: new EventEmitter(),
      subscribe(userId) {
        const stream = new PassThrough({ objectMode: true })
        streams.set(userId, stream)
        return stream
      },
    },
  }
}

/** Just enough of the browser EventSource to run the real client subscription in Node. */
function eventSourceFor(base) {
  return class {
    constructor(path) {
      this.listeners = {}
      this.abort = new AbortController()
      this.ready = new Promise((resolve) => this.addEventListener('ready', resolve))
      this.constructor.last = this
      this.read(base + path)
    }
    addEventListener(name, fn) {
      ;(this.listeners[name] ||= []).push(fn)
    }
    async read(url) {
      try {
        const res = await fetch(url, { signal: this.abort.signal })
        const decoder = new TextDecoder()
        let buffer = ''
        for await (const chunk of res.body) {
          buffer += decoder.decode(chunk, { stream: true })
          const frames = buffer.split('\n\n')
          buffer = frames.pop()
          for (const frame of frames) {
            const name = frame.match(/^event: (.*)$/m)?.[1]
            const data = frame.match(/^data: (.*)$/m)?.[1]
            for (const fn of this.listeners[name] || []) fn({ data })
          }
        }
      } catch {
        // Closed by the test.
      }
    }
    close() {
      this.abort.abort()
    }
  }
}

async function listen(app) {
  const server = app.listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => (server.closeAllConnections(), server.close()) }
}

const waitFor = async (check, ms = 8000) => {
  const end = Date.now() + ms
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out')
    await new Promise((r) => setTimeout(r, 20))
  }
}

test('one board producer shares state, late joins and hands over on disconnect', async () => {
  const feed = createVoiceFeed({ boardIdleTtlMs: 40 })
  const server = await listen(createApp({ voiceFeed: feed }))
  const Source = eventSourceFor(server.base)
  const a = { roles: [], snapshots: [], contexts: [] }
  const b = { roles: [], snapshots: [], contexts: [] }
  const c = { roles: [], snapshots: [], contexts: [] }
  const connect = (client) => subscribeVoiceFeed({
    EventSourceImpl: Source,
    onBoardRole: (role) => client.roles.push(role),
    onBoardSnapshot: ({ scenes, context }) => { client.snapshots.push(scenes); client.contexts.push(context) },
  })
  const closeA = connect(a)
  let closeB
  let closeC
  let closeD
  const context = { sceneSpeech: 'agent loop', sceneOpenedAt: 1, boardUpdatedAt: 2, transcript: ['agent loop'] }
  const put = (key, scenes, extraHeaders = {}, payloadContext = context) => fetch(`${server.base}/api/voice/board`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-outdraw-leader': key, ...extraHeaders },
    body: JSON.stringify({ scenes, context: payloadContext }),
  })
  const scenes = [{ id: 'scene_1', code: 'root = Board([])', prompt: 'hello', packs: ['elastic'], mode: 'visualizer', streaming: true }]
  try {
    await waitFor(() => a.roles.length)
    closeB = connect(b)
    await waitFor(() => b.roles.length)
    assert.equal(a.roles[0].leader, true)
    assert.equal(b.roles[0].leader, false)
    assert.equal((await put('wrong', scenes)).status, 403)
    assert.equal((await put(a.roles[0].key, scenes, { 'x-forwarded-host': 'public.example' })).status, 403)
    const completed = [{ ...scenes[0], code: 'root = Board([h])', streaming: false }]
    assert.equal((await put(a.roles[0].key, completed)).status, 204)
    assert.equal((await put(a.roles[0].key, scenes, {}, { ...context, sceneSpeech: 'unfinished' })).status, 204)
    await waitFor(() => b.snapshots.some((s) => s[0]?.id === 'scene_1'))
    closeC = connect(c)
    await waitFor(() => c.snapshots.some((s) => s[0]?.id === 'scene_1'))
    closeA()
    await waitFor(() => b.roles.some((role) => role.leader))
    assert.equal(b.snapshots.at(-1)[0].code, completed[0].code)
    assert.equal(b.contexts.at(-1).sceneSpeech, 'agent loop')
    assert.equal((await put(a.roles[0].key, scenes)).status, 403)
    const updated = [{ ...scenes[0], code: 'root = Board([h])', streaming: false }]
    assert.equal((await put(b.roles.at(-1).key, updated)).status, 204)
    await waitFor(() => c.snapshots.some((s) => s[0]?.code === updated[0].code))
    closeB()
    closeC()
    await waitFor(() => feed.size() === 0)
    await new Promise((resolve) => setTimeout(resolve, 80))
    const d = { roles: [], snapshots: [], contexts: [] }
    closeD = connect(d)
    await waitFor(() => d.snapshots.length > 0)
    assert.deepEqual(d.snapshots[0], [])
  } finally {
    closeA()
    closeB?.()
    closeC?.()
    closeD?.()
    server.close()
  }
})

test('slow snapshot writes keep a completed board between streaming turns', () => {
  const queue = []
  enqueueSnapshot(queue, { body: 'first partial', final: false })
  enqueueSnapshot(queue, { body: 'first complete', final: true })
  enqueueSnapshot(queue, { body: 'second partial', final: false })
  enqueueSnapshot(queue, { body: 'second later', final: false })
  assert.deepEqual(queue.map((item) => item.body), ['first partial', 'first complete', 'second later'])
})

test('a remote feed closes when its ticket expires', async () => {
  const feed = createVoiceFeed({ ticketTtlMs: 100 })
  const server = await listen(createApp({ voiceFeed: feed }))
  try {
    const ticket = feed.issueTicket()
    const response = await fetch(`${server.base}/api/voice/feed?ticket=${ticket}&shared=1`, {
      headers: { 'x-forwarded-host': 'public.example' },
      signal: AbortSignal.timeout(2000),
    })
    assert.equal(response.status, 200)
    const reader = response.body.getReader()
    let done = false
    while (!done) ({ done } = await reader.read())
    const denied = await fetch(`${server.base}/api/voice/feed?ticket=${ticket}`, { headers: { 'x-forwarded-host': 'public.example' } })
    assert.equal(denied.status, 403)
  } finally {
    server.close()
  }
})

test('audio conversion keeps duration and produces a valid WAV', () => {
  const mono = speech16k().subarray(0, 32000)
  const back = toMono16k(toDiscordPcm(mono))
  assert.equal(back.length, mono.length)
  assert.deepEqual(back.subarray(0, 64), mono.subarray(0, 64))
  const wav = wavFromPcm16(back)
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.readUInt32LE(24), 16000)
  assert.equal(wav.length, 44 + back.length)
})

test('two people talking at once reach the board as separate attributed turns', async () => {
  const voiceFeed = createVoiceFeed()
  const gate = createGate({ embedder: async () => null, trainedHead: async () => null })
  const server = await listen(createApp({ voiceFeed, gate }))
  const connection = fakeConnection()

  // Ana says a whole sentence; Ben is cut off mid-phrase.
  const ana = opusPackets(toDiscordPcm(speech16k().subarray(0, Math.round(10.5 * 32000))))
  const ben = opusPackets(toDiscordPcm(speech16k().subarray(0, 5 * 32000)))
  const said = {
    long: 'we need a turn queue so the bot stops talking over everyone in the call.',
    short: 'wait what about the',
  }
  const wavSeconds = []
  const turnModel = smartTurnEnabled() ? await getSmartTurn() : null

  const bridge = createVoiceBridge({
    transcribe: async (wav) => {
      assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
      const secs = (wav.length - 44) / 32000
      wavSeconds.push(secs)
      return secs > 8 ? said.long : said.short
    },
    scoreTurn: async (pcm) => (turnModel ? turnModel.predict(pcm16ToFloat(pcm)) : null),
    publish: (event, data) => voiceFeed.publish(event, data),
  })
  const receiver = attachVoiceReceiver(connection, bridge, {
    createDecoder: () => new OpusScript(48000, 2, OpusScript.Application.AUDIO),
    resolveName: async (id) => ({ 111: 'ana', 222: 'ben' })[id],
    publish: (event, data) => voiceFeed.publish(event, data),
  })

  // The browser side: the real subscription feeding the real speech buffer.
  const speakers = []
  const transcripts = []
  const actions = []
  const buffer = createSpeechBuffer({
    evaluate: async (signals) =>
      (await fetch(`${server.base}/api/gate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signals),
      })).json(),
    getContext: () => ({ cadence: 'live', hasScene: false, sceneText: '' }),
    onAction: (action, text, meta) => actions.push({ action, text, ...meta }),
  })
  const Source = eventSourceFor(server.base)
  const unsubscribe = subscribeVoiceFeed({
    EventSourceImpl: Source,
    onSpeaking: (e) => speakers.push(e.speaker),
    onTranscript: (e) => {
      transcripts.push(e)
      buffer.push(e.text, { speaker: e.speaker, turnProbability: e.turnProbability, pauseMs: e.pauseMs })
    },
  })

  try {
    await Source.last.ready
    connection.receiver.speaking.emit('start', '111')
    connection.receiver.speaking.emit('start', '222')
    connection.receiver.speaking.emit('start', '111') // Discord repeats this while someone talks
    assert.deepEqual(receiver.activeSpeakers(), ['111', '222'])
    // Interleaved packets, as they arrive in a real call.
    for (let i = 0; i < ana.length; i++) {
      connection.streams.get('111').write(ana[i])
      if (i < ben.length) connection.streams.get('222').write(ben[i])
    }
    connection.streams.get('222').end()
    await new Promise((r) => setTimeout(r, 30))
    connection.streams.get('111').end()

    await waitFor(() => transcripts.length === 2 && actions.length >= 1)

    assert.deepEqual(speakers.sort(), ['ana', 'ben'])
    const byName = Object.fromEntries(transcripts.map((t) => [t.speaker, t]))
    assert.equal(byName.ana.text, said.long)
    assert.equal(byName.ben.text, said.short)
    assert.ok(Math.abs(byName.ana.durationMs - 10500) < 100, `ana ${byName.ana.durationMs}`)
    assert.ok(Math.abs(byName.ben.durationMs - 5000) < 100, `ben ${byName.ben.durationMs}`)
    if (turnModel) {
      assert.ok(byName.ana.turnProbability > 0.5, `ana finished: ${byName.ana.turnProbability}`)
      assert.ok(byName.ben.turnProbability < 0.5, `ben cut off: ${byName.ben.turnProbability}`)
    }

    const released = actions.at(-1)
    assert.equal(released.action, 'NEW_SCENE')
    assert.match(released.attributed, /ana: we need a turn queue/)

    const board = await fetch(`${server.base}/api/board/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: released.text, packs: ['genz'], harness: 'discord' }),
    })
    const stream = await board.text()
    assert.match(stream, /event: done/)
    assert.match(stream, /root = Board\(\[/)
  } finally {
    unsubscribe()
    receiver.detach()
    buffer.reset()
    server.close()
  }
})

test('noise too short to be speech never reaches the transcriber', async () => {
  let calls = 0
  const published = []
  const bridge = createVoiceBridge({
    transcribe: async () => (calls++, 'x'),
    publish: (e) => published.push(e),
  })
  await bridge.utterance({ userId: '1', speaker: 'a', pcm: Buffer.alloc(48000 * 4 * 0.1) })
  assert.equal(calls, 0)
  assert.deepEqual(published, [])
})

test('a failing transcription does not block the next utterance', async () => {
  const published = []
  const errors = []
  let n = 0
  const bridge = createVoiceBridge({
    transcribe: async () => {
      if (n++ === 0) throw new Error('whisper down')
      return 'second one works'
    },
    publish: (_e, data) => published.push(data.text),
    onError: (err) => errors.push(err.message),
  })
  const pcm = Buffer.alloc(48000 * 4)
  bridge.utterance({ userId: '1', speaker: 'a', pcm })
  await bridge.utterance({ userId: '1', speaker: 'a', pcm })
  assert.deepEqual(published, ['second one works'])
  assert.deepEqual(errors, ['whisper down'])
})

test('the call feed is open on this machine and closed through a tunnel', () => {
  assert.equal(isLocalRequest({ host: 'localhost:5173', 'x-forwarded-host': 'localhost:5173', 'x-forwarded-for': '::1' }), true)
  assert.equal(isLocalRequest({ host: '127.0.0.1:3001' }), true)
  assert.equal(isLocalRequest({ host: '127.0.0.1:3001', 'x-forwarded-host': 'abc.trycloudflare.com' }), false)
  assert.equal(isLocalRequest({ host: 'localhost:3001', 'x-forwarded-for': '203.0.113.9, 127.0.0.1' }), false)
  assert.equal(isLocalRequest({ host: 'localhost:3001', 'cf-connecting-ip': '203.0.113.9' }), false)
  assert.equal(isLocalRequest({}), false)

  let now = 0
  const feed = createVoiceFeed({ now: () => now })
  const remote = { host: 'abc.trycloudflare.com' }
  assert.equal(feed.allows(remote, ''), false)
  const ticket = feed.issueTicket()
  assert.equal(feed.allows(remote, ticket), true)
  now = 7 * 60 * 60 * 1000
  assert.equal(feed.allows(remote, ticket), false, 'tickets expire')
})

test('sign-in only hands out a feed ticket to people who are in the call', async () => {
  const feed = createVoiceFeed()
  const fetchImpl = async (url) => ({
    ok: true,
    json: async () => (url.endsWith('/token') ? { access_token: 'abc' } : { id: '111' }),
  })
  const call = async (isInCall, body = { code: 'xyz' }, secret = 's') => {
    const handler = discordTokenHandler({ feed, isInCall, clientId: 'c', clientSecret: secret, fetchImpl })
    let status = 200
    let payload
    const res = { status: (s) => ((status = s), res), json: (p) => (payload = p) }
    await handler({ body }, res)
    return { status, payload }
  }
  const inside = await call((id) => id === '111')
  assert.ok(inside.payload.ticket)
  const outside = await call(() => false)
  assert.equal(outside.payload.ticket, null)
  assert.equal((await call(() => true, {})).status, 400)
  assert.equal((await call(() => true, { code: 'x' }, '')).status, 503)
})

test('the web app falls back safely outside Discord or without a client id', async () => {
  const web = { hostname: 'localhost', search: '' }
  const inDiscord = { hostname: '123.discordsays.com', search: '?frame_id=1' }
  const neverLoad = async () => assert.fail('the SDK must not load')
  assert.equal((await connectDiscordActivity({ location: web, clientId: '123', loadSdk: neverLoad })).reason, 'not-in-discord')
  assert.equal((await connectDiscordActivity({ location: inDiscord, clientId: '', loadSdk: neverLoad })).reason, 'no-client-id')
  const broken = await connectDiscordActivity({
    location: inDiscord,
    clientId: '123',
    loadSdk: async () => {
      throw new Error('blocked')
    },
  })
  assert.deepEqual([broken.mode, broken.reason], ['web', 'blocked'])
})

test('inside Discord it completes the handshake and gets a feed ticket', async () => {
  const calls = []
  class DiscordSDK {
    channelId = 'c1'
    instanceId = 'i1'
    commands = {
      authorize: async () => (calls.push('authorize'), { code: 'xyz' }),
      authenticate: async ({ access_token }) => calls.push(`authenticate ${access_token}`),
    }
    ready = async () => calls.push('ready')
  }
  const result = await connectDiscordActivity({
    location: { hostname: '123.discordsays.com', search: '' },
    clientId: '123',
    loadSdk: async () => ({ DiscordSDK }),
    fetchImpl: async () => ({ ok: true, json: async () => ({ access_token: 'tok', ticket: 'tkt' }) }),
  })
  assert.deepEqual(result, { mode: 'activity', channelId: 'c1', instanceId: 'i1', ticket: 'tkt' })
  assert.deepEqual(calls, ['ready', 'authorize', 'authenticate tok'])
})

test('the bot only starts when fully configured', () => {
  assert.equal(discordBotConfig({}), null)
  assert.equal(discordBotConfig({ DISCORD_BOT_TOKEN: 't', DISCORD_GUILD_ID: 'g' }), null)
  assert.equal(discordBotConfig({ DISCORD_BOT_TOKEN: 't', DISCORD_GUILD_ID: 'g', DISCORD_VOICE_CHANNEL_ID: 'v' }).lang, 'es')
})
