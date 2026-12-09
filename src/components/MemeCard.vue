<script setup>
import { computed, ref, watch } from 'vue'
import { Sparkles } from '@lucide/vue'

const memeCache = new Map()

function resolveMeme(templateId, query) {
  const key = `${templateId || ''}::${query || ''}`.toLowerCase()
  if (!memeCache.has(key)) {
    const params = new URLSearchParams()
    if (templateId) params.set('templateId', templateId)
    if (query) params.set('q', query)
    const req = fetch(`/api/memes/match?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
    memeCache.set(key, req)
  }
  return memeCache.get(key)
}

const props = defineProps({
  title: { type: String, default: '' },
  layout: { type: String, default: 'trap-card' }, // trap-card | classic | two-panel | reaction-quote
  templateId: { type: String, default: '' },
  query: { type: String, default: '' },
  src: { type: String, default: '' },
  topText: { type: String, default: '' },
  bottomText: { type: String, default: '' },
  panels: { type: Array, default: () => [] },
  rarityTag: { type: String, default: 'REACTION' },
  effectText: { type: String, default: '' },
})

const template = ref(null)
const loading = ref(false)

const imgUrl = computed(() => props.src || template.value?.url || '')

async function load() {
  if (props.src) return
  loading.value = true
  template.value = await resolveMeme(props.templateId, props.query || props.title)
  loading.value = false
}

watch(() => [props.src, props.templateId, props.query, props.title], load, { immediate: true })
</script>

<template>
  <!-- TCG / Trap-card framing (from Pinterest Gen-Z meme cards research) -->
  <article
    v-if="layout === 'trap-card'"
    class="not-prose overflow-hidden rounded-2xl border-2 border-fg bg-surface-raised p-3 shadow-[4px_4px_0_var(--color-border-strong)]"
  >
    <header class="mb-2.5 flex items-center justify-between gap-2 border-b border-border pb-2">
      <h3 class="text-sm font-bold tracking-tight text-fg">{{ title }}</h3>
      <span class="inline-flex items-center gap-1 rounded bg-fg px-2 py-0.5 text-[10px] font-bold tracking-wider text-bg uppercase">
        <Sparkles class="size-2.5" />
        {{ rarityTag || 'TRAP CARD' }}
      </span>
    </header>

    <div class="relative aspect-video overflow-hidden rounded-lg border border-border bg-bg-muted">
      <div v-if="loading" class="h-full w-full animate-pulse bg-bg-inset" />
      <img v-else-if="imgUrl" :src="imgUrl" :alt="title" loading="lazy" class="h-full w-full object-cover" />
      <div
        v-if="topText"
        class="absolute inset-x-2 top-2 rounded bg-black/75 px-2.5 py-1 text-center text-xs font-bold tracking-wide text-white uppercase"
      >
        {{ topText }}
      </div>
      <div
        v-if="bottomText"
        class="absolute inset-x-2 bottom-2 rounded bg-black/75 px-2.5 py-1 text-center text-xs font-bold tracking-wide text-white uppercase"
      >
        {{ bottomText }}
      </div>
    </div>

    <div v-if="effectText || panels?.length" class="mt-2.5 rounded-lg bg-bg-muted px-3 py-2 text-xs leading-relaxed text-fg-secondary">
      <p v-if="effectText" class="font-medium text-fg">{{ effectText }}</p>
      <ul v-else class="space-y-1">
        <li v-for="(p, i) in panels" :key="i">{{ p }}</li>
      </ul>
    </div>
  </article>

  <!-- Two-panel comparison card -->
  <article
    v-else-if="layout === 'two-panel'"
    class="not-prose @container overflow-hidden rounded-2xl border border-border bg-bg-subtle"
  >
    <div class="flex items-center justify-between border-b border-border px-3.5 py-2 text-xs font-semibold text-fg">
      <span>{{ title }}</span>
      <span class="text-[11px] font-normal text-fg-muted">{{ rarityTag }}</span>
    </div>
    <div class="grid gap-3 p-3 @md:grid-cols-[1.1fr_1fr]">
      <div class="aspect-video overflow-hidden rounded-xl bg-bg-muted @md:aspect-square">
        <div v-if="loading" class="h-full w-full animate-pulse bg-bg-inset" />
        <img v-else-if="imgUrl" :src="imgUrl" :alt="title" loading="lazy" class="h-full w-full object-cover" />
      </div>
      <div class="flex flex-col justify-center gap-2">
        <div
          v-for="(line, idx) in panels?.length ? panels : [topText, bottomText].filter(Boolean)"
          :key="idx"
          class="rounded-xl border border-border bg-surface-raised px-3 py-2.5 text-sm font-medium text-fg"
        >
          <span class="mr-1.5 text-xs font-semibold text-fg-faint">{{ idx + 1 }}.</span>
          {{ line }}
        </div>
      </div>
    </div>
  </article>

  <!-- Classic meme overlay -->
  <article
    v-else-if="layout === 'classic'"
    class="not-prose relative overflow-hidden rounded-xl border border-border bg-bg-muted"
  >
    <div class="relative aspect-video w-full">
      <div v-if="loading" class="h-full w-full animate-pulse bg-bg-inset" />
      <img v-else-if="imgUrl" :src="imgUrl" :alt="title" loading="lazy" class="h-full w-full object-cover" />
      <div
        v-if="topText"
        class="absolute inset-x-3 top-3 text-center text-base font-black tracking-wide text-white uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]"
      >
        {{ topText }}
      </div>
      <div
        v-if="bottomText"
        class="absolute inset-x-3 bottom-3 text-center text-base font-black tracking-wide text-white uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]"
      >
        {{ bottomText }}
      </div>
    </div>
    <div v-if="title" class="border-t border-border bg-bg-subtle px-3 py-1.5 text-xs text-fg-muted">
      {{ title }}
    </div>
  </article>

  <!-- Clean editorial quote / reaction card -->
  <article
    v-else
    class="not-prose overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface-raised p-3.5"
  >
    <div class="mb-2 flex items-center justify-between text-xs">
      <span class="font-semibold text-fg">{{ title }}</span>
      <span class="rounded-full bg-bg-muted px-2 py-0.5 text-[10px] font-medium text-fg-muted uppercase">{{ rarityTag }}</span>
    </div>
    <p v-if="topText || effectText" class="mb-2.5 text-sm font-medium text-fg-secondary">
      {{ topText || effectText }}
    </p>
    <div v-if="imgUrl || loading" class="aspect-video overflow-hidden rounded-lg bg-bg-muted">
      <div v-if="loading" class="h-full w-full animate-pulse bg-bg-inset" />
      <img v-else :src="imgUrl" :alt="title" loading="lazy" class="h-full w-full object-cover" />
    </div>
  </article>
</template>
