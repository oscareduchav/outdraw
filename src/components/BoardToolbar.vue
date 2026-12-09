<script setup>
import { Sun, Moon, Monitor, PenTool, Mic, MicOff } from '@lucide/vue'
import { MODES, PACKS, LAYOUTS, CADENCES, DEPTHS, HARNESSES } from '../lib/harnesses/presets.js'
import { themeMode, cycleTheme } from '../lib/theme.js'
import { inkOn, setInkOn } from '../lib/ink.js'

const props = defineProps({
  mode: { type: String, required: true },
  packs: { type: Array, required: true },
  layout: { type: String, required: true },
  cadence: { type: String, required: true },
  depth: { type: String, required: true },
  harness: { type: String, required: true },
  micActive: { type: Boolean, default: false },
  streaming: { type: Boolean, default: false },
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
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5">
      <div class="mr-2 flex items-center gap-2">
        <span class="text-sm font-semibold tracking-tight text-fg">outdraw</span>
        <span
          v-if="streaming"
          class="rounded-full bg-bg-inset px-2 py-0.5 text-[11px] font-medium text-fg-secondary"
        >
          generando
        </span>
      </div>

      <!-- Mode -->
      <div class="inline-flex rounded-[var(--radius-lg)] bg-bg-muted p-0.5 text-xs">
        <button
          v-for="m in MODES"
          :key="m.id"
          type="button"
          :title="m.hint"
          :class="[
            'rounded-[var(--radius-md)] px-2.5 py-1 font-medium transition',
            mode === m.id ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:text-fg',
          ]"
          @click="emit('update:mode', m.id)"
        >
          {{ m.label }}
        </button>
      </div>

      <!-- UI Packs (multi-toggle) -->
      <div class="inline-flex rounded-[var(--radius-lg)] bg-bg-muted p-0.5 text-xs">
        <button
          v-for="p in PACKS"
          :key="p.id"
          type="button"
          :title="p.hint"
          :class="[
            'rounded-[var(--radius-md)] px-2.5 py-1 font-medium transition',
            packs.includes(p.id) ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:text-fg',
          ]"
          @click="emit('toggle-pack', p.id)"
        >
          {{ p.label }}
        </button>
      </div>

      <!-- Layout -->
      <div class="inline-flex rounded-[var(--radius-lg)] bg-bg-muted p-0.5 text-xs">
        <button
          v-for="l in LAYOUTS"
          :key="l.id"
          type="button"
          :title="l.hint"
          :class="[
            'rounded-[var(--radius-md)] px-2.5 py-1 font-medium transition',
            layout === l.id ? 'bg-surface-raised text-fg' : 'text-fg-muted hover:text-fg',
          ]"
          @click="emit('update:layout', l.id)"
        >
          {{ l.label }}
        </button>
      </div>

      <!-- Cadence + Depth + Harness compact selects -->
      <select
        :value="cadence"
        aria-label="Asiduidad"
        class="rounded-[var(--radius-md)] bg-bg-muted px-2 py-1 text-xs text-fg-secondary focus:outline-none"
        @change="emit('update:cadence', $event.target.value)"
      >
        <option v-for="c in CADENCES" :key="c.id" :value="c.id">Asiduidad: {{ c.label }}</option>
      </select>

      <select
        :value="depth"
        aria-label="Nivel"
        class="rounded-[var(--radius-md)] bg-bg-muted px-2 py-1 text-xs text-fg-secondary focus:outline-none"
        @change="emit('update:depth', $event.target.value)"
      >
        <option v-for="d in DEPTHS" :key="d.id" :value="d.id">Nivel: {{ d.label }}</option>
      </select>

      <select
        :value="harness"
        aria-label="Entorno"
        class="rounded-[var(--radius-md)] bg-bg-muted px-2 py-1 text-xs text-fg-secondary focus:outline-none"
        @change="emit('update:harness', $event.target.value)"
      >
        <option v-for="h in HARNESSES" :key="h.id" :value="h.id">{{ h.label }}</option>
      </select>

      <div class="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-medium transition',
            micActive ? 'bg-fg text-bg' : 'bg-bg-inset text-fg-secondary hover:text-fg',
          ]"
          @click="emit('toggle-mic')"
        >
          <component :is="micActive ? MicOff : Mic" class="size-3.5" />
          {{ micActive ? 'Parar micro' : 'Micro' }}
        </button>

        <button
          type="button"
          class="rounded-[var(--radius-md)] bg-bg-inset px-2.5 py-1 text-xs font-medium text-fg-secondary transition hover:bg-surface-sunk hover:text-fg"
          @click="emit('run-demo')"
        >
          Demo
        </button>

        <button
          type="button"
          title="Trazos a mano (Rough.js / ink)"
          :class="[
            'rounded-[var(--radius-md)] p-1.5 text-xs transition',
            inkOn ? 'bg-fg text-bg' : 'bg-bg-muted text-fg-muted hover:text-fg',
          ]"
          @click="setInkOn(!inkOn)"
        >
          <PenTool class="size-3.5" />
        </button>

        <button
          type="button"
          :title="`Tema: ${themeMode}`"
          class="rounded-[var(--radius-md)] bg-bg-muted p-1.5 text-xs text-fg-muted transition hover:text-fg"
          @click="cycleTheme"
        >
          <component :is="themeIcon[themeMode]" class="size-3.5" />
        </button>
      </div>
    </div>
  </header>
</template>
