<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronUp, ChevronDown } from '@lucide/vue'

const props = defineProps({
  scenes: { type: Array, required: true },
})

const current = ref(0)
const refs = []

function setRef(el, i) {
  refs[i] = el
}

function goTo(index) {
  const clamped = Math.max(0, Math.min(props.scenes.length - 1, index))
  current.value = clamped
  refs[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onScroll() {
  let best = 0
  let bestDist = Infinity
  refs.forEach((el, i) => {
    if (!el) return
    const dist = Math.abs(el.getBoundingClientRect().top)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  })
  current.value = best
}

function onKey(e) {
  if (e.target?.closest?.('input, textarea, select, .excalidraw')) return
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    e.preventDefault()
    goTo(current.value + 1)
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault()
    goTo(current.value - 1)
  }
}

watch(
  () => props.scenes.length,
  (len, prev) => {
    if (len > prev) setTimeout(() => goTo(len - 1), 80)
  },
)

onMounted(() => {
  document.documentElement.classList.add('od-snap')
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
  // Switching layouts remounts this view: land on the latest scene, not the first.
  if (props.scenes.length > 1) setTimeout(() => goTo(props.scenes.length - 1), 80)
})

onBeforeUnmount(() => {
  document.documentElement.classList.remove('od-snap')
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="relative">
    <section
      v-for="(scene, i) in scenes"
      :key="scene.id"
      :ref="(el) => setRef(el, i)"
      data-snap
      data-scene
      class="od-arrive flex min-h-dvh items-center justify-center px-4 py-10 sm:px-8"
    >
      <div class="w-full max-w-3xl">
        <slot :scene="scene" :index="i" />
      </div>
    </section>

    <div v-if="scenes.length > 1" class="od-side group">
      <div class="od-reveal flex flex-col items-center gap-1 text-xs text-fg-muted">
        <button
          type="button"
          class="rounded-full bg-bg-muted p-1.5 hover:text-fg disabled:opacity-30"
          :disabled="current === 0"
          aria-label="Anterior escena"
          @click="goTo(current - 1)"
        >
          <ChevronUp class="size-4" />
        </button>
        <span class="tabular-nums">{{ current + 1 }}/{{ scenes.length }}</span>
        <button
          type="button"
          class="rounded-full bg-bg-muted p-1.5 hover:text-fg disabled:opacity-30"
          :disabled="current >= scenes.length - 1"
          aria-label="Siguiente escena"
          @click="goTo(current + 1)"
        >
          <ChevronDown class="size-4" />
        </button>
      </div>
    </div>
  </div>
</template>
