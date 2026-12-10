<script setup>
import { computed } from 'vue'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  title: { type: String, default: '' },
  status: { type: String, default: '' },
})

const bubbles = computed(() => {
  const first = props.messages[0]?.from
  return props.messages.map((m, i) => ({
    ...m,
    right: m.side ? m.side === 'right' : m.from !== first,
    // Only name a speaker when it changes, like a real thread.
    showName: m.from && m.from !== props.messages[i - 1]?.from,
  }))
})
</script>

<template>
  <section class="not-prose mx-auto flex w-full max-w-sm flex-col gap-1">
    <p v-if="title" class="mb-2 text-center text-xs text-fg-muted">{{ title }}</p>
    <div v-for="(m, i) in bubbles" :key="i" class="flex flex-col" :class="m.right ? 'items-end' : 'items-start'">
      <span v-if="m.showName" class="mt-1.5 mb-0.5 px-2 text-[11px] text-fg-faint">{{ m.from }}</span>
      <span
        class="max-w-[85%] rounded-[1.15rem] px-3.5 py-2 text-[15px] leading-snug"
        :class="m.right ? 'rounded-br-md bg-fg text-bg' : 'rounded-bl-md bg-bg-inset text-fg'"
      >
        {{ m.text }}
      </span>
    </div>
    <p v-if="status" class="mt-0.5 px-2 text-right text-[11px] text-fg-faint">{{ status }}</p>
  </section>
</template>
