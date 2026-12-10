<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: { type: String, default: '' },
  score: { type: Number, default: 50 },
  verdict: { type: String, default: '' },
  leftPole: { type: String, default: '' },
  rightPole: { type: String, default: '' },
  tags: { type: Array, default: () => [] },
})

const value = computed(() => Math.max(0, Math.min(100, Math.round(Number(props.score) || 0))))
</script>

<template>
  <section class="not-prose">
    <p class="text-sm text-fg-muted">{{ label }}</p>
    <div class="mt-0.5 flex items-baseline justify-between gap-4">
      <p class="text-2xl font-semibold tracking-tight text-fg">{{ verdict }}</p>
      <p class="text-2xl tabular-nums text-fg-faint">{{ value }}</p>
    </div>

    <div class="relative mt-3 h-1 rounded-full bg-bg-inset">
      <div class="h-full rounded-full bg-fg transition-all duration-500" :style="{ width: `${value}%` }" />
    </div>

    <div v-if="leftPole || rightPole" class="mt-1.5 flex justify-between text-xs text-fg-faint">
      <span>{{ leftPole }}</span>
      <span>{{ rightPole }}</span>
    </div>

    <p v-if="tags.length" class="mt-2 text-xs text-fg-muted">{{ tags.join(' · ') }}</p>
  </section>
</template>
