<script setup>
import { ref, shallowRef, watch } from 'vue'
import { loadBoardEngine } from '../lib/openui/load.js'

const props = defineProps({
  code: { type: String, default: '' },
  packs: { type: Array, default: () => ['elastic'] },
  streaming: { type: Boolean, default: false },
})

const engine = shallowRef(null)
const parseFailed = ref(false)

async function syncEngine() {
  parseFailed.value = false
  engine.value = await loadBoardEngine(props.packs)
}

watch(() => props.packs.join('+'), syncEngine, { immediate: true })
watch(
  [() => props.code, () => props.streaming],
  () => {
    parseFailed.value = false
  },
)

function onError(errors) {
  if (errors?.some((e) => e.code === 'parse-failed' || e.code === 'parse-exception')) {
    parseFailed.value = true
  }
}
</script>

<template>
  <div class="min-w-0">
    <component
      :is="engine.Renderer"
      v-if="engine && code && (!parseFailed || streaming)"
      :response="code"
      :library="engine.bundle.library"
      :is-streaming="streaming"
      @error="onError"
    />
    <div v-else-if="streaming" class="flex justify-center py-6" role="status" aria-label="Generando">
      <span class="size-2 animate-pulse rounded-full bg-fg-faint" />
    </div>
    <pre
      v-else-if="code"
      class="overflow-x-auto rounded-[var(--radius-xl)] bg-bg-subtle p-4 text-xs text-fg-secondary"
    >{{ code }}</pre>
  </div>
</template>
