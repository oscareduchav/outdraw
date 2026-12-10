<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PanelRight, Plus, Send, Trash2 } from '@lucide/vue'
import BoardToolbar from './components/BoardToolbar.vue'
import RevealDock from './components/RevealDock.vue'
import SceneCentered from './components/SceneCentered.vue'
import SceneCanvas from './components/SceneCanvas.vue'
import SceneRenderer from './components/SceneRenderer.vue'
import TeacherMargin from './components/TeacherMargin.vue'
import { DEMO_STREAMS, createMicSession } from './lib/harnesses/audioHarness.js'
import { connectDiscordActivity, isInsideDiscordActivity, subscribeVoiceFeed } from './lib/harnesses/discordHarness.js'
import { normalizePackIds } from './lib/harnesses/presets.js'
import { createSpeechBuffer, requestGate } from './lib/gate/speechBuffer.js'
import { createCueScheduler } from './lib/gate/teacherCues.js'
import { createDecisionLog } from './lib/gate/decisionLog.js'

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
const micError = ref('')
const caption = ref('')
const streaming = ref(false)
const forceNewScene = ref(false)
const gateDecision = ref(null)
const loggedDecisions = ref(0)
const whisperCue = ref(null)

let micSession = null
let micBusy = false
let demoIndex = 0
let sceneSeq = 0
let captionTimer = null
let errorTimer = null
let whisperTimer = null
let discordRetryTimer = null
// What the gate needs to know about the scene on screen.
let sceneSpeech = ''
let sceneOpenedAt = 0
let boardUpdatedAt = 0
const cueScheduler = createCueScheduler()
const decisionLog = createDecisionLog()

/** Voice (mic or Discord) goes through the gate; typed text is an explicit request. */
const speech = createSpeechBuffer({
  evaluate: requestGate,
  getContext: () => ({
    cadence: cadence.value,
    sceneText: sceneSpeech,
    hasScene: scenes.value.length > 0,
    msSinceUpdate: boardUpdatedAt ? Date.now() - boardUpdatedAt : Infinity,
    msSinceScene: sceneOpenedAt ? Date.now() - sceneOpenedAt : Infinity,
  }),
  onDecision: (decision, signals) => {
    gateDecision.value = decision
    loggedDecisions.value = decisionLog.add(decision, signals)
  },
  onAction: (action, text, { attributed }) => processSpokenTurn(text, { newScene: action === 'NEW_SCENE', attributed }),
})

let activity = null
let closeVoiceFeed = null

/** With the Discord harness the voice comes from the call bot instead of this mic. */
async function syncVoiceFeed(retries = 0) {
  clearTimeout(discordRetryTimer)
  closeVoiceFeed?.()
  closeVoiceFeed = null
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
  closeVoiceFeed = subscribeVoiceFeed({
    ticket,
    onSpeaking: ({ speaker }) => {
      speech.speaking()
      if (speaker && !streaming.value) showCaption(`${speaker}…`)
    },
    onTranscript: ({ text, speaker, turnProbability, pauseMs }) => {
      showCaption(`${speaker}: ${text}`)
      speech.push(text, { speaker, turnProbability, pauseMs })
    },
  })
}

watch(harness, () => syncVoiceFeed(0))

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

function showError(text) {
  micError.value = text
  clearTimeout(errorTimer)
  errorTimer = setTimeout(() => (micError.value = ''), 8000)
}

