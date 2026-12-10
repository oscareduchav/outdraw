<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  prompt: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  note: { type: String, default: '' },
})

const picked = ref(null)

const rows = computed(() =>
  props.options.map((o, idx) => {
    const id = String(o.id ?? idx)
    return { id, label: o.label, count: (Number(o.votes) || 0) + (picked.value === id ? 1 : 0) }
  }),
)

const total = computed(() => rows.value.reduce((sum, r) => sum + r.count, 0))
const pct = (count) => (total.value ? Math.round((count / total.value) * 100) : 0)
</script>

<template>
  <section class="not-prose">
    <h3 class="mb-3 text-xl font-semibold tracking-tight text-balance text-fg">{{ prompt }}</h3>

    <div class="space-y-1.5">
      <button
        v-for="opt in rows"
        :key="opt.id"
        type="button"
        :aria-pressed="picked === opt.id"
        class="relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[var(--radius-lg)] bg-bg-muted px-3.5 py-2.5 text-left text-sm text-fg-secondary transition hover:text-fg"
        :class="{ 'font-semibold !text-fg': picked === opt.id }"
        @click="picked = opt.id"
      >
        <span
          class="pointer-events-none absolute inset-y-0 left-0 bg-bg-inset transition-all duration-300"
          :style="{ width: `${pct(opt.count)}%` }"
        />
        <span class="relative">{{ opt.label }}</span>
        <span class="relative tabular-nums text-fg-muted">{{ pct(opt.count) }}%</span>
      </button>
    </div>
    <p v-if="note" class="mt-2 text-xs text-fg-muted">{{ note }}</p>
  </section>
</template>
