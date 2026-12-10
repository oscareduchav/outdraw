<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  tiers: { type: Array, default: () => [] },
})

const ORDER = ['S', 'A', 'B', 'C', 'D', 'F']
// Rank reads as tone instead of the usual rainbow: the better the tier, the stronger the ink.
const INK = { S: 100, A: 78, B: 56, C: 34, D: 20, F: 10 }

const rows = computed(() =>
  [...props.tiers]
    .sort((a, b) => ORDER.indexOf(a.tier) - ORDER.indexOf(b.tier))
    .map((t) => {
      const ink = INK[t.tier] ?? 20
      return {
        ...t,
        badge: {
          background: `color-mix(in oklab, var(--color-fg) ${ink}%, var(--color-bg))`,
          color: ink > 50 ? 'var(--color-bg)' : 'var(--color-fg)',
        },
      }
    }),
)
</script>

<template>
  <section class="not-prose">
    <h3 v-if="title" class="mb-3 text-xl font-semibold tracking-tight text-fg">{{ title }}</h3>
    <div class="overflow-hidden rounded-[var(--radius-lg)]">
      <div v-for="row in rows" :key="row.tier" class="mb-0.5 flex min-h-12 bg-bg-muted last:mb-0">
        <span class="flex w-12 shrink-0 items-center justify-center text-lg font-bold" :style="row.badge">{{ row.tier }}</span>
        <ul class="flex flex-1 flex-wrap items-center gap-1.5 px-3 py-2">
          <li v-for="(item, i) in row.items || []" :key="i" class="rounded-[var(--radius-md)] bg-surface-raised px-2.5 py-1 text-sm text-fg">
            {{ item }}
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
