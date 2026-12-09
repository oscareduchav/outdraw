<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronUp, ChevronDown } from '@lucide/vue'

const props = defineProps({
  scenes: { type: Array, required: true },
  renderScene: { type: Function, required: false, default: null },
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
  if (!refs.length) return
  const mid = window.innerHeight * 0.45
  let best = 0
  let bestDist = Infinity
  refs.forEach((el, i) => {
    if (!el) return
    const rect = el.getBoundingClientRect()
    const dist = Math.abs(rect.top - 56 - mid * 0.15)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  })
  current.value = best
}

function onKey(e) {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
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
    if (len > prev) {
      setTimeout(() => goTo(len - 1), 80)
    }
  },
)

onMounted(() => {
  document.documentElement.classList.add('od-snap')
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  document.documentElement.classList.remove('od-snap')
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="relative">
    <div v-if="!scenes.length" class="flex min-h-[calc(100dvh-10rem)] items-center justify-center px-6">
      <div class="max-w-lg text-center">
        <h1 class="text-2xl font-semibold tracking-tight text-fg">Una sola pizarra para visualizar mientras hablas</h1>
        <p class="mt-2 text-sm text-fg-muted">
          Activa el micro, lanza un ejemplo arriba o escribe un turno abajo. El estilo y los componentes cambian con los selectores sin salir de aquí.
        </p>
      </div>
    </div>

    <section
      v-for="(scene, i) in scenes"
      :key="scene.id"
      :ref="(el) => setRef(el, i)"
      data-snap
      class="od-arrive flex min-h-[calc(100dvh-7.5rem)] items-center justify-center px-4 py-8 sm:px-8"
    >
      <div class="w-full max-w-3xl">
        <div class="mb-3 flex items-center justify-between text-xs text-fg-faint">
          <span>Escena {{ i + 1 }} / {{ scenes.length }} · {{ scene.packs.join(' + ') }}</span>
          <span>{{ scene.mode === 'teacher' ? 'Profe' : 'Visualizador' }}</span>
        </div>
        <slot :scene="scene" :index="i" />
      </div>
    </section>

    <div
      v-if="scenes.length > 1"
      class="fixed right-5 bottom-20 z-20 flex items-center gap-1 rounded-full border border-border bg-bg-subtle/95 px-2 py-1 text-xs text-fg-muted backdrop-blur"
    >
      <button
        type="button"
        class="rounded-full p-1 hover:bg-bg-inset hover:text-fg disabled:opacity-30"
        :disabled="current === 0"
        aria-label="Anterior escena"
        @click="goTo(current - 1)"
      >
        <ChevronUp class="size-3.5" />
      </button>
      <span class="px-1 tabular-nums">{{ current + 1 }}/{{ scenes.length }}</span>
      <button
        type="button"
        class="rounded-full p-1 hover:bg-bg-inset hover:text-fg disabled:opacity-30"
        :disabled="current >= scenes.length - 1"
        aria-label="Siguiente escena"
        @click="goTo(current + 1)"
      >
        <ChevronDown class="size-3.5" />
      </button>
    </div>
  </div>
</template>
