<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PanelRight, Plus, Send, Trash2 } from '@lucide/vue'
import BoardToolbar from './components/BoardToolbar.vue'
import RevealDock from './components/RevealDock.vue'
import SceneCentered from './components/SceneCentered.vue'
import SceneCanvas from './components/SceneCanvas.vue'
import SceneRenderer from './components/SceneRenderer.vue'
import TeacherMargin from './components/TeacherMargin.vue'
import { DEMO_STREAMS, createCallSession, createMicSession } from './lib/harnesses/audioHarness.js'
import { captureCallAudio } from './lib/harnesses/callAudio.js'
import { connectDiscordActivity, isInsideDiscordActivity, subscribeVoiceFeed } from './lib/harnesses/discordHarness.js'
import { normalizePackIds } from './lib/harnesses/presets.js'
import { createSpeechBuffer, requestGate } from './lib/gate/speechBuffer.js'
import { createCueScheduler } from './lib/gate/teacherCues.js'
import { createDecisionLog } from './lib/gate/decisionLog.js'
import { createBoardSession } from './lib/board/session.js'
import { enqueueSnapshot } from './lib/board/snapshotQueue.js'
import { loadBoardCompiler } from './lib/openui/load.js'

const mode = ref('visualizer')
const packs = ref(['elastic'])
const layout = ref('centered')
const cadence = ref('medium')
const depth = ref('simple')
const harness = ref(isInsideDiscordActivity() ? 'discord' : 'mic')

const scenes = ref([])
const transcript = ref([])
const interim = ref('')
const cues = ref([])
const inputDraft = ref('')
const draftEl = ref(null)
const marginOpen = ref(false)
const chromePinned = ref(false)
const micActive = ref(false)
const micLevel = ref(0)
const notice = ref('')
const caption = ref('')
const streaming = ref(false)
const forceNewScene = ref(false)
const gateDecision = ref(null)
const loggedDecisions = ref(0)
const whisperCue = ref(null)

// Speech is transcribed in Spanish unless the page is opened with e.g. `?lang=en-US`.
const speechLang = new URLSearchParams(window.location.search).get('lang') || 'es-ES'
let micSession = null
let micBusy = false
let micWork = Promise.resolve()
let harnessWork = Promise.resolve()
let harnessSwitching = false
let micRevision = 0
let disposed = false
let captureStartAbort = null
let demoIndex = 0
let clearedCount = 0
let captionTimer = null
let noticeTimer = null
let whisperTimer = null
let discordRetryTimer = null
let discordProducerKey = null
let discordTicket = null
let sharedEpoch = 0
let pendingSnapshots = []
let publishingSnapshot = false
let snapshotRetryTimer = null
let snapshotRequest = null
// What the gate needs to know about the scene on screen.
let sceneSpeech = ''
let sceneOpenedAt = 0
let boardUpdatedAt = 0
const cueScheduler = createCueScheduler()
const decisionLog = createDecisionLog()

const NOTICES = {
  kept: 'No he podido actualizar la pizarra. Se queda como estaba y lo reintento con la siguiente frase.',
  dropped: 'No he podido dibujar eso. Lo reintento con la siguiente frase.',
  partial: 'La respuesta llegó incompleta.',
  fallback: 'El modelo no responde. Esto es una versión local.',
}

/** One turn at a time, and the board only changes for something that renders. */
const board = createBoardSession({
  getScenes: () => scenes.value,
  setScenes: (next) => {
    scenes.value = next
    publishBoard(next)
  },
  getSettings: () => ({
    mode: mode.value,
    packs: [...packs.value],
    layout: layout.value,
    cadence: cadence.value,
    depth: depth.value,
    harness: harness.value,
  }),
  loadCompiler: loadBoardCompiler,
  onBusyChange: (busy) => (streaming.value = busy),
  onNotice: (kind) => showNotice(NOTICES[kind]),
  onSceneOpened: (text) => trackScene(text, true),
})

/** Voice (mic or Discord) goes through the gate; typed text is an explicit request. */
const speech = createSpeechBuffer({
  evaluate: requestGate,
  getContext: () => ({
    cadence: cadence.value,
    sceneText: sceneSpeech,
    hasScene: scenes.value.length > 0 || streaming.value,
    msSinceUpdate: boardUpdatedAt ? Date.now() - boardUpdatedAt : Infinity,
    msSinceScene: sceneOpenedAt ? Date.now() - sceneOpenedAt : Infinity,
  }),
  onDecision: (decision, signals) => {
    gateDecision.value = decision
    loggedDecisions.value = decisionLog.add(decision, signals)
  },
  onAction: (action, text, { attributed }) =>
    submitTurn(text, { newScene: action === 'NEW_SCENE', attributed, voice: true }),
})

