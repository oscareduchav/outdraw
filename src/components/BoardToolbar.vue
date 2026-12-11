<script setup>
import { Sun, Moon, Monitor, PenTool, Mic, MicOff, Play } from '@lucide/vue'
import { MODES, PACKS, LAYOUTS, CADENCES, DEPTHS, HARNESSES } from '../lib/harnesses/presets.js'
import { themeMode, cycleTheme } from '../lib/theme.js'
import { inkOn, setInkOn } from '../lib/ink.js'

defineProps({
  mode: { type: String, required: true },
  packs: { type: Array, required: true },
  layout: { type: String, required: true },
  cadence: { type: String, required: true },
  depth: { type: String, required: true },
  harness: { type: String, required: true },
  micActive: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:mode',
  'toggle-pack',
  'update:layout',
  'update:cadence',
  'update:depth',
  'update:harness',
  'toggle-mic',
  'run-demo',
])

const themeIcon = { system: Monitor, light: Sun, dark: Moon }

function pick(event, name) {
  emit(name, event.target.value)
  event.target.blur()
}
</script>

<template>
  <nav
    aria-label="Board controls"
    class="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-bg-subtle/95 p-1.5 text-xs shadow-lg backdrop-blur"
  >
    <div class="od-seg" role="group" aria-label="Modo">
      <button
        v-for="m in MODES"
        :key="m.id"
        type="button"
        :title="m.hint"
        :aria-pressed="mode === m.id"
        @click="emit('update:mode', m.id)"
      >
        {{ m.label }}
      </button>
    </div>

    <div class="od-seg" role="group" aria-label="Packs">
      <button
        v-for="p in PACKS"
        :key="p.id"
        type="button"
        :title="p.hint"
        :aria-pressed="packs.includes(p.id)"
        :data-pack="p.id"
        @click="emit('toggle-pack', p.id)"
      >
        {{ p.label }}
      </button>
    </div>

    <div class="od-seg" role="group" aria-label="Vista">
      <button
        v-for="l in LAYOUTS"
        :key="l.id"
        type="button"
        :title="l.hint"
        :aria-pressed="layout === l.id"
        :data-layout="l.id"
        @click="emit('update:layout', l.id)"
      >
        {{ l.label }}
      </button>
    </div>

    <select :value="cadence" aria-label="Asiduidad" class="od-select" @change="pick($event, 'update:cadence')">
      <option v-for="c in CADENCES" :key="c.id" :value="c.id">Asiduidad: {{ c.label }}</option>
    </select>

    <select :value="depth" aria-label="Nivel" class="od-select" @change="pick($event, 'update:depth')">
      <option v-for="d in DEPTHS" :key="d.id" :value="d.id">Nivel: {{ d.label }}</option>
    </select>

    <select :value="harness" aria-label="Entorno" class="od-select" @change="pick($event, 'update:harness')">
      <option v-for="h in HARNESSES" :key="h.id" :value="h.id">{{ h.label }}</option>
    </select>

    <button
      type="button"
      class="od-tool"
      :class="{ 'od-tool--on': micActive }"
      :aria-pressed="micActive"
      :disabled="harness === 'discord'"
      :title="harness === 'call' ? 'Escuchar la llamada (M)' : 'Micrófono (M)'"
      @click="emit('toggle-mic')"
    >
      <component :is="micActive ? MicOff : Mic" class="size-3.5" />
      <span>{{ micActive ? 'Parar' : harness === 'call' ? 'Escuchar llamada' : 'Micro' }}</span>
    </button>
    <button type="button" class="od-tool" title="Frase de ejemplo (D)" @click="emit('run-demo')">
      <Play class="size-3.5" />
      <span>Demo</span>
    </button>
    <button
      type="button"
      class="od-tool"
      :class="{ 'od-tool--on': inkOn }"
      :aria-pressed="inkOn"
      title="Trazos a mano"
      aria-label="Trazos a mano"
      @click="setInkOn(!inkOn)"
    >
      <PenTool class="size-3.5" />
    </button>
    <button type="button" class="od-tool" :title="`Tema: ${themeMode}`" :aria-label="`Tema: ${themeMode}`" data-theme-toggle @click="cycleTheme">
      <component :is="themeIcon[themeMode]" class="size-3.5" />
    </button>
  </nav>
</template>
