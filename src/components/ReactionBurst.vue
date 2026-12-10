<script setup>
import { ref } from 'vue'

defineProps({
  headline: { type: String, default: '' },
  reactions: { type: Array, default: () => [] },
  subtext: { type: String, default: '' },
})

const counts = ref({})
const tap = (label) => (counts.value = { ...counts.value, [label]: (counts.value[label] || 0) + 1 })
</script>

<template>
  <section class="not-prose flex flex-col items-center gap-3 py-2 text-center">
    <p class="text-3xl leading-tight font-semibold tracking-tight text-balance text-fg">{{ headline }}</p>
    <p v-if="subtext" class="text-sm text-fg-muted">{{ subtext }}</p>
    <div v-if="reactions.length" class="flex flex-wrap justify-center gap-1.5">
      <button
        v-for="(label, i) in reactions"
        :key="i"
        type="button"
        class="rounded-full bg-bg-inset px-3 py-1 text-sm text-fg-secondary transition hover:bg-surface-sunk hover:text-fg"
        @click="tap(label)"
      >
        {{ label }}
        <span v-if="counts[label]" class="ml-1 tabular-nums text-fg-muted">{{ counts[label] }}</span>
      </button>
    </div>
  </section>
</template>