let activity = null
let closeVoiceFeed = null

/** Coalesce rapid streaming updates and keep requests in order. */
async function publishBoard(next) {
  if (harness.value !== 'discord' || !discordProducerKey) return
  if (next) {
    const context = { sceneSpeech: sceneSpeech.slice(-1200), sceneOpenedAt, boardUpdatedAt, transcript: transcript.value.slice(-6).map((line) => line.slice(-2000)) }
    const snapshot = { body: JSON.stringify({ scenes: next, context }), final: next.every((scene) => !scene.streaming) }
    enqueueSnapshot(pendingSnapshots, snapshot)
  }
  if (publishingSnapshot) return
  publishingSnapshot = true
  const epoch = sharedEpoch
  let sending = null
  try {
    while (pendingSnapshots.length && epoch === sharedEpoch && discordProducerKey) {
      sending = pendingSnapshots.shift()
      const headers = { 'Content-Type': 'application/json', 'x-outdraw-leader': discordProducerKey }
      if (discordTicket) headers['x-outdraw-ticket'] = discordTicket
      snapshotRequest = new AbortController()
      const response = await fetch('/api/voice/board', { method: 'POST', headers, body: sending.body, signal: AbortSignal.any([snapshotRequest.signal, AbortSignal.timeout(10000)]) })
      if (!response.ok) throw new Error('board-sync-failed')
      sending = null
    }
  } catch {
    if (epoch === sharedEpoch) {
      showNotice('No se ha podido sincronizar la pizarra.')
      if (sending) pendingSnapshots.unshift(sending)
      snapshotRetryTimer = setTimeout(() => publishBoard(null), 1500)
    }
  } finally {
    snapshotRequest = null
    publishingSnapshot = false
    if (pendingSnapshots.length && discordProducerKey && epoch !== sharedEpoch) publishBoard(null)
  }
}

function stopSharedProducer() {
  sharedEpoch++
  discordProducerKey = null
  pendingSnapshots = []
  clearTimeout(snapshotRetryTimer)
  snapshotRequest?.abort()
  board.clear()
  speech.reset()
}

/** With the Discord harness the voice comes from the call bot instead of this mic. */
async function syncVoiceFeed(retries = 0) {
  clearTimeout(discordRetryTimer)
  closeVoiceFeed?.()
  closeVoiceFeed = null
  stopSharedProducer()
  if (harness.value !== 'discord') return
  activity ??= connectDiscordActivity()
  const { mode: discordMode, ticket } = await activity
  if (harness.value !== 'discord' || closeVoiceFeed) return
  if (discordMode === 'activity' && !ticket && retries < 6) {
    showCaption('Entra al canal de voz para escuchar la llamada…')
    discordRetryTimer = setTimeout(() => {
      activity = null
      syncVoiceFeed(retries + 1)
    }, 6000)
    return
  }
  discordTicket = ticket
  closeVoiceFeed = subscribeVoiceFeed({
    ticket,
    onBoardSnapshot: ({ scenes: shared, context }) => {
      if (!discordProducerKey && Array.isArray(shared)) {
        scenes.value = shared
        sceneSpeech = context?.sceneSpeech || ''
        sceneOpenedAt = context?.sceneOpenedAt || 0
        boardUpdatedAt = context?.boardUpdatedAt || 0
        transcript.value = context?.transcript || []
      }
    },
    onBoardRole: ({ leader, key }) => {
      stopSharedProducer()
      if (leader && key) discordProducerKey = key
    },
    onDisconnect: () => {
      closeVoiceFeed?.()
      closeVoiceFeed = null
      stopSharedProducer()
      activity = null
      clearTimeout(discordRetryTimer)
      if (harness.value === 'discord') discordRetryTimer = setTimeout(() => syncVoiceFeed(0), 2000)
    },
    onSpeaking: ({ speaker }) => {
      if (discordProducerKey) speech.speaking()
      if (speaker && !streaming.value) showCaption(`${speaker}…`)
    },
    onTranscript: ({ text, speaker, turnProbability, pauseMs }) => {
      showCaption(`${speaker}: ${text}`)
      if (discordProducerKey) speech.push(text, { speaker, turnProbability, pauseMs })
    },
  })
}

