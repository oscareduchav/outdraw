import { h } from 'vue'
import { z } from 'zod'
import { defineComponent } from '@openuidev/vue-lang'
import WebImageCard from '../../../components/WebImageCard.vue'
import { COLORS } from '../colors.js'
import { makeRenderer } from '../shared.js'

/**
 * Shared internet image component usable across every Outdraw pack.
 * Resolves `query` via /api/image-search when `src` is omitted or fails.
 */
export function createWebImageComponent({ stub = false } = {}) {
  const r = stub ? () => null : makeRenderer
  return defineComponent({
    name: 'WebImage',
    description:
      'Displays a real internet image fetched by query (or explicit src URL) with clean framing and source attribution. Use whenever a real photo, diagram reference, historical image or meme/pop-culture picture makes the board clearer.',
    props: z.object({
      query: z.string().describe('Concise English or Spanish image search query'),
      src: z.string().optional(),
      alt: z.string(),
      caption: z.string().optional(),
      badge: z.string().optional(),
      credit: z.string().optional(),
      frame: z.enum(['editorial', 'sticker', 'polaroid', 'inline-pill']).optional(),
      accent: z.enum(COLORS).optional(),
    }),
    component: r(({ query = '', src = '', alt = '', caption = '', badge = '', credit = '', frame = 'editorial', accent = '' }) => {
      if (!query && !src) return null
      return h(WebImageCard, { query, src, alt, caption, badge, credit, frame, accent })
    }),
  })
}
