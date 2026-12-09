<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PencilLine, Eye } from '@lucide/vue'
import { buildGraphSkeletons, buildNoteSkeletons, mountExcalidraw } from '../lib/excalidraw/mountExcalidraw.js'
import { themeMode } from '../lib/theme.js'

const props = defineProps({
  title: { type: String, default: '' },
  caption: { type: String, default: '' },
  mermaid: { type: String, default: '' },
  nodes: { type: Array, default: () => [] },
  edges: { type: Array, default: () => [] },
  notes: { type: Array, default: () => [] },
  direction: { type: String, default: 'LR' },
  height: { type: Number, default: 360 },
})

const container = ref(null)
const editable = ref(false)
let bridge = null

const isDark = computed(() => {
  if (themeMode.value === 'dark') return true
  if (themeMode.value === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
})

const skeletons = computed(() => {
  if (props.notes?.length) return buildNoteSkeletons(props.notes)
  if (props.nodes?.length) return buildGraphSkeletons(props.nodes, props.edges, props.direction)
  return []
})

function buildPayload() {
  return {
    theme: isDark.value ? 'dark' : 'light',
    editable: editable.value,
    mermaid: props.mermaid,
    skeletons: skeletons.value,
  }
}

onMounted(async () => {
  if (!container.value) return
  bridge = await mountExcalidraw(container.value, buildPayload())
})

watch([() => props.mermaid, skeletons, isDark, editable], () => {
  bridge?.update(buildPayload())
})

onBeforeUnmount(() => {
  bridge?.destroy()
  bridge = null
})
</script>

<template>
  <figure
    class="od-excali not-prose my-4 overflow-hidden rounded-[var(--radius-xl)] bg-bg-subtle"
    :class="{ 'od-excali--view': !editable }"
  >
    <div class="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
      <span v-if="title" class="text-sm font-medium text-fg-secondary">{{ title }}</span>
      <span v-else class="text-xs text-fg-muted">Excalidraw</span>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-bg-muted px-2.5 py-1 text-xs font-medium text-fg-secondary transition hover:bg-bg-inset hover:text-fg"
        @click="editable = !editable"
      >
        <component :is="editable ? Eye : PencilLine" class="size-3.5" />
        {{ editable ? 'View only' : 'Edit sketch' }}
      </button>
    </div>

    <div
      ref="container"
      class="w-full"
      :style="{ height: `${Math.max(240, height)}px` }"
    />

    <figcaption v-if="caption" class="px-4 py-2 text-xs text-fg-muted">
      {{ caption }}
    </figcaption>
  </figure>
</template>

<style>
.od-excali .excalidraw-container {
  height: 100%;
}
.od-excali--view .App-menu_top,
.od-excali--view .App-bottom-bar {
  display: none;
}
.od-excali .excalidraw {
  --shadow-island: none;
  --modal-shadow: none;
  --sidebar-shadow: none;
  --default-bg-color: var(--color-bg-subtle);
  --island-bg-color: var(--color-bg-muted);
  --default-border-color: var(--color-border);
  --color-primary: var(--color-fg);
  --color-primary-darker: var(--color-fg);
  --color-primary-darkest: var(--color-fg);
  --color-primary-light: var(--color-bg-inset);
  --color-selection: var(--color-border-strong);
  font-family: inherit;
}

.od-excali .excalidraw.theme--dark {
  --default-bg-color: var(--color-bg-subtle);
  --island-bg-color: var(--color-bg-muted);
  --default-border-color: var(--color-border);
  --color-primary: var(--color-fg);
  --color-primary-light: var(--color-bg-inset);
}
</style>