watch(harness, () => {
  const revision = ++micRevision
  captureStartAbort?.abort()
  harnessSwitching = true
  harnessWork = harnessWork.then(async () => {
    await micWork
    if (micActive.value) {
      await stopMic()
      speech.reset()
    }
    if (!disposed && revision === micRevision) await syncVoiceFeed(0)
  }).catch((error) => {
    if (!disposed && revision === micRevision) showNotice(error?.message || 'No se ha podido cambiar de modo.')
  }).finally(() => {
    if (revision === micRevision) harnessSwitching = false
  })
})

function trackScene(text, opened) {
  sceneSpeech = opened ? text : `${sceneSpeech} ${text}`.slice(-1200)
  boardUpdatedAt = Date.now()
  if (opened) sceneOpenedAt = boardUpdatedAt
}

function whisper(text, action) {
  if (mode.value !== 'teacher') return
  const cue = cueScheduler.observe({ text, action, cadence: cadence.value })
  if (!cue) return
  cues.value = [cue, ...cues.value].slice(0, 20)
  whisperCue.value = cue
  clearTimeout(whisperTimer)
  whisperTimer = setTimeout(() => (whisperCue.value = null), 9000)
}

const activeLayoutComponent = computed(() => (layout.value === 'canvas' ? SceneCanvas : SceneCentered))

function togglePack(packId) {
  const next = packs.value.includes(packId)
    ? packs.value.filter((id) => id !== packId)
    : [...packs.value, packId]
  packs.value = normalizePackIds(next)
}

/** Captions are a glance, not a log: they fade a few seconds after the sentence lands. */
function showCaption(text) {
  caption.value = text
  clearTimeout(captionTimer)
  captionTimer = setTimeout(() => (caption.value = ''), 5000)
}

function showNotice(text) {
  notice.value = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 7000)
}

function submitTurn(text, { newScene = false, attributed = '', voice = false } = {}) {
  if (harness.value === 'discord' && (!voice || !discordProducerKey)) return
  const clean = String(text || '').trim()
  if (!clean) return

  transcript.value = [...transcript.value, attributed || clean]
  const hasScene = scenes.value.length > 0 || streaming.value
  const startsScene = newScene || forceNewScene.value || !hasScene
  forceNewScene.value = false
  trackScene(clean, startsScene)
  whisper(clean, startsScene && hasScene ? 'NEW_SCENE' : 'EVOLVE')
  board.submit({ text: clean, attributed, newScene: startsScene, voice, history: transcript.value.slice(-6) })
}

function submitDraft() {
  if (!inputDraft.value.trim()) return
  const text = inputDraft.value
  inputDraft.value = ''
  draftEl.value?.blur()
  chromePinned.value = false
  submitTurn(text)
}

function onVoice(text, meta) {
  interim.value = ''
  showCaption(text)
  speech.push(text, meta)
}

/** Closing the mic should not swallow the sentence that is still being transcribed or judged. */
async function stopMic() {
  const session = micSession
  const clearedBefore = clearedCount
  micActive.value = false
  micLevel.value = 0
  caption.value = ''
  await session?.stop()
  interim.value = ''
  if (clearedBefore === clearedCount) speech.flush()
  else speech.reset()
}

async function toggleMic() {
  if (harness.value === 'discord') return
  if (micBusy || harnessSwitching || disposed) return
  micBusy = true
  const revision = micRevision
  const selectedHarness = harness.value
  let finishWork
  micWork = new Promise((resolve) => { finishWork = resolve })
  const stale = () => disposed || revision !== micRevision || harness.value !== selectedHarness
  let capture = null
  let startAbort = null
  try {
    notice.value = ''
    if (micActive.value) {
      await stopMic()
      return
    }

    const isCall = harness.value === 'call'
    let ended = false
    if (isCall) captureStartAbort = startAbort = new AbortController()
    capture = isCall ? await captureCallAudio({ signal: startAbort.signal, onEnded: () => {
      ended = true
      if (micActive.value && !micBusy && !harnessSwitching) toggleMic()
    } }) : null
    if (ended || stale()) {
      capture?.close()
      return
    }
    const options = {
      lang: speechLang,
      onLevel: (lvl) => (micLevel.value = lvl),
      onInterim: (txt) => (interim.value = txt),
      onFinal: onVoice,
      onSpeech: () => speech.speaking(),
      onError: (err, { fatal = true } = {}) => {
        showNotice(`Micro: ${err || 'error de micrófono'}`)
        // One failed transcription does not close the mic.
        if (!fatal) return
        micActive.value = false
        micLevel.value = 0
      },
      onStateChange: (on) => {
        micActive.value = on
        if (!on) micLevel.value = 0
      },
    }
    micSession = isCall ? await createCallSession(capture, options) : await createMicSession(options)
    if (ended || stale()) {
      capture?.close()
      return
    }
    await micSession?.start()
    if (ended || stale()) {
      await micSession?.stop()
      speech.reset()
    }
  } catch (error) {
    capture?.close()
    if (!stale()) showNotice(error?.name === 'NotAllowedError' ? 'No se ha compartido el audio de la llamada.' : error?.message || 'No se ha podido abrir el audio.')
  } finally {
    if (captureStartAbort === startAbort) captureStartAbort = null
    micBusy = false
    finishWork()
  }
}

