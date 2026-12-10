import { h } from 'vue'
import { z } from 'zod'
import { defineComponent } from '@openuidev/vue-lang'
import {
  Callout,
  Card,
  CardDescription,
  CardHeader,
  CardImage,
  CardTitle,
  Chart,
  CodeBlock,
  CodeWalkthrough,
  CodeWalkthroughStep,
  DescriptionItem,
  DescriptionList,
  Diagram,
  DiagramArea,
  DiagramArrow,
  DiagramChip,
  DiagramGroup,
  DiagramImage,
  DiagramItem,
  Markdown,
  SandboxFrame,
  Skeleton,
  StatusText,
  Steps,
  StepsItem,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  slugify,
} from 'elastic-ui'
import sandboxRuntime from 'elastic-ui/sandbox-runtime.js?url'
import { COLORS, COLOR_VALUES } from '../colors.js'
import { ICON_NAMES } from '../icon-names.js'
import { iconFor } from '../icons.js'
import { list, makeRenderer, propsOf } from '../shared.js'
import { createWebImageComponent } from './media.js'

const colorSchema = z
  .enum(COLORS)
  .optional()
  .describe('One semantic colour per concept; green/amber/red only for yes/caution/no')
// Any string parses: models invent names, and an unknown icon should cost the icon, not the block.
const iconSchema = z.string().optional().describe(`Icon name, one of: ${ICON_NAMES.join(', ')}`)
const layoutSchema = z.enum(['row', 'column', 'grid']).optional()

const markdown = (source) => h(Markdown, { source: source ?? '', class: 'contents' })
const cellMarkdown = (value) =>
  h(Markdown, { source: String(value ?? ''), class: 'text-ui [color:inherit] [&_p]:m-0' })

const colorOf = (name) => COLOR_VALUES[name]
const layoutOf = (v) => (v === 'row' || v === 'column' || v === 'grid' ? v : undefined)
const lineRanges = (v) =>
  /^\s*\d+(\s*-\s*\d+)?(\s*,\s*\d+(\s*-\s*\d+)?)*\s*$/.test(v ?? '') ? v : undefined

const axisSchema = z
  .object({
    title: z.string().optional(),
    unit: z.string().optional(),
    scale: z.enum(['linear', 'log']).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
  })
  .optional()

function axisOf(axis) {
  if (!axis || typeof axis !== 'object') return undefined
  const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : undefined)
  return {
    title: axis.title,
    unit: axis.unit,
    scale: axis.scale === 'log' ? 'log' : undefined,
    min: num(axis.min),
    max: num(axis.max),
  }
}

function visualPlaceholder(title) {
  return h(
    'div',
    {
      'aria-busy': 'true',
      class: 'flex flex-col gap-3 rounded-[var(--radius-xl)] bg-bg-subtle p-5 [--skeleton-bg:var(--color-border)]',
    },
    [
      title
        ? h(StatusText, { text: title, working: true, class: 'text-sm font-medium text-fg-secondary' })
        : h(Skeleton, { class: 'h-4 w-2/5' }),
      h(Skeleton, { class: 'h-32 w-full rounded-[var(--radius-md)]' }),
    ],
  )
}

