<script setup>
import { computed } from 'vue'
import { X } from '@lucide/vue'
import { cadenceProfile } from '../../server/gate/cadence.js'
import { CADENCES } from '../lib/harnesses/presets.js'

const props = defineProps({
  cues: { type: Array, default: () => [] },
  mode: { type: String, default: 'visualizer' },
  cadence: { type: String, default: 'medium' },
  decision: { type: Object, default: null },
  logged: { type: Number, default: 0 },
  transcript: { type: Array, default: () => [] },
  interim: { type: String, default: '' },
})

defineEmits(['close', 'export'])

const REASONS = {
  filler: 'solo muletillas',
  'too-little': 'muy poco todavía',
  'mid-sentence': 'frase a medias',
  'short-pause': 'esperando una pausa',
  'not-enough': 'juntando ideas',
  cooldown: 'recién actualizada',
  model: 'lo dice el modelo',
  'first-scene': 'primera escena',
  'topic-cue': 'cambio de tema anunciado',
  'topic-shift': 'cambio de tema',
  'same-topic': 'mismo tema',
  flush: 'mismo tema',
  'gate-unreachable': 'sin puerta, pasa todo',
}
const ACTIONS = { WAIT: 'Espera', EVOLVE: 'Amplía la escena', NEW_SCENE: 'Escena nueva' }

const profile = computed(() => cadenceProfile(props.cadence))
const cadenceLabel = computed(() => CADENCES.find((c) => c.id === props.cadence)?.label || props.cadence)
const seconds = (ms) => (ms / 1000).toLocaleString('es-ES')
</script>

<template>
  <div class="flex flex-col gap-5 p-4 text-sm text-fg-secondary" aria-label="Transcripción y notas">
    <section>
      <div class="mb-2 flex items-center justify-between text-xs font-medium text-fg-muted">
        <span>Transcripción · {{ transcript.length }} turnos</span>
        <button type="button" class="rounded p-1 hover:text-fg" aria-label="Cerrar" @click="$emit('close')">
          <X class="size-4" />
        </button>
      </div>
      <div class="max-h-64 space-y-2 overflow-y-auto pr-1 text-xs leading-relaxed">
        <p v-if="!transcript.length && !interim" class="text-fg-faint">Aún no se ha dicho nada.</p>
        <p v-for="(line, i) in transcript.slice(-12)" :key="i">{{ line }}</p>
        <p v-if="interim" class="italic text-fg-muted">{{ interim }}</p>
      </div>
    </section>

    <section class="text-xs leading-relaxed">
      <div class="mb-1 font-medium text-fg-muted">Asiduidad {{ cadenceLabel.toLowerCase() }}</div>
      <p>
        La pizarra cambia tras unas {{ profile.minWords }} palabras y {{ seconds(profile.minPauseMs) }} s de pausa.
        <template v-if="mode === 'teacher'">Un aviso cada {{ profile.cueIntervalMs / 1000 }} s como mucho.</template>
      </p>
      <p v-if="decision" class="mt-1 text-fg-muted" data-gate>
        {{ ACTIONS[decision.action] }} · {{ REASONS[decision.reason] || decision.reason }}
      </p>
      <button v-if="logged" type="button" class="od-tool mt-2" @click="$emit('export')">
        Exportar decisiones ({{ logged }})
      </button>
    </section>

    <section v-if="mode === 'teacher'">
      <div class="mb-2 text-xs font-medium text-fg-muted">Al oído</div>
      <p v-if="!cues.length" class="text-xs text-fg-faint">Sin avisos: el ritmo va bien.</p>
      <ul v-else class="space-y-2">
        <li v-for="cue in cues.slice(0, 5)" :key="cue.id" class="rounded-[var(--radius-lg)] bg-bg-muted px-3 py-2 text-xs leading-relaxed text-fg">
          <span class="block text-[11px] font-medium text-fg-muted">{{ cue.kind }}</span>
          <span>{{ cue.text }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
