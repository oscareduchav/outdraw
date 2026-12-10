<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ExternalLink, Image as ImageIcon } from '@lucide/vue'

const queryCache = new Map()

function proxyImageUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return `/api/image-proxy?url=${encodeURIComponent(raw)}`
  return raw
}

function lookupImage(query) {
  const key = String(query || '').trim().toLowerCase()
  if (!key) return Promise.resolve(null)
  if (!queryCache.has(key)) {
    const req = fetch(`/api/image-search?q=${encodeURIComponent(query)}&limit=3`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const hit = data?.results?.[0] || null
        if (!hit) queryCache.delete(key)
        return hit
      })
      .catch(() => {
        queryCache.delete(key)
        return null
      })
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
const resolvedBroken = ref(false)
let refreshTimer = null
let refreshSeq = 0

const finalSrc = computed(() => {
  if (props.src && !broken.value) return proxyImageUrl(props.src)
  if (resolvedBroken.value) return ''
  return proxyImageUrl(resolved.value?.thumbUrl || resolved.value?.url || '')
})

const finalCredit = computed(() => props.credit || resolved.value?.credit || '')
const pageUrl = computed(() => resolved.value?.pageUrl || '')

function scheduleRefresh() {
  clearTimeout(refreshTimer)
  broken.value = false
  resolvedBroken.value = false
  const q = props.query?.trim()
  if (props.src || !q) {
    resolved.value = null
    loading.value = false
    return
  }
  const seq = ++refreshSeq
  loading.value = true
  refreshTimer = setTimeout(async () => {
    const hit = await lookupImage(q)
    if (seq !== refreshSeq) return
    resolved.value = hit
    loading.value = false
  }, 260)
}

async function onImgError() {
  if (props.src && !broken.value) {
    broken.value = true
    if (props.query?.trim()) {
      const seq = ++refreshSeq
      loading.value = true
      const hit = await lookupImage(props.query.trim())
      if (seq !== refreshSeq) return
      resolved.value = hit
      loading.value = false
    }
    return
  }
  resolvedBroken.value = true
}

watch(() => [props.src, props.query], scheduleRefresh, { immediate: true })
onBeforeUnmount(() => clearTimeout(refreshTimer))

const frameClass = computed(() => {
  if (props.frame === 'sticker') return 'bg-surface-raised p-2 -rotate-[0.6deg] rounded-[var(--radius-md)]'
  if (props.frame === 'polaroid') return 'bg-surface-raised p-2.5 pb-4 rounded-sm'
  if (props.frame === 'inline-pill') return 'flex items-center gap-3'
  return ''
})
</script>

<template>
  <figure :class="['not-prose relative', frameClass]">
    <div
      v-if="badge"
      class="absolute top-3 right-3 z-10 rounded-full bg-surface-raised px-2.5 py-0.5 text-[11px] font-medium text-fg"
    >
      {{ badge }}
    </div>

    <div
      :class="[
        'relative overflow-hidden rounded-[var(--radius-md)] bg-bg-muted',
        frame === 'inline-pill' ? 'h-20 w-28 shrink-0' : 'aspect-video w-full',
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
        frame === 'inline-pill' ? 'min-w-0 flex-1 flex-col items-start' : 'pt-2',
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
