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

let unmounted = false

onMounted(async () => {
  if (!container.value) return
  const mounted = await mountExcalidraw(container.value, buildPayload())
  if (unmounted) return mounted.destroy()
  bridge = mounted
  // Props can change while the SDK loads; the watcher had no bridge to tell.
  bridge.update(buildPayload())
})

watch([() => props.mermaid, skeletons, isDark, editable], () => {
  bridge?.update(buildPayload())
})

onBeforeUnmount(() => {
  unmounted = true
  bridge?.destroy()
  bridge = null
})
</script>

<template>
  <figure
    class="od-excali group not-prose relative my-2 overflow-hidden"
    :class="{ 'od-excali--view': !editable }"
  >
    <p v-if="title" class="pb-2 text-sm font-medium text-fg-secondary">{{ title }}</p>
    <button
      type="button"
      class="od-reveal od-tool absolute top-0 right-0 z-10 text-xs"
      :class="{ 'od-reveal--on': editable }"
      @click="editable = !editable"
    >
      <component :is="editable ? Eye : PencilLine" class="size-3.5" />
      {{ editable ? 'Solo ver' : 'Editar boceto' }}
    </button>

    <div
      ref="container"
      class="w-full"
      :style="{ height: `${Math.max(240, height)}px` }"
    />

    <figcaption v-if="caption" class="pt-1 text-xs text-fg-muted">
      {{ caption }}
    </figcaption>
  </figure>
</template>

<style>
.od-excali .excalidraw-container {
  height: 100%;
}
.od-excali--view .App-menu_top,
.od-excali--view .App-bottom-bar,
.od-excali--view .App-menu_bottom,
.od-excali--view .layer-ui__wrapper__footer {
  display: none;
}
.od-excali .excalidraw {
  --shadow-island: none;
  --modal-shadow: none;
  --sidebar-shadow: none;
  --default-bg-color: var(--color-bg);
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
  --default-bg-color: var(--color-bg);
  --island-bg-color: var(--color-bg-muted);
  --default-border-color: var(--color-border);
  --color-primary: var(--color-fg);
  --color-primary-light: var(--color-bg-inset);
}
</style>
