<script setup>
defineProps({
  label: { type: String, default: 'VIBE CHECK' },
  score: { type: Number, default: 50 },
  verdict: { type: String, default: '' },
  leftPole: { type: String, default: 'cooked' },
  rightPole: { type: String, default: 'locked in' },
  tags: { type: Array, default: () => [] },
})
</script>

<template>
  <section class="not-prose rounded-[var(--radius-xl)] border border-border bg-bg-subtle p-4">
    <div class="mb-2 flex items-baseline justify-between gap-3">
      <span class="text-xs font-semibold tracking-wider text-fg-muted uppercase">{{ label }}</span>
      <div class="flex items-center gap-2">
        <span class="text-2xl font-bold tabular-nums text-fg">{{ Math.max(0, Math.min(100, Math.round(score))) }}%</span>
        <span v-if="verdict" class="rounded bg-fg px-2 py-0.5 text-xs font-bold text-bg uppercase">
          {{ verdict }}
        </span>
      </div>
    </div>

    <div class="h-2.5 w-full overflow-hidden rounded-full bg-bg-inset">
      <div
        class="h-full rounded-full bg-fg transition-all duration-300"
        :style="{ width: `${Math.max(0, Math.min(100, score))}%` }"
      />
    </div>

    <div class="mt-1.5 flex items-center justify-between text-[11px] text-fg-faint">
      <span>{{ leftPole }}</span>
      <span>{{ rightPole }}</span>
    </div>

    <div v-if="tags?.length" class="mt-3 flex flex-wrap gap-1.5">
      <span
        v-for="(t, i) in tags"
        :key="i"
        class="rounded-full bg-bg-muted px-2.5 py-0.5 text-[11px] text-fg-secondary"
      >
        {{ t }}
      </span>
    </div>
  </section>
</template>
