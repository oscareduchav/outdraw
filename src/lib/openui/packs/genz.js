import { h } from 'vue'
import { z } from 'zod'
import { defineComponent } from '@openuidev/vue-lang'
import MemeCardView from '../../../components/MemeCard.vue'
import ReactionBurstView from '../../../components/ReactionBurst.vue'
import HotTakePollView from '../../../components/HotTakePoll.vue'
import VibeCheckView from '../../../components/VibeCheck.vue'
import { COLORS } from '../colors.js'
import { list, makeRenderer } from '../shared.js'
import { createWebImageComponent } from './media.js'

const AccentColor = z.enum(COLORS)

export function createGenzPack({ stub = false } = {}) {
  const r = stub ? () => null : makeRenderer
  const WebImage = createWebImageComponent({ stub })

  const MemeCard = defineComponent({
    name: 'MemeCard',
    description:
      'Renders a reaction or classic Imgflip meme card with local CSS captions. Use templateId ("181913649" Drake Hotline Bling, "87743020" Two Buttons, "112126428" Distracted Boyfriend, "129242436" Change My Mind, "217743513" UNO Draw 25, "93895088" Expanding Brain, "188390779" Woman Yelling At Cat, "97984" Disaster Girl, "252600902" Always Has Been) or a search query.',
    props: z.object({
      title: z.string(),
      layout: z.enum(['trap-card', 'classic', 'two-panel', 'reaction-quote']).optional(),
      templateId: z.string().optional(),
      query: z.string().optional(),
      src: z.string().optional(),
      topText: z.string().optional(),
      bottomText: z.string().optional(),
      panels: z.array(z.string()).max(4).optional(),
      rarityTag: z.string().optional(),
      effectText: z.string().optional(),
    }),
    component: r((props) =>
      h(MemeCardView, {
        title: props.title || '',
        layout: props.layout || 'trap-card',
        templateId: props.templateId || '',
        query: props.query || '',
        src: props.src || '',
        topText: props.topText || '',
        bottomText: props.bottomText || '',
        panels: list(props.panels),
        rarityTag: props.rarityTag || 'REACTION',
        effectText: props.effectText || '',
      }),
    ),
  })

  const ReactionBurst = defineComponent({
    name: 'ReactionBurst',
    description: 'Compact die-cut sticker cluster for sharp comedic punctuation or hype.',
    props: z.object({
      headline: z.string(),
      stickers: z
        .array(
          z.object({
            label: z.string(),
            shape: z.enum(['pill', 'starburst', 'oval', 'tape']).optional(),
            color: AccentColor.optional(),
            tiltDeg: z.number().min(-12).max(12).optional(),
          }),
        )
        .min(1)
        .max(5),
      subtext: z.string().optional(),
    }),
    component: r(({ headline = '', stickers, subtext = '' }) =>
      h(ReactionBurstView, { headline, stickers: list(stickers), subtext }),
    ),
  })

  const HotTakePoll = defineComponent({
    name: 'HotTakePoll',
    description: 'Live clickable 2-to-4 option poll card for sparking room or call debate.',
    props: z.object({
      prompt: z.string(),
      tag: z.string().optional(),
      options: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
            votes: z.number().optional(),
          }),
        )
        .min(2)
        .max(4),
    }),
    component: r(({ prompt = '', tag = 'HOT TAKE', options }) =>
      h(HotTakePollView, { prompt, tag, options: list(options) }),
    ),
  })

  const VibeCheck = defineComponent({
    name: 'VibeCheck',
    description: 'Segmented status meter summarizing the room vibe, hype or comprehension with a punchy verdict.',
    props: z.object({
      label: z.string(),
      score: z.number().min(0).max(100),
      verdict: z.string(),
      leftPole: z.string().optional(),
      rightPole: z.string().optional(),
      tags: z.array(z.string()).max(4).optional(),
    }),
    component: r(({ label = 'VIBE CHECK', score = 50, verdict = '', leftPole, rightPole, tags }) =>
      h(VibeCheckView, { label, score, verdict, leftPole, rightPole, tags: list(tags) }),
    ),
  })

  return {
    id: 'genz',
    label: 'Gen-Z / Memes',
    description: 'Memes (Imgflip + custom captions), web images, die-cut reaction stickers, live polls and vibe meters.',
    components: [WebImage, MemeCard, ReactionBurst, HotTakePoll, VibeCheck],
    blockRefs: [WebImage.ref, MemeCard.ref, ReactionBurst.ref, HotTakePoll.ref, VibeCheck.ref],
    promptRules: [
      'When using the Gen-Z pack, react punchily with `MemeCard`, `WebImage`, `ReactionBurst`, `HotTakePoll` or `VibeCheck` — zero corporate filler.',
      'Prefer `WebImage` with a sharp `query` whenever an actual real-world photo or visual reference lands the point.',
      'Keep captions snappy (under 8 words per line) so cards look native and punchy.',
    ],
  }
}
