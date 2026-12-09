<script setup>
import { ref } from 'vue'
import { ZoomIn, ZoomOut, RotateCcw } from '@lucide/vue'

defineProps({
  scenes: { type: Array, required: true },
})

const scale = ref(1)

function zoom(delta) {
  scale.value = Math.max(0.65, Math.min(1.25, Number((scale.value + delta).toFixed(2))))
}
</script>

<template>
  <div class="relative min-h-[calc(100dvh-8.5rem)] p-4 sm:p-6">
    <div class="mb-4 flex items-center justify-between text-xs text-fg-muted">
      <span>Muro espacial ({{ scenes.length }} bloques)</span>
      <div class="inline-flex items-center gap-1 rounded-[var(--radius-md)] bg-bg-muted p-0.5">
        <button type="button" class="rounded p-1 hover:text-fg" title="Alejar" @click="zoom(-0.1)">
          <ZoomOut class="size-3.5" />
        </button>
        <span class="px-1.5 tabular-nums">{{ Math.round(scale * 100) }}%</span>
        <button type="button" class="rounded p-1 hover:text-fg" title="Acercar" @click="zoom(0.1)">
          <ZoomIn class="size-3.5" />
        </button>
        <button type="button" class="rounded p-1 hover:text-fg" title="100%" @click="scale = 1">
          <RotateCcw class="size-3.5" />
        </button>
      </div>
    </div>

    <div
      v-if="!scenes.length"
      class="flex min-h-[55vh] items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-border bg-bg-subtle/40 p-8 text-center text-sm text-fg-muted"
    >
      El muro espacial irá acumulando cada bloque visual que genere la voz en directo.
    </div>

    <div
      v-else
      class="grid origin-top-left gap-5 transition-transform duration-200 md:grid-cols-2 xl:grid-cols-3"
      :style="{ transform: `scale(${scale})` }"
    >
      <article
        v-for="(scene, i) in scenes"
        :key="scene.id"
        class="od-arrive flex flex-col gap-3 rounded-[var(--radius-xl)] border border-border bg-bg-subtle p-4"
      >
        <header class="flex items-center justify-between border-b border-border pb-2 text-[11px] text-fg-muted">
          <span>#{{ i + 1 }} · {{ scene.packs.join(' + ') }}</span>
          <span class="truncate max-w-[14rem]">{{ scene.prompt }}</span>
        </header>
        <div class="min-w-0">
          <slot :scene="scene" :index="i" />
        </div>
      </article>
    </div>
  </div>
</template>
