import { h } from 'vue'
import { z } from 'zod'
import { createLibrary, createParser, defineComponent } from '@openuidev/vue-lang'
import { createElasticPack } from './elastic.js'
import { createExcaliPack } from './excali.js'
import { createGenzPack } from './genz.js'
import { makeRenderer } from '../shared.js'

export const BOARD_ROOT = 'Board'

const packCache = new Map()

function buildPacksMap({ stub = false } = {}) {
  return {
    elastic: createElasticPack({ stub }),
    excali: createExcaliPack({ stub }),
    genz: createGenzPack({ stub }),
  }
}

export function normalizePackIds(packIds) {
  const valid = ['elastic', 'excali', 'genz']
  const selected = Array.isArray(packIds) ? valid.filter((id) => packIds.includes(id)) : ['elastic']
  return selected.length ? selected : ['elastic']
}

function dedupeByName(items) {
  const seen = new Set()
  const out = []
  for (const item of items) {
    const key = item.name || item.ref?.name || JSON.stringify(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

function dedupeBlockRefs(activePacks) {
  const seen = new Set()
  const refs = []
  for (const pack of activePacks) {
    pack.components.forEach((comp) => {
      if (pack.blockRefs.includes(comp.ref) && !seen.has(comp.name)) {
        seen.add(comp.name)
        refs.push(comp.ref)
      }
    })
  }
  return refs
}

/**
 * Memoized multi-pack OpenUI library builder.
 * Deduplicates shared components (such as WebImage) across packs and caches each combination.
 */
export function getBoardLibrary(packIds = ['elastic'], { stub = false } = {}) {
  const ids = normalizePackIds(packIds)
  const key = `${stub ? 'stub' : 'ui'}:${ids.join('+')}`
  if (packCache.has(key)) return packCache.get(key)

  const registry = buildPacksMap({ stub })
  const activePacks = ids.map((id) => registry[id])
  const allBlockRefs = dedupeBlockRefs(activePacks)
  const allComponents = dedupeByName(activePacks.flatMap((p) => p.components))

  const Block = allBlockRefs.length === 1 ? allBlockRefs[0] : z.union(allBlockRefs)
  const BoardComp = defineComponent({
    name: BOARD_ROOT,
    description:
      'Root container of the live Outdraw board. Holds 1 to 4 focused visual blocks for the current moment.',
    props: z.object({ blocks: z.array(Block) }),
    component: stub
      ? () => null
      : makeRenderer(({ blocks }, renderNode) => h('div', { class: 'flex flex-col gap-5' }, renderNode(blocks ?? []))),
  })

  const library = createLibrary({
    root: BOARD_ROOT,
    components: [BoardComp, ...allComponents],
  })

  const promptRules = [...new Set(activePacks.flatMap((p) => p.promptRules))]
  const schema = library.toJSONSchema()
  const parser = createParser(schema, BOARD_ROOT)

  const bundle = {
    ids,
    library,
    schema,
    parser,
    promptRules,
    canRender(source) {
      if (!source?.trim()) return false
      try {
        const res = parser.parse(source)
        return res?.root?.typeName === BOARD_ROOT
      } catch {
        return false
      }
    },
  }

  packCache.set(key, bundle)
  return bundle
}
