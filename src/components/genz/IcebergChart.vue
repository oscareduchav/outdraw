<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  layers: { type: Array, default: () => [] },
})

// The surface is visible; deeper layers stay blurred until someone dives.
const depth = ref(1)

const rows = computed(() =>
  props.layers.map((layer, i) => {
    const mix = Math.round(4 + (i / Math.max(1, props.layers.length - 1)) * 82)
    return {
      ...layer,
      style: {
        background: `color-mix(in oklab, var(--color-fg) ${mix}%, var(--color-bg))`,
        color: mix > 45 ? 'var(--color-bg)' : 'var(--color-fg)',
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
        :class="i === 0 ? 'border-b-2 border-dashed border-fg-faint' : ''"
        :style="row.style"
        :aria-expanded="i < depth"
        @click="depth = Math.max(depth, i + 1)"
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
