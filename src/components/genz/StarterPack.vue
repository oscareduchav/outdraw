<script setup>
defineProps({
  title: { type: String, default: '' },
  items: { type: Array, default: () => [] },
})

// Uneven spans so it reads like a collage thrown together, not a dashboard.
const SPANS = ['col-span-4 row-span-2', 'col-span-2', 'col-span-2', 'col-span-3', 'col-span-3', 'col-span-6']
const TILTS = [-0.6, 1.2, -1, 0.7, -0.8, 0.4]
</script>

<template>
  <section class="not-prose">
    <h3 class="mb-3 text-xl font-semibold tracking-tight text-fg">{{ title }}</h3>
    <ul class="grid auto-rows-[minmax(4.5rem,auto)] grid-cols-6 gap-2">
      <li
        v-for="(item, i) in items.slice(0, 6)"
        :key="i"
        class="flex flex-col justify-end rounded-[var(--radius-md)] p-3"
        :class="[SPANS[i], i % 3 === 0 ? 'bg-bg-inset' : 'bg-bg-muted', items.length === 3 && i === 0 ? '!col-span-4' : '']"
        :style="{ transform: `rotate(${TILTS[i]}deg)` }"
      >
        <span class="font-semibold text-fg" :class="i === 0 ? 'text-2xl leading-tight' : 'text-sm'">{{ item.label }}</span>
        <span v-if="item.note" class="mt-0.5 text-xs text-fg-muted">{{ item.note }}</span>
      </li>
    </ul>
  </section>
</template>
