<script setup>
import { computed, ref } from 'vue'
import { Check } from '@lucide/vue'

const props = defineProps({
  prompt: { type: String, default: '' },
  tag: { type: String, default: 'HOT TAKE' },
  options: { type: Array, default: () => [] },
})

const picked = ref(null)
const extraVotes = ref({})

const rows = computed(() =>
  props.options.map((o, idx) => {
    const id = String(o.id ?? idx)
    const base = Number(o.votes) || 0
    const count = base + (extraVotes.value[id] || 0)
    return { ...o, id, count }
  }),
)

const total = computed(() => rows.value.reduce((sum, r) => sum + r.count, 0))

function vote(id) {
  if (picked.value === id) return
  const next = { ...extraVotes.value }
  if (picked.value) {
    next[picked.value] = Math.max(0, (next[picked.value] || 0) - 1)
  }
  next[id] = (next[id] || 0) + 1
  extraVotes.value = next
  picked.value = id
}

function pct(count) {
  if (!total.value) return 0
  return Math.round((count / total.value) * 100)
}
</script>

<template>
  <section class="not-prose rounded-[var(--radius-xl)] border border-border bg-surface-raised p-4">
    <div class="mb-3 flex items-center justify-between gap-2">
      <h3 class="text-sm font-semibold text-fg">{{ prompt }}</h3>
      <span class="rounded bg-bg-muted px-2 py-0.5 text-[10px] font-semibold tracking-wider text-fg-muted uppercase">
        {{ tag }}
      </span>
    </div>

    <div class="space-y-2">
      <button
        v-for="opt in rows"
        :key="opt.id"
        type="button"
        :class="[
          'relative flex w-full items-center justify-between overflow-hidden rounded-[var(--radius-lg)] border px-3 py-2 text-left text-xs transition',
          picked === opt.id ? 'border-fg font-semibold text-fg' : 'border-border text-fg-secondary hover:border-border-strong',
        ]"
        @click="vote(opt.id)"
      >
        <span
          class="pointer-events-none absolute inset-y-0 left-0 bg-bg-inset transition-all duration-300"
          :style="{ width: `${pct(opt.count)}%` }"
        />
        <span class="relative z-10 flex items-center gap-2">
          <Check v-if="picked === opt.id" class="size-3.5 text-fg" />
          <span>{{ opt.label }}</span>
        </span>
        <span class="relative z-10 tabular-nums text-fg-muted">
          {{ pct(opt.count) }}%
        </span>
      </button>
    </div>
  </section>
</template>
