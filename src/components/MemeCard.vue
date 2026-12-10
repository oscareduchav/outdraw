<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ArrowBigDown, ArrowBigUp, Minus } from '@lucide/vue'
import bank from '../../server/memeBank.json'
import { fitFontSize, scoreVotes, slotStyle } from '../lib/memes/layout.js'
import { votesFor, castVote } from '../lib/memes/votes.js'

const props = defineProps({
  template: { type: String, default: '' },
  slots: { type: Array, default: () => [] },
  caption: { type: String, default: '' },
  query: { type: String, default: '' },
})

const matched = ref(null)
const known = computed(() => bank.templates.find((t) => t.id === props.template) || null)
const meme = computed(() => known.value || matched.value)

const requestText = computed(() => props.query || [props.template, ...props.slots, props.caption].filter(Boolean).join(' '))

let matchTimer = null
let matchSeq = 0

// Unknown ids (a model inventing a name) resolve through the server-side matcher after streaming settles.
watch(
  () => [Boolean(known.value), requestText.value],
  ([hasKnown, text]) => {
    clearTimeout(matchTimer)
    if (hasKnown || !text) return
    const seq = ++matchSeq
    matchTimer = setTimeout(async () => {
      const params = new URLSearchParams({ q: String(text).slice(0, 300) })
      try {
        const res = await fetch(`/api/memes/match?${params}`)
        if (seq !== matchSeq) return
        if (res.ok) matched.value = (await res.json()).template
      } catch {
        if (seq === matchSeq) matched.value = bank.templates[0]
      }
    }, 220)
  },
  { immediate: true },
)

onBeforeUnmount(() => clearTimeout(matchTimer))

const boxes = computed(() => {
  const m = meme.value
  if (!m) return []
  return m.slots
    .map((slot, i) => {
      // More lines than boxes: the last box takes the rest instead of silently dropping it.
      const text = i === m.slots.length - 1 ? props.slots.slice(i).join(' / ') : props.slots[i]
      return { slot, text: String(text || '').trim() }
    })
    .filter((b) => b.text)
    .map((b) => ({
      ...b,
      style: { ...slotStyle(b.slot), fontSize: `${fitFontSize(b.text, b.slot, m.width, m.height)}cqw` },
    }))
})

const frameStyle = computed(() => {
  const m = meme.value
  if (!m) return {}
  const ratio = m.width / m.height
  return { aspectRatio: `${m.width} / ${m.height}`, width: `min(100%, calc(var(--meme-max-h, 72dvh) * ${ratio.toFixed(4)}))` }
})

const voteKey = computed(() => `${meme.value?.id}|${props.slots.join('|')}`)
const votes = computed(() => votesFor(voteKey.value))
const totalVotes = computed(() => votes.value.up + votes.value.meh + votes.value.down)
const score = computed(() => scoreVotes(votes.value))

const VOTES = [
  { id: 'up', icon: ArrowBigUp, label: 'upvote' },
  { id: 'meh', icon: Minus, label: 'meh' },
  { id: 'down', icon: ArrowBigDown, label: 'downvote' },
]
</script>

<template>
  <figure v-if="meme" class="od-meme group not-prose flex flex-col items-center gap-2" :data-template="meme.id">
    <div class="relative overflow-hidden rounded-[var(--radius-md)] [container-type:inline-size]" :style="frameStyle">
      <img :src="meme.file" :alt="[meme.name, ...slots].join(' — ')" class="block h-full w-full object-cover" />
      <div
        v-for="(box, i) in boxes"
        :key="i"
        class="od-slot absolute flex items-center justify-center"
        :class="`od-slot--${box.slot.style || 'tag'}`"
        :style="box.style"
        :data-slot="i"
      >
        <span>{{ box.text }}</span>
      </div>
    </div>

    <figcaption class="flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-fg-muted">
      <span v-if="caption">{{ caption }}</span>
      <span
        class="od-reveal inline-flex items-center gap-0.5 text-xs"
        :class="{ 'od-reveal--on': totalVotes }"
        role="group"
        aria-label="Reactions"
      >
        <button
          v-for="v in VOTES"
          :key="v.id"
          type="button"
          class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-fg-muted transition hover:bg-bg-inset hover:text-fg"
          :aria-label="v.label"
          :data-vote="v.id"
          @click="castVote(voteKey, v.id)"
        >
          <component :is="v.icon" class="size-3.5" />
          <span v-if="votes[v.id]" class="tabular-nums">{{ votes[v.id] }}</span>
        </button>
        <span v-if="totalVotes" class="ml-1 tabular-nums text-fg-faint" data-score>{{ score }}</span>
      </span>
    </figcaption>
  </figure>
</template>

<style>
.od-meme .od-slot {
  line-height: 1.15;
  font-weight: 600;
  font-family: ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif;
  overflow-wrap: break-word;
  hyphens: auto;
}
.od-meme .od-slot span { max-width: 100%; padding: 0 0.35em; }
.od-meme .od-slot--strip { background: #fff; color: #111; }
.od-meme .od-slot--tag span {
  background: #fff;
  color: #111;
  padding: 0.12em 0.45em;
  border-radius: 0.15em;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.od-meme .od-slot--plain { color: #fff; text-shadow: 0 0 0.15em #000, 0 0.06em 0.3em #000; }
.od-meme .od-slot--ink { color: #111; }
</style>