export function createElasticPack({ stub = false } = {}) {
  const r = stub ? () => null : makeRenderer
  const WebImage = createWebImageComponent({ stub })

  const Heading = defineComponent({
    name: 'Heading',
    description: 'Short scene or board title; plain text only.',
    props: z.object({
      text: z.string(),
      level: z.union([z.literal(2), z.literal(3)]).optional(),
    }),
    component: r(({ text = '', level }) => h(level === 3 ? 'h3' : 'h2', { id: slugify(text) }, text)),
  })

  const Text = defineComponent({
    name: 'Text',
    description: 'Concise Markdown line or short bullets (max 3-4 short bullets; never walls of text).',
    props: z.object({ markdown: z.string() }),
    component: r(({ markdown: source }) => markdown(source)),
  })

  const CalloutComp = defineComponent({
    name: 'Callout',
    description: 'Short highlighted takeaway, tip, warning or key question.',
    props: z.object({
      type: z.enum(['note', 'tip', 'important', 'warning', 'caution']),
      text: z.string(),
      title: z.string().optional(),
    }),
    component: r(({ type = 'note', text, title }) =>
      h(Callout, { type, title }, () => markdown(text)),
    ),
  })

  const StepItem = defineComponent({
    name: 'StepItem',
    description: 'Single ordered step.',
    props: z.object({ title: z.string(), text: z.string() }),
    component: r(({ title, text }) => h(StepsItem, { title }, () => markdown(text))),
  })

  const StepsComp = defineComponent({
    name: 'Steps',
    description: 'Ordered procedure or live reasoning sequence.',
    props: z.object({ items: z.array(StepItem.ref) }),
    component: r(({ items }, renderNode) => h(Steps, { static: true }, () => renderNode(items ?? []))),
  })

  const TableComp = defineComponent({
    name: 'Table',
    description: 'Compact comparison table with short scannable cells.',
    props: z.object({
      columns: z.array(z.string()),
      rows: z.array(z.array(z.string())),
      caption: z.string().optional(),
    }),
    component: r(({ columns, rows, caption }) => {
      const cols = list(columns)
      if (!cols.length) return null
      return h(Table, null, () => [
        h(TableHeader, null, () =>
          h(TableRow, null, () => cols.map((name, i) => h(TableHead, { key: i }, () => cellMarkdown(name)))),
        ),
        h(TableBody, null, () =>
          list(rows).map((row, rIdx) =>
            h(TableRow, { key: rIdx }, () =>
              cols.map((_, cIdx) => h(TableCell, { key: cIdx }, () => cellMarkdown(list(row)[cIdx]))),
            ),
          ),
        ),
        caption ? h(TableCaption, null, () => caption) : null,
      ])
    }),
  })

  const DescriptionItemComp = defineComponent({
    name: 'DescriptionItem',
    description: 'One key term and its concise definition.',
    props: z.object({ term: z.string(), text: z.string() }),
    component: r(({ term, text }) =>
      h(DescriptionItem, null, {
        term: () => cellMarkdown(term),
        default: () => h(Markdown, { source: text ?? '', class: 'text-fg-secondary [&_p]:m-0' }),
      }),
    ),
  })

  const DescriptionListComp = defineComponent({
    name: 'DescriptionList',
    description: 'Glossary or key-value breakdown for concepts mentioned aloud.',
    props: z.object({ items: z.array(DescriptionItemComp.ref) }),
    component: r(({ items }, renderNode) =>
      h(DescriptionList, { divided: true, class: 'not-prose' }, () => renderNode(items ?? [])),
    ),
  })

  const CardComp = defineComponent({
    name: 'Card',
    description: 'Single compact visual card with title, short line, optional URL and image URL.',
    props: z.object({
      title: z.string(),
      text: z.string().optional(),
      href: z.string().optional(),
      image: z.string().optional(),
    }),
    component: r(({ title = '', text, href, image }) =>
      h(Card, { size: 'sm', href: href || undefined, class: 'h-full' }, () => [
        image ? h(CardImage, { src: image, alt: title, fade: true, class: 'aspect-video' }) : null,
        h(CardHeader, { class: 'gap-1' }, () => [
          h(CardTitle, { as: 'h3' }, () => title),
          text ? h(CardDescription, null, () => text) : null,
        ]),
      ]),
    ),
  })

  const Cards = defineComponent({
    name: 'Cards',
    description: 'Grid of cards comparing options, tools or ideas side by side.',
    props: z.object({ items: z.array(CardComp.ref) }),
    component: r(({ items }) =>
      h('div', { class: 'not-prose grid gap-4 sm:grid-cols-2' }, () =>
        list(items).map((item) => {
          const { title = '', text, href, image } = propsOf(item)
          return h(Card, { size: 'sm', href: href || undefined, class: 'h-full' }, () => [
            image ? h(CardImage, { src: image, alt: title, fade: true, class: 'aspect-video' }) : null,
            h(CardHeader, { class: 'gap-1' }, () => [
              h(CardTitle, { as: 'h3' }, () => title),
              text ? h(CardDescription, null, () => text) : null,
            ]),
          ])
        }),
      ),
    ),
  })

  const CodeBlockComp = defineComponent({
    name: 'CodeBlock',
    description: 'Syntax-highlighted code snippet with optional file title.',
    props: z.object({
      code: z.string(),
      language: z.string().optional(),
      title: z.string().optional(),
    }),
    component: r(({ code = '', language, title }) => h(CodeBlock, { code, language, title })),
  })

  const WalkthroughStep = defineComponent({
    name: 'WalkthroughStep',
    description: 'Single code walkthrough step.',
    props: z.object({
      title: z.string(),
      text: z.string(),
      code: z.string(),
      highlight: z.string().optional(),
    }),
    component: r(() => null),
  })

  const CodeWalkthroughComp = defineComponent({
    name: 'CodeWalkthrough',
    description: 'Step-by-step code walkthrough lighting up relevant lines.',
    props: z.object({
      steps: z.array(WalkthroughStep.ref),
      file: z.string().optional(),
    }),
    component: r(({ steps, file }) => {
      const rows = list(steps).map(propsOf).filter((s) => s.code)
      if (!rows.length) return null
      return h(CodeWalkthrough, { class: 'my-4' }, () =>
        rows.map(({ title, text, code, highlight }, i) =>
          h(CodeWalkthroughStep, { key: i, title, code, highlight: lineRanges(highlight), file }, () =>
            markdown(text),
          ),
        ),
      )
    }),
  })

  const Chip = defineComponent({
    name: 'Chip',
    description: 'Tinted pill inside a Figure.',
    props: z.object({
      text: z.string(),
      color: colorSchema,
      icon: iconSchema,
      note: z.string().optional(),
    }),
    component: r(({ text = '', color, icon, note }) =>
      h(DiagramChip, { icon: iconFor(icon), color: colorOf(color), note }, () => text),
    ),
  })

  const Label = defineComponent({
    name: 'Label',
    description: 'Plain icon + short label inside a Figure Area.',
    props: z.object({ text: z.string(), icon: iconSchema, color: colorSchema }),
    component: r(({ text = '', icon, color }) =>
      h(DiagramItem, { icon: iconFor(icon), color: colorOf(color) }, () => text),
    ),
  })

  const Arrow = defineComponent({
    name: 'Arrow',
    description: 'Connector arrow between parts in a Figure.',
    props: z.object({ label: z.string().optional(), both: z.boolean().optional() }),
    component: r(({ label, both }) => h(DiagramArrow, { label, both: !!both })),
  })

  const Area = defineComponent({
    name: 'Area',
    description: 'Titled group containing Chips, Labels or Arrows inside a Figure.',
    props: z.object({
      title: z.string(),
      parts: z.array(z.union([Chip.ref, Label.ref, Arrow.ref])),
      color: colorSchema,
      icon: iconSchema,
      note: z.string().optional(),
      layout: layoutSchema,
    }),
    component: r(({ title = '', parts, color, icon, note, layout }, renderNode) =>
      h(
        DiagramArea,
        { title, icon: iconFor(icon), color: colorOf(color), note, layout: layoutOf(layout) },
        list(parts).length ? () => renderNode(parts) : undefined,
      ),
    ),
  })

  const Group = defineComponent({
    name: 'Group',
    description: 'Row/column/grid layout container inside a Figure.',
    props: z.object({
      parts: z.array(z.union([Area.ref, Chip.ref, Label.ref, Arrow.ref])),
      layout: layoutSchema,
    }),
    component: r(({ parts, layout }, renderNode) =>
      h(DiagramGroup, { layout: layoutOf(layout) ?? 'column' }, () => renderNode(parts ?? [])),
    ),
  })

  const Figure = defineComponent({
    name: 'Figure',
    description:
      'Clean architectural or concept diagram built from Areas, Chips, Labels, Arrows and Groups. Supports hand-drawn ink mode.',
    props: z.object({
      label: z.string(),
      parts: z.array(z.union([Area.ref, Chip.ref, Label.ref, Arrow.ref, Group.ref])),
      layout: layoutSchema,
      caption: z.string().optional(),
    }),
    component: r(({ label = '', parts, layout, caption }, renderNode) =>
      h(Diagram, { label, caption, class: 'rounded-[var(--radius-xl)] bg-bg-subtle p-5 sm:p-6' }, () =>
        h(DiagramGroup, { layout: layoutOf(layout) ?? 'row' }, () => renderNode(parts ?? [])),
      ),
    ),
  })

  const ChartSeries = defineComponent({
    name: 'ChartSeries',
    description: 'One series inside a Chart.',
    props: z.object({
      name: z.string(),
      points: z.array(
        z.object({
          x: z.union([z.number(), z.string()]),
          y: z.number(),
          label: z.string().optional(),
        }),
      ),
      color: colorSchema,
    }),
    component: r(() => null),
  })

  const ChartComp = defineComponent({
    name: 'Chart',
    description: 'Numeric chart (line, bars or points) with labeled axes.',
    props: z.object({
      label: z.string(),
      series: z.array(ChartSeries.ref),
      variant: z.enum(['line', 'bars', 'points']).optional(),
      x: axisSchema,
      y: axisSchema,
      caption: z.string().optional(),
    }),
    component: r(({ label = '', series, variant, x, y, caption }) => {
      const drawn = list(series)
        .map(propsOf)
        .map(({ name = '', points, color }) => ({
          name,
          color: colorOf(color),
          points: list(points)
            .filter((pt) => pt && pt.x != null && Number.isFinite(Number(pt.y)))
            .map((pt) => ({ x: pt.x, y: Number(pt.y), label: pt.label || undefined })),
        }))
        .filter((one) => one.points.length)
      if (!drawn.length) return null
      return h(Chart, {
        label,
        caption,
        series: drawn,
        variant: ['line', 'bars', 'points'].includes(variant) ? variant : 'bars',
        x: axisOf(x),
        y: axisOf(y),
        class: 'not-prose my-4',
      })
    }),
  })

  const DiagramComp = defineComponent({
    name: 'Diagram',
    description: 'Custom inline SVG diagram rendered inside an elastic-ui Diagram frame.',
    props: z.object({
      label: z.string(),
      svg: z.string().describe('Valid inline <svg ...>...</svg> markup'),
      caption: z.string().optional(),
    }),
    component: r(({ label = '', svg = '', caption }, _, streaming) => {
      if (!/<\/svg>\s*$/i.test(svg.trim())) return streaming ? visualPlaceholder(label) : null
      return h(Diagram, { label, caption, class: 'rounded-[var(--radius-xl)] bg-bg-subtle p-4 sm:p-5' }, () =>
        h(DiagramImage, { svg }),
      )
    }),
  })

  const Artifact = defineComponent({
    name: 'Artifact',
    description: 'Self-contained interactive HTML/JS mini-widget inside a sandboxed frame.',
    props: z.object({
      title: z.string(),
      html: z.string().optional().describe('Complete HTML snippet or interactive widget'),
      height: z.number().optional(),
    }),
    component: r(({ title = '', html = '', height }, _, streaming) => {
      if (html && (!streaming || /<\/(html|body|script|div)>\s*$/i.test(html))) {
        return h(SandboxFrame, {
          label: title,
          height: Number(height) > 0 ? Number(height) : 280,
          bare: true,
          html,
          runtime: sandboxRuntime,
        })
      }
      return streaming ? visualPlaceholder(title) : null
    }),
  })

  const components = [
    Heading,
    Text,
    CalloutComp,
    StepsComp,
    StepItem,
    TableComp,
    DescriptionListComp,
    DescriptionItemComp,
    Cards,
    CardComp,
    CodeBlockComp,
    CodeWalkthroughComp,
    WalkthroughStep,
    Figure,
    Group,
    Area,
    Chip,
    Label,
    Arrow,
    ChartComp,
    ChartSeries,
    DiagramComp,
    Artifact,
    WebImage,
  ]

  const blockRefs = [
    Heading.ref,
    Text.ref,
    CalloutComp.ref,
    StepsComp.ref,
    TableComp.ref,
    DescriptionListComp.ref,
    Cards.ref,
    CodeBlockComp.ref,
    CodeWalkthroughComp.ref,
    Figure.ref,
    ChartComp.ref,
    DiagramComp.ref,
    Artifact.ref,
    WebImage.ref,
  ]

  return {
    id: 'elastic',
    label: 'Elastic',
    description: 'Structured diagrams, charts, cards and code blocks built with elastic-ui.',
    components,
    blockRefs,
    promptRules: [
      'Use `Figure` for concept relationships and flows, `Chart` for numeric comparisons, and `Steps` for sequences.',
      'Keep prose minimal: one short sentence or compact list per scene; visuals carry the structure.',
    ],
  }
}
