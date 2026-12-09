<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { PanelRight, Plus, Send, Trash2 } from '@lucide/vue'
import BoardToolbar from './components/BoardToolbar.vue'
import SceneCentered from './components/SceneCentered.vue'
import SceneCanvas from './components/SceneCanvas.vue'
import SceneRenderer from './components/SceneRenderer.vue'
import TeacherMargin from './components/TeacherMargin.vue'
import { DEMO_STREAMS, createMicSession } from './lib/harnesses/audioHarness.js'
import { isInsideDiscordActivity } from './lib/harnesses/discordHarness.js'
import { normalizePackIds } from './lib/harnesses/presets.js'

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
const marginOpen = ref(false)
const micActive = ref(false)
const micLevel = ref(0)
const micError = ref('')
const lastSubtitle = ref('')
const streaming = ref(false)
const forceNewScene = ref(false)

let micSession = null
let demoTimer = null
let demoIndex = 0
let sceneSeq = 0

const activeLayoutComponent = computed(() => (layout.value === 'canvas' ? SceneCanvas : SceneCentered))

function togglePack(packId) {
  const next = packs.value.includes(packId)
    ? packs.value.filter((id) => id !== packId)
    : [...packs.value, packId]
  packs.value = normalizePackIds(next)
}

async function processSpokenTurn(text, { newScene = false } = {}) {
  const clean = String(text || '').trim()
  if (!clean) return

  transcript.value = [...transcript.value, clean]
  const currentPacks = [...packs.value]
  const currentMode = mode.value
  const activeScene = scenes.value[scenes.value.length - 1] || null
  const shouldStartFresh = newScene || forceNewScene.value || !activeScene
  forceNewScene.value = false

  let targetId
  let previousCode = ''
  let bufferedCode = ''

  if (shouldStartFresh) {
    targetId = `scene_${++sceneSeq}`
    scenes.value = [
      ...scenes.value,
      {
        id: targetId,
        prompt: clean,
        packs: currentPacks,
        mode: currentMode,
        code: '',
        streaming: true,
      },
    ]
  } else {
    targetId = activeScene.id
    previousCode = activeScene.code || ''
    updateScene(targetId, { streaming: true, prompt: clean })
  }

  streaming.value = true

  if (currentMode === 'teacher') {
    cues.value = [
      {
        kind: 'Acompañamiento',
        text: `Turno analizado (${depth.value}): refuerza con un ejemplo concreto si alguien pregunta.`,
      },
      ...cues.value,
    ]
  }

  try {
    const res = await fetch('/api/board/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean,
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
              updateScene(targetId, { streaming: false })
              const nextId = `scene_${++sceneSeq}`
              scenes.value = [
                ...scenes.value,
                {
                  id: nextId,
                  prompt: clean,
                  packs: currentPacks,
                  mode: currentMode,
                  code: payload.code,
                  streaming: false,
                },
              ]
            } else {
              updateScene(targetId, {
                code: payload.code,
                packs: currentPacks,
                mode: currentMode,
                streaming: false,
              })
            }
          }
        } catch {
          // Ignore partial chunks.
        }
      }
    }
  } catch (err) {
    if (shouldStartFresh) {
      updateScene(targetId, {
        code: `root = Board([c1])\nc1 = Callout("warning", "No pude conectar con /api/board/stream (${err?.message || 'error'}).", "Sin conexión")`,
        streaming: false,
      })
    } else {
      updateScene(targetId, { streaming: false })
    }
  } finally {
    updateScene(targetId, { streaming: false })
    streaming.value = false
  }
}

function getScene(id) {
  return scenes.value.find((s) => s.id === id) || { code: '' }
}

function updateScene(id, patch) {
  scenes.value = scenes.value.map((s) => (s.id === id ? { ...s, ...patch } : s))
}

function submitDraft() {
  if (!inputDraft.value.trim()) return
  const text = inputDraft.value
  inputDraft.value = ''
  processSpokenTurn(text)
}

async function toggleMic() {
  micError.value = ''
  if (micActive.value) {
    micSession?.stop()
    micActive.value = false
    micLevel.value = 0
    interim.value = ''
    return
  }

  micSession = await createMicSession({
    lang: 'es-ES',
    onLevel: (lvl) => (micLevel.value = lvl),
    onInterim: (txt) => (interim.value = txt),
    onFinal: (txt) => {
      interim.value = ''
      lastSubtitle.value = txt
      processSpokenTurn(txt)
    },
    onError: (err) => {
      micError.value = String(err || 'Error de micrófono')
      cues.value = [{ kind: 'Audio', text: `Micro: ${err}` }, ...cues.value]
      micActive.value = false
      micLevel.value = 0
    },
    onStateChange: (on) => {
      micActive.value = on
      if (!on) micLevel.value = 0
    },
  })
  await micSession?.start()
}

function runDemo() {
  clearTimeout(demoTimer)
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
  lastSubtitle.value = ''
  micError.value = ''
}

