<script setup>
import { COLOR_VALUES } from '../lib/openui/colors.js'

defineProps({
  headline: { type: String, default: '' },
  stickers: { type: Array, default: () => [] },
  subtext: { type: String, default: '' },
})

function badgeStyle(sticker, idx) {
  const deg = typeof sticker.tiltDeg === 'number' ? sticker.tiltDeg : (idx % 2 === 0 ? -3 : 3)
  const color = COLOR_VALUES[sticker.color] || 'var(--color-fg)'
  return {
    transform: `rotate(${deg}deg)`,
    '--sticker-c': color,
  }
}
</script>

<template>
  <section class="not-prose rounded-[var(--radius-xl)] border border-border bg-bg-subtle p-5">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h3 class="text-xl font-bold tracking-tight text-fg">{{ headline }}</h3>
        <p v-if="subtext" class="mt-1 text-xs text-fg-muted">{{ subtext }}</p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <span
          v-for="(s, i) in stickers"
          :key="i"
          :style="badgeStyle(s, i)"
          :class="[
            'inline-flex items-center border-2 border-fg px-3 py-1 text-xs font-bold tracking-wide uppercase shadow-[3px_3px_0_var(--color-border-strong)] transition-transform',
            s.shape === 'oval' ? 'rounded-[50%] px-4' : s.shape === 'tape' ? 'rounded-sm' : 'rounded-full',
          ]"
          class="bg-[color-mix(in_oklab,var(--sticker-c)_18%,var(--color-surface-raised))] text-fg"
        >
          {{ s.label }}
        </span>
      </div>
    </div>
  </section>
</template>
