<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  layers: { type: Array, default: () => [] },
})

// The surface is visible; deeper layers stay blurred until someone dives.
const depth = ref(1)

// Fixed warm neutrals rather than theme tokens: deeper has to look darker in dark mode too.
const rows = computed(() =>
  props.layers.map((layer, i) => {
    const mix = Math.round(2 + (i / Math.max(1, props.layers.length - 1)) * 92)
    return {
      ...layer,
      style: {
        background: `color-mix(in oklab, #131311 ${mix}%, #e6e4dd)`,
        color: mix > 45 ? '#f5f4f0' : '#1d1d1b',
      },
    }
  }),
)
</script>

<template>
  <section class="not-prose">
    <h3 v-if="title" class="mb-3 text-xl font-semibold tracking-tight text-fg">{{ title }}</h3>
    <div class="overflow-hidden rounded-[var(--radius-lg)]">
      <button
        v-for="(row, i) in rows"
        :key="i"
        type="button"
        class="block w-full px-4 py-4 text-left transition"
        :class="i === 0 ? 'border-b-2 border-dashed border-[#8e8e85]' : ''"
        :style="row.style"
        :aria-expanded="i < depth"
        @click="depth = (i + 1 <= depth && i > 0) ? i : i + 1"
      >
        <span v-if="row.label" class="block text-xs opacity-70">{{ row.label }}</span>
        <span
          class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium transition duration-500"
          :class="i < depth ? '' : 'blur-[5px] select-none'"
          :aria-hidden="i >= depth"
        >
          <span v-for="(item, j) in row.items || []" :key="j">{{ item }}</span>
        </span>
      </button>
    </div>
  </section>
</template>