onBeforeUnmount(() => {
  clearTimeout(demoTimer)
  micSession?.stop()
})
</script>

<template>
  <div class="min-h-dvh bg-bg text-fg">
    <BoardToolbar
      :mode="mode"
      :packs="packs"
      :layout="layout"
      :cadence="cadence"
      :depth="depth"
      :harness="harness"
      :mic-active="micActive"
      :streaming="streaming"
      @update:mode="mode = $event"
      @toggle-pack="togglePack"
      @update:layout="layout = $event"
      @update:cadence="cadence = $event"
      @update:depth="depth = $event"
      @update:harness="harness = $event"
      @toggle-mic="toggleMic"
      @run-demo="runDemo"
    />

    <main
      :class="[
        'mx-auto pb-24',
        marginOpen ? 'grid max-w-7xl gap-6 px-4 lg:grid-cols-[1fr_290px]' : 'max-w-6xl',
      ]"
    >
      <component :is="activeLayoutComponent" :scenes="scenes">
        <template #default="{ scene }">
          <SceneRenderer :code="scene.code" :packs="scene.packs" :streaming="scene.streaming" />
        </template>
      </component>

      <div v-if="marginOpen" class="pt-6">
        <div class="sticky top-16">
          <TeacherMargin :cues="cues" :mode="mode" :transcript="transcript" :interim="interim" />
        </div>
      </div>
    </main>

    <!-- Live subtitles & mic level pill right above the footer -->
    <div
      v-if="micActive || interim || lastSubtitle || micError"
      class="pointer-events-none fixed inset-x-0 bottom-14 z-20 flex justify-center px-4 pb-1"
    >
      <div class="pointer-events-auto flex max-w-2xl items-center gap-2.5 rounded-full border border-border-strong bg-surface-raised/95 px-3.5 py-1.5 text-xs shadow-sm backdrop-blur">
        <span
          v-if="micActive"
          class="inline-flex items-end gap-0.5 h-3.5"
          title="Nivel de micro"
        >
          <span
            v-for="bar in 4"
            :key="bar"
            class="w-0.5 rounded-full bg-fg transition-all duration-75"
            :style="{ height: `${Math.max(25, Math.min(100, micLevel * 100 * (0.5 + bar * 0.25)))}%` }"
          />
        </span>
        <span v-if="micError" class="font-medium text-red-600 dark:text-red-400">
          {{ micError }}
        </span>
        <span v-else-if="interim" class="italic text-fg-muted">
          {{ interim }}
        </span>
        <span v-else-if="lastSubtitle" class="text-fg">
          «{{ lastSubtitle }}»
        </span>
        <span v-else class="text-fg-faint">
          Micro abierto — habla normal y al hacer pausa se transcribe…
        </span>
      </div>
    </div>

    <!-- Quiet flat bottom audio / cue input bar -->
    <footer class="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-bg/95 backdrop-blur">
      <div class="mx-auto flex max-w-4xl items-center gap-2 px-4 py-2.5">
        <input
          v-model="inputDraft"
          type="text"
          placeholder="Habla por el micro o escribe aquí una frase suelta para visualizar..."
          class="min-w-0 flex-1 rounded-[var(--radius-lg)] bg-bg-muted px-3.5 py-2 text-sm text-fg placeholder:text-fg-faint focus:outline-none"
          @keydown.enter="submitDraft"
        />
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-[var(--radius-lg)] bg-bg-inset px-3 py-2 text-xs font-medium text-fg hover:bg-surface-sunk"
          @click="submitDraft"
        >
          <Send class="size-3.5" />
          Visualizar
        </button>
        <button
          v-if="scenes.length"
          type="button"
          title="La siguiente frase abrirá una escena nueva en vez de actualizar la actual"
          :class="[
            'inline-flex items-center gap-1 rounded-[var(--radius-lg)] px-2.5 py-2 text-xs font-medium transition',
            forceNewScene ? 'bg-fg text-bg' : 'bg-bg-muted text-fg-secondary hover:text-fg',
          ]"
          @click="forceNewScene = !forceNewScene"
        >
          <Plus class="size-3.5" />
          Escena
        </button>
        <button
          type="button"
          title="Transcripción y notas al margen"
          :class="[
            'rounded-[var(--radius-lg)] p-2 transition',
            marginOpen ? 'bg-fg text-bg' : 'bg-bg-muted text-fg-muted hover:text-fg',
          ]"
          @click="marginOpen = !marginOpen"
        >
          <PanelRight class="size-4" />
        </button>
        <button
          v-if="scenes.length"
          type="button"
          title="Limpiar pizarra"
          class="rounded-[var(--radius-lg)] bg-bg-muted p-2 text-fg-muted hover:text-fg"
          @click="clearBoard"
        >
          <Trash2 class="size-4" />
        </button>
      </div>
    </footer>
  </div>
</template>
