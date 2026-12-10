<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  xAxis: { type: Array, default: () => [] },
  yAxis: { type: Array, default: () => [] },
  cells: { type: Array, default: () => [] },
})

const size = computed(() => (props.cells.length > 4 ? 3 : 2))
// Row-major, top-left first; pad so a half-streamed matrix keeps its shape.
const grid = computed(() =>
  Array.from({ length: size.value * size.value }, (_, i) => props.cells[i] || { label: '', items: [] }),
)
const yLabels = computed(() => [...props.yAxis.slice(0, size.value)].reverse())
const xLabels = computed(() => props.xAxis.slice(0, size.value))
</script>

<template>
  <section class="not-prose">
    <h3 v-if="title" class="mb-3 text-xl font-semibold tracking-tight text-fg">{{ title }}</h3>
    <div class="grid grid-cols-[1.5rem_1fr] gap-x-2">
      <!-- Rotated 180°, so the DOM order is bottom label first. -->
      <div class="flex items-center justify-around text-xs text-fg-muted [writing-mode:vertical-rl] rotate-180">
        <span v-for="(label, idx) in yLabels" :key="idx">{{ label }}</span>
      </div>
      <div class="grid gap-0.5 overflow-hidden rounded-[var(--radius-lg)]" :style="{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }">
        <div v-for="(cell, i) in grid" :key="i" class="flex min-h-28 flex-col gap-1.5 bg-bg-muted p-3">
          <p class="text-sm font-semibold text-fg">{{ cell.label }}</p>
          <ul class="space-y-0.5 text-sm text-fg-secondary">
            <li v-for="(item, j) in cell.items || []" :key="j">{{ item }}</li>
          </ul>
        </div>
      </div>
      <span />
      <div class="mt-1.5 flex justify-around text-xs text-fg-muted">
        <span v-for="(label, idx) in xLabels" :key="idx">{{ label }}</span>
      </div>
    </div>
  </section>
</template>
