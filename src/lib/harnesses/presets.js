/**
 * Orthogonal axes that configure Outdraw without locking it to a single venue.
 */

export function normalizePackIds(packIds) {
  const valid = ['elastic', 'excali', 'genz']
  const selected = Array.isArray(packIds) ? valid.filter((id) => packIds.includes(id)) : ['elastic']
  return selected.length ? selected : ['elastic']
}

export const MODES = [
  {
    id: 'visualizer',
    label: 'Visualizador',
    hint: 'Solo plasma lo que dices en tiempo real sin interrumpir.',
  },
  {
    id: 'teacher',
    label: 'Profe',
    hint: 'Acompaña explicando, detecta lagunas y propone preguntas o pistas al margen.',
  },
]

export const PACKS = [
  {
    id: 'elastic',
    label: 'Elastic',
    hint: 'Diagramas limpios, figuras ink, gráficas y pasos.',
  },
  {
    id: 'excali',
    label: 'Excalidraw',
    hint: 'Pizarra Excalidraw viva con nodos, Mermaid y notas.',
  },
  {
    id: 'genz',
    label: 'Gen-Z / Memes',
    hint: 'Memes, imágenes de internet, hot takes y reacciones.',
  },
]

export const LAYOUTS = [
  { id: 'centered', label: 'Centrado', hint: 'Un bloque protagonista por pantalla (estilo rutas de Kolmi).' },
  { id: 'canvas', label: 'Canvas', hint: 'Muro espacial con múltiples piezas visibles a la vez.' },
]

export const CADENCES = [
  { id: 'low', label: 'Baja', hint: 'Solo cuando cambia de tema o hace falta.' },
  { id: 'medium', label: 'Media', hint: 'Cada idea principal o turno claro.' },
  { id: 'live', label: 'Continua', hint: 'Actualiza con cada frase significativa.' },
]

export const DEPTHS = [
  { id: 'simple', label: 'Simple', hint: 'Intuición visual rápida, sin tecnicismos de más.' },
  { id: 'technical', label: 'Técnico', hint: 'Arquitectura, métricas, código y precisión.' },
]

export const HARNESSES = [
  { id: 'mic', label: 'Micro / Clase', hint: 'Voz en directo o guion de clase.' },
  { id: 'call', label: 'Llamada en navegador', hint: 'Escucha la pestaña de la llamada y tu micro.' },
  { id: 'discord', label: 'Discord', hint: 'Llamada con amigos / Activity / bot de voz.' },
  { id: 'pitch', label: 'Presentación', hint: 'Charla en directo sin diapositivas fijas.' },
]

export function buildContextualGuidance({ mode, packs, cadence, depth, harness }) {
  const modeRule =
    mode === 'teacher'
      ? 'Act as an embedded teacher companion: highlight gaps or misconceptions gently via a Callout or TeacherCue at the end, suggest one short check-in question when helpful, and clarify with concrete examples.'
      : 'Act purely as a visualiser: turn what the speakers just said into clear visual structures without lecturing, interrupting, or correcting them.'

  const cadenceRule =
    cadence === 'low'
      ? 'Keep output terse: update only the core structure (1-2 high-signal components max).'
      : cadence === 'live'
        ? 'React fluidly to the latest spoken phrase with immediate visual updates (2-4 compact components).'
        : 'Synthesize each complete idea into 1-3 focused visual blocks.'

  const depthRule =
    depth === 'technical'
      ? 'Use precise technical terminology, real trade-offs, code walkthroughs or numeric charts when justified.'
      : 'Prioritize clarity and visual intuition over jargon; define new ideas in plain words.'

  const harnessRule =
    harness === 'discord' || harness === 'call'
      ? 'Context is a live Discord call with friends: keep pacing snappy, social, visually reactive, and never produce walls of text.'
      : harness === 'pitch'
        ? 'Context is a live hackathon presentation: build high-impact hero scenes that explain the argument at a glance behind the speaker.'
        : 'Context is a live class or study explanation: structure concepts progressively so listeners grasp how parts connect.'

  return [modeRule, cadenceRule, depthRule, harnessRule, `Active packs: ${packs.join(', ')}`].join('\n')
}
