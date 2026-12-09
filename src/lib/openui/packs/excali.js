import { defineAsyncComponent, h } from 'vue'
import { z } from 'zod'
import { defineComponent } from '@openuidev/vue-lang'
import { list, makeRenderer, propsOf } from '../shared.js'

const ExcalidrawBoard = defineAsyncComponent(() => import('../../../components/ExcalidrawBoard.vue'))

export function createExcaliPack({ stub = false } = {}) {
  const r = stub ? () => null : makeRenderer

  const SketchNode = defineComponent({
    name: 'SketchNode',
    description: 'One node inside a SketchDiagram.',
    props: z.object({
      id: z.string(),
      label: z.string(),
      sublabel: z.string().optional(),
      kind: z.enum(['box', 'ellipse', 'diamond']).optional(),
    }),
    component: r(() => null),
  })

  const SketchEdge = defineComponent({
    name: 'SketchEdge',
    description: 'Directed arrow between two SketchNodes by id.',
    props: z.object({
      from: z.string(),
      to: z.string(),
      label: z.string().optional(),
    }),
    component: r(() => null),
  })

  const SketchDiagram = defineComponent({
    name: 'SketchDiagram',
    description:
      'Interactive Excalidraw whiteboard sketch built from nodes and edges. Ideal for live flows, architecture, mental models or brainstorming.',
    props: z.object({
      title: z.string(),
      nodes: z.array(SketchNode.ref),
      edges: z.array(SketchEdge.ref).optional(),
      direction: z.enum(['LR', 'TB']).optional(),
      caption: z.string().optional(),
      height: z.number().optional(),
    }),
    component: r(({ title = '', nodes, edges, direction = 'LR', caption, height = 360 }) => {
      const cleanNodes = list(nodes).map(propsOf).filter((n) => n.label || n.id)
      if (!cleanNodes.length) return null
      const cleanEdges = list(edges).map(propsOf)
      return h(ExcalidrawBoard, {
        title,
        nodes: cleanNodes,
        edges: cleanEdges,
        direction: direction === 'TB' ? 'TB' : 'LR',
        caption,
        height: Number(height) > 0 ? Number(height) : 360,
      })
    }),
  })

  const MermaidSketch = defineComponent({
    name: 'MermaidSketch',
    description:
      'Converts Mermaid syntax (flowchart, sequenceDiagram, stateDiagram, classDiagram, timeline) directly into an editable Excalidraw canvas.',
    props: z.object({
      title: z.string(),
      mermaid: z.string().describe('Valid Mermaid diagram definition, e.g. flowchart LR\\nA[Voice] --> B[Board]'),
      caption: z.string().optional(),
      height: z.number().optional(),
    }),
    component: r(({ title = '', mermaid = '', caption, height = 380 }) => {
      if (!mermaid?.trim()) return null
      return h(ExcalidrawBoard, {
        title,
        mermaid,
        caption,
        height: Number(height) > 0 ? Number(height) : 380,
      })
    }),
  })

  const SketchNotes = defineComponent({
    name: 'SketchNotes',
    description: 'Sticky-note board rendered inside Excalidraw from short spoken ideas or brainstorming points.',
    props: z.object({
      title: z.string(),
      points: z.array(z.string()),
      caption: z.string().optional(),
      height: z.number().optional(),
    }),
    component: r(({ title = '', points, caption, height = 320 }) => {
      const clean = list(points).map(String).filter(Boolean)
      if (!clean.length) return null
      return h(ExcalidrawBoard, {
        title,
        notes: clean,
        caption,
        height: Number(height) > 0 ? Number(height) : 320,
      })
    }),
  })

  return {
    id: 'excali',
    label: 'Excali',
    description: 'Real Excalidraw canvases generated live from nodes/edges, Mermaid syntax, or sticky notes.',
    components: [SketchDiagram, SketchNode, SketchEdge, MermaidSketch, SketchNotes],
    blockRefs: [SketchDiagram.ref, MermaidSketch.ref, SketchNotes.ref],
    promptRules: [
      'When using the Excali pack, prefer `SketchDiagram` or `MermaidSketch` to draw concepts on a real Excalidraw canvas instead of long text.',
      'Keep node labels concise (1-4 words) so Excalidraw boxes stay clean and scannable.',
    ],
  }
}