async function processSpokenTurn(text, { newScene = false, attributed = '' } = {}) {
  const clean = String(text || '').trim()
  if (!clean) return

  transcript.value = [...transcript.value, attributed || clean]
  const currentPacks = [...packs.value]
  const currentMode = mode.value
  const activeScene = scenes.value[scenes.value.length - 1] || null
  const shouldStartFresh = newScene || forceNewScene.value || !activeScene
  forceNewScene.value = false
  trackScene(clean, shouldStartFresh)
  whisper(clean, shouldStartFresh && activeScene ? 'NEW_SCENE' : 'EVOLVE')

  let targetId
  let previousCode = ''
  let bufferedCode = ''

  if (shouldStartFresh) {
    targetId = `scene_${++sceneSeq}`
    scenes.value = [
      ...scenes.value,
      { id: targetId, prompt: clean, packs: currentPacks, mode: currentMode, code: '', streaming: true },
    ]
  } else {
    targetId = activeScene.id
    previousCode = activeScene.code || ''
    updateScene(targetId, { streaming: true, prompt: clean })
  }

  streaming.value = true

  try {
    const res = await fetch('/api/board/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean,
        attributed,
        history: transcript.value.slice(-6),
        currentCode: shouldStartFresh ? '' : previousCode,
        mode: currentMode,
        packs: currentPacks,
        layout: layout.value,
        cadence: cadence.value,
        depth: depth.value,
        harness: harness.value,
      }),
    })

    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const chunks = buf.split('\n\n')
      buf = chunks.pop() || ''

      for (const chunk of chunks) {
        const lines = chunk.split('\n')
        const evt = lines.find((l) => l.startsWith('event:'))?.slice(6).trim()
        const dataLine = lines.find((l) => l.startsWith('data:'))?.slice(5).trim()
        if (!dataLine) continue
        try {
          const payload = JSON.parse(dataLine)
          if (evt === 'delta' && payload.text) {
            bufferedCode += payload.text
            if (shouldStartFresh) {
              const cleaned = bufferedCode.replace(/^\/\/\s*@new-scene[^\n]*\n?/i, '')
              updateScene(targetId, { code: cleaned })
            }
          } else if (evt === 'done' && payload.code) {
            if (!shouldStartFresh && payload.newScene) {
              trackScene(clean, true)
              updateScene(targetId, { streaming: false })
              const nextId = `scene_${++sceneSeq}`
              scenes.value = [
                ...scenes.value,
                { id: nextId, prompt: clean, packs: currentPacks, mode: currentMode, code: payload.code, streaming: false },
              ]
            } else {
              updateScene(targetId, { code: payload.code, packs: currentPacks, mode: currentMode, streaming: false })
            }
          }
        } catch {
          // Ignore partial chunks.
        }
      }
    }
  } catch (err) {
    showError(`No pude conectar con la pizarra (${err?.message || 'error'}).`)
    if (shouldStartFresh) scenes.value = scenes.value.filter((s) => s.id !== targetId)
  } finally {
    updateScene(targetId, { streaming: false })
    streaming.value = false
  }
}

function updateScene(id, patch) {
  scenes.value = scenes.value.map((s) => (s.id === id ? { ...s, ...patch } : s))
}

function submitDraft() {
  if (!inputDraft.value.trim()) return
  const text = inputDraft.value
  inputDraft.value = ''
  draftEl.value?.blur()
  chromePinned.value = false
  processSpokenTurn(text)
}

function onVoice(text, meta) {
  interim.value = ''
  showCaption(text)
  speech.push(text, meta)
}

/** Closing the mic should not swallow the sentence the gate was still waiting on. */
function flushSpeech() {
  const pending = speech.pending()
  speech.reset()
  if (pending.split(/\s+/).length >= 3) processSpokenTurn(pending)
}

async function toggleMic() {
  if (micBusy) return
  micBusy = true
  try {
    micError.value = ''
    if (micActive.value) {
      micSession?.stop()
      flushSpeech()
      micActive.value = false
      micLevel.value = 0
      interim.value = ''
      caption.value = ''
      return
    }

    micSession = await createMicSession({
      lang: 'es-ES',
      onLevel: (lvl) => (micLevel.value = lvl),
      onInterim: (txt) => (interim.value = txt),
      onFinal: onVoice,
      onSpeech: () => speech.speaking(),
      onError: (err) => {
        showError(`Micro: ${err || 'error de micrófono'}`)
        micActive.value = false
        micLevel.value = 0
      },
      onStateChange: (on) => {
        micActive.value = on
        if (!on) micLevel.value = 0
      },
    })
    await micSession?.start()
  } finally {
    micBusy = false
  }
}

function runDemo() {
  const stream = DEMO_STREAMS[harness.value === 'discord' ? 'discord' : harness.value === 'pitch' ? 'pitch' : 'class']
  const line = stream.lines[demoIndex % stream.lines.length]
  demoIndex++
  processSpokenTurn(line)
}

function clearBoard() {
  scenes.value = []
  transcript.value = []
  cues.value = []
  interim.value = ''
  caption.value = ''
  micError.value = ''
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
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(captionTimer)
  clearTimeout(errorTimer)
  clearTimeout(whisperTimer)
  clearTimeout(discordRetryTimer)
  speech.reset()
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
        <p class="text-xs text-fg-faint"><kbd>/</kbd> escribir · <kbd>M</kbd> micro · <kbd>H</kbd> controles</p>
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

    <!-- Live captions: only while voice is coming in (or to say why it is not). -->
    <div
      v-if="micActive || micError || (harness === 'discord' && caption)"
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
        <span v-if="micError" class="text-fg">{{ micError }}</span>
        <span v-else-if="interim" class="italic">{{ interim }}</span>
        <span v-else-if="caption" class="line-clamp-2">{{ caption }}</span>
      </p>
    </div>

    <RevealDock side="bottom" :pinned="chromePinned" @tap-edge="chromePinned = !chromePinned">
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
