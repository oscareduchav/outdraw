import { h } from 'vue'
import { z } from 'zod'
import { defineComponent } from '@openuidev/vue-lang'
import MemeCardView from '../../../components/MemeCard.vue'
import ReactionBurstView from '../../../components/ReactionBurst.vue'
import HotTakePollView from '../../../components/HotTakePoll.vue'
import VibeCheckView from '../../../components/VibeCheck.vue'
import ThermalReceiptView from '../../../components/genz/ThermalReceipt.vue'
import TierListView from '../../../components/genz/TierList.vue'
import AlignmentMatrixView from '../../../components/genz/AlignmentMatrix.vue'
import IcebergChartView from '../../../components/genz/IcebergChart.vue'
import RetroDialogView from '../../../components/genz/RetroDialog.vue'
import BingoCardView from '../../../components/genz/BingoCard.vue'
import StarterPackView from '../../../components/genz/StarterPack.vue'
import DmThreadCardView from '../../../components/genz/DmThreadCard.vue'
import { list, makeRenderer, textOf } from '../shared.js'
import { createWebImageComponent } from './media.js'

const strings = (value) => list(value).map(textOf).filter(Boolean)

export function createGenzPack({ stub = false } = {}) {
  const r = stub ? () => null : makeRenderer
  const WebImage = createWebImageComponent({ stub })

  const MemeCard = defineComponent({
    name: 'MemeCard',
    description:
      'A meme from the local bank. `template` is a bank id; `slots` fills its anchored text boxes in order. Short lowercase lines.',
    props: z.object({
      template: z.string(),
      slots: z.array(z.string()).max(4),
      caption: z.string().optional(),
      query: z.string().optional(),
    }),
    component: r(({ template = '', slots, caption = '', query = '' }) =>
      h(MemeCardView, { template, slots: list(slots).map(textOf), caption, query }),
    ),
  })

  const ReactionBurst = defineComponent({
    name: 'ReactionBurst',
    description: 'One deadpan line, large, with a few tappable reactions underneath.',
    props: z.object({
      headline: z.string(),
      reactions: z.array(z.string()).max(5),
      subtext: z.string().optional(),
    }),
    component: r(({ headline = '', reactions, subtext = '' }) =>
      h(ReactionBurstView, { headline, reactions: strings(reactions), subtext }),
    ),
  })

  const HotTakePoll = defineComponent({
    name: 'HotTakePoll',
    description: 'Clickable 2 to 4 option poll to get the room to commit to an opinion.',
    props: z.object({
      prompt: z.string(),
      options: z.array(z.object({ id: z.string(), label: z.string(), votes: z.number().optional() })).min(2).max(4),
      note: z.string().optional(),
    }),
    component: r(({ prompt = '', options, note = '' }) => h(HotTakePollView, { prompt, options: list(options), note })),
  })

  const VibeCheck = defineComponent({
    name: 'VibeCheck',
    description: 'A 0-100 gauge with a dry verdict about how the room or the idea is doing.',
    props: z.object({
      label: z.string(),
      score: z.number().min(0).max(100),
      verdict: z.string(),
      leftPole: z.string().optional(),
      rightPole: z.string().optional(),
      tags: z.array(z.string()).max(4).optional(),
    }),
    component: r(({ label = '', score = 50, verdict = '', leftPole = '', rightPole = '', tags }) =>
      h(VibeCheckView, { label, score, verdict, leftPole, rightPole, tags: strings(tags) }),
    ),
  })

  const ThermalReceipt = defineComponent({
    name: 'ThermalReceipt',
    description: 'Itemised till receipt: session recaps, the real cost of an excuse, what a decision adds up to.',
    props: z.object({
      title: z.string(),
      items: z.array(z.object({ label: z.string(), value: z.string() })).min(1).max(8),
      total: z.object({ label: z.string(), value: z.string() }).optional(),
      footer: z.string().optional(),
    }),
    component: r(({ title = '', items, total, footer = '' }) =>
      h(ThermalReceiptView, { title, items: list(items), total: total || null, footer }),
    ),
  })

  const TierList = defineComponent({
    name: 'TierList',
    description: 'S to F ranking rows comparing options.',
    props: z.object({
      title: z.string(),
      tiers: z.array(z.object({ tier: z.enum(['S', 'A', 'B', 'C', 'D', 'F']), items: z.array(z.string()) })).min(2).max(6),
    }),
    component: r(({ title = '', tiers }) => h(TierListView, { title, tiers: list(tiers) })),
  })

  const AlignmentMatrix = defineComponent({
    name: 'AlignmentMatrix',
    description:
      'A 2x2 (4 cells) or 3x3 (9 cells) grid placing ideas, tools or people on two axes. Cells go row by row from top-left.',
    props: z.object({
      title: z.string(),
      xAxis: z.array(z.string()).describe('[left end, right end]'),
      yAxis: z.array(z.string()).describe('[top end, bottom end]'),
      cells: z.array(z.object({ label: z.string(), items: z.array(z.string()).optional() })).min(4).max(9),
    }),
    component: r(({ title = '', xAxis, yAxis, cells }) =>
      h(AlignmentMatrixView, { title, xAxis: strings(xAxis), yAxis: strings(yAxis), cells: list(cells) }),
    ),
  })

  const IcebergChart = defineComponent({
    name: 'IcebergChart',
    description: 'Layers from what everyone knows (top) to what almost nobody does (bottom); deeper layers reveal on click.',
    props: z.object({
      title: z.string(),
      layers: z.array(z.object({ label: z.string(), items: z.array(z.string()) })).min(2).max(5),
    }),
    component: r(({ title = '', layers }) => h(IcebergChartView, { title, layers: list(layers) })),
  })

  const RetroDialog = defineComponent({
    name: 'RetroDialog',
    description: 'Monochrome old-OS dialog window for a punchy interruption, a yes/no or a fake error log.',
    props: z.object({
      title: z.string(),
      message: z.string(),
      kind: z.enum(['alert', 'confirm', 'log']).optional(),
      buttons: z.array(z.string()).max(3).optional(),
      lines: z.array(z.string()).max(8).optional(),
    }),
    component: r(({ title = '', message = '', kind = 'alert', buttons, lines }) =>
      h(RetroDialogView, { title, message, kind, buttons: strings(buttons), lines: strings(lines) }),
    ),
  })

  const BingoCard = defineComponent({
    name: 'BingoCard',
    description: 'Clickable bingo of 9 (3x3) or 16 (4x4) things that keep happening in this class or call.',
    props: z.object({ title: z.string(), cells: z.array(z.string()).min(9).max(16) }),
    component: r(({ title = '', cells }) => h(BingoCardView, { title, cells: strings(cells) })),
  })

  const StarterPack = defineComponent({
    name: 'StarterPack',
    description: 'Collage of 3 to 6 things that define an archetype or stack. The first item is the biggest.',
    props: z.object({
      title: z.string(),
      items: z.array(z.object({ label: z.string(), note: z.string().optional() })).min(3).max(6),
    }),
    component: r(({ title = '', items }) => h(StarterPackView, { title, items: list(items) })),
  })

  const DmThreadCard = defineComponent({
    name: 'DmThreadCard',
    description: 'Short chat thread dramatising two points of view. 2 to 8 messages.',
    props: z.object({
      messages: z.array(z.object({ from: z.string(), text: z.string(), side: z.enum(['left', 'right']).optional() })).min(2).max(8),
      title: z.string().optional(),
      status: z.string().optional(),
    }),
    component: r(({ messages, title = '', status = '' }) =>
      h(DmThreadCardView, { messages: list(messages), title, status }),
    ),
  })

  const blocks = [
    WebImage,
    MemeCard,
    ReactionBurst,
    HotTakePoll,
    VibeCheck,
    ThermalReceipt,
    TierList,
    AlignmentMatrix,
    IcebergChart,
    RetroDialog,
    BingoCard,
    StarterPack,
    DmThreadCard,
  ]

  return {
    id: 'genz',
    label: 'Gen-Z / Memes',
    description:
      'Slot-anchored local memes, receipts, tier lists, matrices, icebergs, old-OS dialogs, bingo, starter packs, DM threads, polls and vibe gauges.',
    components: blocks,
    blockRefs: blocks.map((c) => c.ref),
    promptRules: [
      'Write in the speaker\'s language (Spanish or English), lowercase, short and deadpan. No exclamation marks, no ALL CAPS.',
      'Pick one format that fits the moment instead of stacking several jokes.',
    ],
  }
}
