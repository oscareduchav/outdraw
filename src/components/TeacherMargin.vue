<script setup>
import { X } from '@lucide/vue'

defineProps({
  cues: { type: Array, default: () => [] },
  mode: { type: String, default: 'visualizer' },
  transcript: { type: Array, default: () => [] },
  interim: { type: String, default: '' },
})

defineEmits(['close'])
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

    <section v-if="mode === 'teacher'">
      <div class="mb-2 text-xs font-medium text-fg-muted">Al oído</div>
      <p v-if="!cues.length" class="text-xs text-fg-faint">Sin avisos: el ritmo va bien.</p>
      <ul v-else class="space-y-2">
        <li v-for="(cue, i) in cues.slice(0, 5)" :key="i" class="rounded-[var(--radius-lg)] bg-bg-muted px-3 py-2 text-xs leading-relaxed text-fg">
          <span class="block text-[11px] font-medium text-fg-muted">{{ cue.kind }}</span>
          <span>{{ cue.text }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