function runDemo() {
  const stream = DEMO_STREAMS[harness.value === 'discord' || harness.value === 'call' ? 'discord' : harness.value === 'pitch' ? 'pitch' : 'class']
  const line = stream.lines[demoIndex % stream.lines.length]
  demoIndex++
  submitTurn(line)
}

function clearBoard() {
  if (harness.value === 'discord') return
  clearedCount++
  board.clear()
  scenes.value = []
  transcript.value = []
  cues.value = []
  interim.value = ''
  caption.value = ''
  notice.value = ''
  speech.reset()
  cueScheduler.reset()
  whisperCue.value = null
  gateDecision.value = null
  sceneSpeech = ''
  sceneOpenedAt = 0
  boardUpdatedAt = 0
}

const SHORTCUTS = {
  h: () => (chromePinned.value = !chromePinned.value),
  '/': () => draftEl.value?.focus({ focusVisible: true }),
  m: () => toggleMic(),
  n: () => (forceNewScene.value = !forceNewScene.value),
  t: () => (marginOpen.value = !marginOpen.value),
  d: () => runDemo(),
}

function onKeydown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
  if (event.key === 'Escape') {
    chromePinned.value = false
    marginOpen.value = false
    document.activeElement?.blur?.()
    return
  }
  // Typing, picking from a select or drawing in Excalidraw must not trigger shortcuts.
  if (event.target?.closest?.('input, textarea, select, [contenteditable="true"], .excalidraw')) return
  if (harness.value === 'discord' && ['/', 'm', 'n', 'd'].includes(event.key.toLowerCase())) return
  const action = SHORTCUTS[event.key.toLowerCase()]
  if (!action) return
  event.preventDefault()
  action()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  syncVoiceFeed()
})

onBeforeUnmount(() => {
  disposed = true
  micRevision++
  captureStartAbort?.abort()
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(captionTimer)
  clearTimeout(noticeTimer)
  clearTimeout(whisperTimer)
  clearTimeout(discordRetryTimer)
  stopSharedProducer()
  speech.reset()
  board.clear()
  closeVoiceFeed?.()
  micSession?.stop()
})
</script>

