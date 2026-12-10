<script setup>
import { ref } from 'vue'
import { ZoomIn, ZoomOut, RotateCcw } from '@lucide/vue'

defineProps({
  scenes: { type: Array, required: true },
})

const scale = ref(1)

function zoom(delta) {
  scale.value = Math.max(0.5, Math.min(1.25, Number((scale.value + delta).toFixed(2))))
}
</script>

<template>
  <div class="relative min-h-dvh p-6 sm:p-10">
    <div
      class="od-wall origin-top-left transition-transform duration-200"
      :style="{ transform: `scale(${scale})`, width: `${100 / scale}%` }"
    >
      <article
        v-for="(scene, i) in scenes"
        :key="scene.id"
        data-scene
        class="od-arrive min-w-0 break-inside-avoid pb-12 [--meme-max-h:48dvh]"
        :title="scene.prompt"
      >
        <slot :scene="scene" :index="i" />
      </article>
    </div>

    <div v-if="scenes.length" class="od-side group">
      <div class="od-reveal flex flex-col items-center gap-1 text-xs text-fg-muted">
        <button type="button" class="rounded-full bg-bg-muted p-1.5 hover:text-fg" title="Acercar" aria-label="Acercar" @click="zoom(0.1)">
          <ZoomIn class="size-4" />
        </button>
        <span class="tabular-nums">{{ Math.round(scale * 100) }}%</span>
        <button type="button" class="rounded-full bg-bg-muted p-1.5 hover:text-fg" title="Alejar" aria-label="Alejar" @click="zoom(-0.1)">
          <ZoomOut class="size-4" />
        </button>
        <button type="button" class="rounded-full bg-bg-muted p-1.5 hover:text-fg" title="100%" aria-label="Zoom 100%" @click="scale = 1">
          <RotateCcw class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<style>
.od-wall {
  column-width: 24rem;
  column-gap: 3rem;
}
</style>
