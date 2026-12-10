<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  kind: { type: String, default: 'alert' }, // alert | confirm | log
  buttons: { type: Array, default: () => [] },
  lines: { type: Array, default: () => [] },
})

const picked = ref('')
const choices = computed(() => {
  if (props.buttons.length) return props.buttons.slice(0, 3)
  if (props.kind === 'confirm') return ['no', 'ok']
  return props.kind === 'log' ? [] : ['ok']
})
</script>

<template>
  <section class="od-retro not-prose mx-auto w-full max-w-md bg-surface-raised text-fg" role="group" :aria-label="title">
    <div class="od-retro__bar">
      <span class="od-retro__box" />
      <span class="od-retro__title">{{ title }}</span>
    </div>
    <div class="flex gap-4 px-5 py-4">
      <span v-if="kind !== 'log'" class="flex size-9 shrink-0 items-center justify-center border-2 border-fg text-xl font-bold">
        {{ kind === 'confirm' ? '?' : '!' }}
      </span>
      <div class="min-w-0 flex-1">
        <p v-if="message" class="text-[15px] leading-snug">{{ message }}</p>
        <pre v-if="lines.length" class="mt-2 overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre-wrap text-fg-secondary">{{ lines.join('\n') }}</pre>
      </div>
    </div>
    <div v-if="choices.length" class="flex justify-end gap-3 px-5 pb-4">
      <button
        v-for="(b, i) in choices"
        :key="i"
        type="button"
        class="od-retro__button"
        :class="{ 'od-retro__button--default': i === choices.length - 1, 'od-retro__button--picked': picked === b }"
        :aria-pressed="picked === b"
        @click="picked = b"
      >
        {{ b }}
      </button>
    </div>
  </section>
</template>

<style>
.od-retro {
  border: 2px solid var(--color-fg);
  box-shadow: 4px 4px 0 var(--color-fg);
  font-family: ui-monospace, "Cascadia Code", Menlo, monospace;
}
.od-retro__bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  border-bottom: 2px solid var(--color-fg);
  padding: 0.3rem 0.5rem;
  background: repeating-linear-gradient(to bottom, var(--color-fg) 0 1px, transparent 1px 4px) 0 50% / 100% 11px no-repeat;
}
.od-retro__box {
  width: 0.8rem;
  height: 0.8rem;
  border: 2px solid var(--color-fg);
  background: var(--color-surface-raised);
}
.od-retro__title {
  margin: 0 auto;
  background: var(--color-surface-raised);
  padding: 0 0.6rem;
  font-size: 0.8rem;
  font-weight: 700;
}
.od-retro__button {
  min-width: 5rem;
  border: 2px solid var(--color-fg);
  border-radius: 0.5rem;
  padding: 0.2rem 0.9rem;
  font-size: 0.85rem;
}
.od-retro__button--default { outline: 2px solid var(--color-fg); outline-offset: 2px; }
.od-retro__button--picked,
.od-retro__button:active { background: var(--color-fg); color: var(--color-bg); }
</style>
