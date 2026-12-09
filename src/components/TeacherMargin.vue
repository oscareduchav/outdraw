<script setup>
defineProps({
  cues: { type: Array, default: () => [] },
  mode: { type: String, default: 'visualizer' },
  transcript: { type: Array, default: () => [] },
  interim: { type: String, default: '' },
})
</script>

<template>
  <aside
    class="flex flex-col gap-4 rounded-[var(--radius-xl)] bg-bg-subtle p-4 text-sm text-fg-secondary"
    aria-label="Live stream and cues"
  >
    <section>
      <div class="mb-2 flex items-center justify-between text-xs font-medium text-fg-muted">
        <span>Audio / transcripción</span>
        <span>{{ transcript.length }} turnos</span>
      </div>
      <div class="max-h-48 space-y-2 overflow-y-auto pr-1 text-xs leading-relaxed">
        <p v-if="!transcript.length && !interim" class="text-fg-faint">
          Habla por el micro, lanza un stream de ejemplo o escribe abajo para ver la pizarra reaccionar.
        </p>
        <p v-for="(line, i) in transcript.slice(-6)" :key="i" class="text-fg-secondary">
          {{ line }}
        </p>
        <p v-if="interim" class="italic text-fg-muted">
          {{ interim }}
        </p>
      </div>
    </section>

    <section v-if="mode === 'teacher'" class="border-t border-border pt-3">
      <div class="mb-2 text-xs font-medium text-fg-muted">Al margen (modo profe)</div>
      <div v-if="!cues.length" class="text-xs text-fg-faint">
        Sin avisos ahora: el ritmo y las explicaciones van limpios.
      </div>
      <div v-else class="space-y-2">
        <div
          v-for="(cue, i) in cues.slice(0, 4)"
          :key="i"
          class="rounded-[var(--radius-lg)] bg-bg-muted px-3 py-2 text-xs leading-relaxed text-fg"
        >
          <span class="block text-[11px] font-medium text-fg-muted">{{ cue.kind }}</span>
          <span>{{ cue.text }}</span>
        </div>
      </div>
    </section>
  </aside>
</template>
