<script setup>
import { computed, ref } from 'vue'
import { hasBingo } from '../../lib/bingo.js'

const props = defineProps({
  title: { type: String, default: '' },
  cells: { type: Array, default: () => [] },
})

const size = computed(() => (props.cells.length >= 16 ? 4 : 3))
const board = computed(() => Array.from({ length: size.value * size.value }, (_, i) => props.cells[i] || ''))
const marked = ref(new Set())
const won = computed(() => hasBingo(marked.value, size.value))

function toggle(i) {
  const next = new Set(marked.value)
  next.has(i) ? next.delete(i) : next.add(i)
  marked.value = next
}
</script>

<template>
  <section class="not-prose mx-auto w-full max-w-lg">
    <div class="mb-3 flex items-baseline justify-between gap-3">
      <h3 class="text-xl font-semibold tracking-tight text-fg">{{ title }}</h3>
      <span v-if="won" class="text-xl font-semibold text-fg" role="status">bingo.</span>
    </div>
    <div class="grid gap-1" :style="{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }">
      <button
        v-for="(cell, i) in board"
        :key="i"
        type="button"
        :aria-pressed="marked.has(i)"
        class="flex aspect-square items-center justify-center rounded-[var(--radius-md)] p-2 text-center text-xs leading-snug transition sm:text-sm"
        :class="marked.has(i) ? 'bg-fg text-bg line-through' : 'bg-bg-muted text-fg-secondary hover:bg-bg-inset'"
        @click="toggle(i)"
      >
        {{ cell }}
      </button>
    </div>
  </section>
</template>