<template>
  <div class="min-h-dvh bg-bg text-fg">
    <RevealDock side="top" :pinned="chromePinned" @tap-edge="chromePinned = !chromePinned">
      <BoardToolbar
        :mode="mode"
        :packs="packs"
        :layout="layout"
        :cadence="cadence"
        :depth="depth"
        :harness="harness"
        :mic-active="micActive"
        @update:mode="mode = $event"
        @toggle-pack="togglePack"
        @update:layout="layout = $event"
        @update:cadence="cadence = $event"
        @update:depth="depth = $event"
        @update:harness="harness = $event"
        @toggle-mic="toggleMic"
        @run-demo="runDemo"
      />
    </RevealDock>

    <main :class="marginOpen ? 'lg:pr-80' : ''">
      <div v-if="!scenes.length" class="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center" data-empty>
        <h1 class="text-3xl font-semibold tracking-tight text-fg-faint">outdraw</h1>
        <p v-if="harness === 'discord'" class="text-xs text-fg-faint">Esperando la conversación…</p>
        <p v-else-if="harness === 'call'" class="text-xs text-fg-faint"><kbd>M</kbd> escuchar la llamada · <kbd>H</kbd> controles</p>
        <p v-else class="text-xs text-fg-faint"><kbd>/</kbd> escribir · <kbd>M</kbd> micro · <kbd>H</kbd> controles</p>
      </div>
      <component :is="activeLayoutComponent" v-else :scenes="scenes">
        <template #default="{ scene }">
          <SceneRenderer :code="scene.code" :packs="scene.packs" :streaming="scene.streaming" />
        </template>
      </component>
    </main>

    <aside v-if="marginOpen" class="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] overflow-y-auto bg-bg-subtle shadow-lg">
      <TeacherMargin
        :cues="cues"
        :mode="mode"
        :cadence="cadence"
        :decision="gateDecision"
        :logged="loggedDecisions"
        @export="decisionLog.download()"
        :transcript="transcript"
        :interim="interim"
        @close="marginOpen = false"
      />
    </aside>

    <!-- Teacher whisper: shows up, says one thing, leaves. -->
    <button
      v-if="whisperCue && !marginOpen"
      type="button"
      class="od-arrive fixed right-4 bottom-14 z-20 max-w-xs rounded-[var(--radius-lg)] bg-bg-inset px-3 py-2 text-left text-xs leading-relaxed text-fg shadow-sm"
      data-whisper
      @click="marginOpen = true"
    >
      <span class="block text-[11px] text-fg-muted">{{ whisperCue.kind }}</span>
      {{ whisperCue.text }}
    </button>

    <span
      v-if="streaming"
      class="pointer-events-none fixed top-3 right-3 z-20 size-1.5 animate-pulse rounded-full bg-fg-muted"
      role="status"
      aria-label="Generando"
    />

    <!-- Live captions while voice is coming in, and short notices when something did not work. -->
    <div
      v-if="micActive || notice || (harness === 'discord' && caption)"
      class="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-6"
      data-captions
    >
      <p class="flex max-w-2xl items-center gap-2 rounded-full bg-bg/80 px-3 py-1 text-sm text-fg-muted backdrop-blur" aria-live="polite">
        <span v-if="micActive" class="inline-flex h-3 shrink-0 items-center gap-0.5" aria-label="Micro abierto">
          <span
            v-for="bar in 3"
            :key="bar"
            class="w-0.5 rounded-full bg-fg-muted transition-all duration-75"
            :style="{ height: `${Math.max(25, Math.min(100, micLevel * 100 * (0.5 + bar * 0.3)))}%` }"
          />
        </span>
        <span v-if="notice" data-notice>{{ notice }}</span>
        <span v-else-if="interim" class="italic">{{ interim }}</span>
        <span v-else-if="caption" class="line-clamp-2">{{ caption }}</span>
      </p>
    </div>

    <RevealDock v-if="harness !== 'discord'" side="bottom" :pinned="chromePinned" @tap-edge="chromePinned = !chromePinned">
      <div class="flex w-[min(40rem,calc(100vw-20px))] items-center gap-1.5 rounded-2xl bg-bg-subtle/95 p-1.5 text-xs shadow-lg backdrop-blur">
        <input
          ref="draftEl"
          v-model="inputDraft"
          type="text"
          aria-label="Frase para visualizar"
          placeholder="Escribe una frase para visualizar…"
          class="min-w-0 flex-1 rounded-[var(--radius-lg)] bg-bg-muted px-3 py-2 text-sm text-fg placeholder:text-fg-faint focus:outline-none"
          @keydown.enter="submitDraft"
        />
        <button type="button" class="od-tool" aria-label="Visualizar" title="Visualizar" @click="submitDraft">
          <Send class="size-3.5" />
        </button>
        <button
          type="button"
          class="od-tool"
          :class="{ 'od-tool--on': forceNewScene }"
          :aria-pressed="forceNewScene"
          title="La siguiente frase abre una escena nueva (N)"
          @click="forceNewScene = !forceNewScene"
        >
          <Plus class="size-3.5" />
          <span>Escena</span>
        </button>
        <button
          type="button"
          class="od-tool"
          :class="{ 'od-tool--on': marginOpen }"
          :aria-pressed="marginOpen"
          aria-label="Transcripción y notas"
          title="Transcripción y notas (T)"
          @click="marginOpen = !marginOpen"
        >
          <PanelRight class="size-3.5" />
        </button>
        <button v-if="scenes.length" type="button" class="od-tool" aria-label="Limpiar pizarra" title="Limpiar pizarra" @click="clearBoard">
          <Trash2 class="size-3.5" />
        </button>
      </div>
    </RevealDock>
  </div>
</template>
