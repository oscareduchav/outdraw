<script setup>
import { computed, ref, watch } from 'vue'
import { ExternalLink, Image as ImageIcon } from '@lucide/vue'

const queryCache = new Map()

function lookupImage(query) {
  const key = String(query || '').trim().toLowerCase()
  if (!key) return Promise.resolve(null)
  if (!queryCache.has(key)) {
    const req = fetch(`/api/image-search?q=${encodeURIComponent(query)}&limit=3`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data?.results?.[0] || null)
      .catch(() => null)
    queryCache.set(key, req)
  }
  return queryCache.get(key)
}

const props = defineProps({
  query: { type: String, default: '' },
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  caption: { type: String, default: '' },
  badge: { type: String, default: '' },
  credit: { type: String, default: '' },
  frame: { type: String, default: 'editorial' }, // editorial | sticker | polaroid | inline-pill
  accent: { type: String, default: '' },
})

const resolved = ref(null)
const loading = ref(false)
const broken = ref(false)

const finalSrc = computed(() => {
  if (props.src && !broken.value) return props.src
  return resolved.value?.thumbUrl || resolved.value?.url || ''
})

const finalCredit = computed(() => props.credit || resolved.value?.credit || '')
const pageUrl = computed(() => resolved.value?.pageUrl || '')

async function refresh() {
  broken.value = false
  if (props.src || !props.query?.trim()) {
    resolved.value = null
    return
  }
  loading.value = true
  resolved.value = await lookupImage(props.query)
  loading.value = false
}

async function onImgError() {
  if (props.src && !broken.value && props.query?.trim()) {
    broken.value = true
    loading.value = true
    resolved.value = await lookupImage(props.query)
    loading.value = false
  }
}

watch(() => [props.src, props.query], refresh, { immediate: true })

const frameClass = computed(() => {
  if (props.frame === 'sticker') {
    return 'rounded-2xl border-2 border-fg bg-surface-raised p-2 shadow-[4px_4px_0_var(--color-border-strong)] -rotate-[0.6deg]'
  }
  if (props.frame === 'polaroid') {
    return 'rounded-lg border border-border bg-surface-raised p-2.5 pb-4'
  }
  if (props.frame === 'inline-pill') {
    return 'rounded-2xl border border-border bg-bg-subtle p-2 flex items-center gap-3'
  }
  return 'overflow-hidden rounded-[var(--radius-xl)] border border-border bg-bg-subtle'
})
</script>

<template>
  <figure :class="['not-prose relative', frameClass]">
    <div
      v-if="badge"
      class="absolute top-3 right-3 z-10 rounded-full border border-border-strong bg-surface-raised px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-fg uppercase"
    >
      {{ badge }}
    </div>

    <div
      :class="[
        'relative overflow-hidden bg-bg-muted',
        frame === 'inline-pill' ? 'h-20 w-28 shrink-0 rounded-xl' : 'aspect-video w-full',
        frame === 'sticker' || frame === 'polaroid' ? 'rounded-xl' : '',
      ]"
    >
      <div v-if="loading" class="h-full w-full animate-pulse bg-bg-inset" />
      <img
        v-else-if="finalSrc"
        :src="finalSrc"
        :alt="alt || query || caption || 'Image'"
        loading="lazy"
        class="h-full w-full object-cover"
        @error="onImgError"
      />
      <div v-else class="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-fg-faint">
        <ImageIcon class="size-5" />
        <span>{{ query || 'Sin imagen' }}</span>
      </div>
    </div>

    <figcaption
      v-if="caption || finalCredit"
      :class="[
        'flex items-center justify-between gap-2 text-xs',
        frame === 'inline-pill' ? 'min-w-0 flex-1 flex-col items-start' : 'px-3.5 py-2.5',
      ]"
    >
      <span v-if="caption" class="font-medium text-fg-secondary">{{ caption }}</span>
      <a
        v-if="finalCredit"
        :href="pageUrl || undefined"
        target="_blank"
        rel="noopener noreferrer"
        class="ml-auto inline-flex items-center gap-1 text-[11px] text-fg-faint hover:text-fg-secondary"
      >
        <span>{{ finalCredit }}</span>
        <ExternalLink v-if="pageUrl" class="size-3" />
      </a>
    </figcaption>
  </figure>
</template>
