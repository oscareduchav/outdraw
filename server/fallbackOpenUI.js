/**
 * Zero-config fallback OpenUI Lang generator when no external LLM_API_KEY is configured.
 * Produces real, valid OpenUI Lang matching every active pack (elastic, excali, genz),
 * mode (visualizer vs teacher), depth, and the spoken topic, in Spanish or English.
 */
import { genzBlocks } from './fallbackGenz.js'
import { detectLang, looksUnfinished } from './text.js'

function esc(str = '') {
  return String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n+/g, ' ').trim()
}

function shortTopic(text = '', lang = 'es') {
  const clean = String(text).replace(/[¿?¡!.,;:"]+/g, ' ').trim()
  const words = clean.split(/\s+/).filter(Boolean).slice(0, 7)
  // A title cut at "...un agente de" reads broken, so drop trailing connectors.
  while (words.length > 2 && looksUnfinished(words.join(' '))) words.pop()
  return words.length ? words.join(' ') : lang === 'es' ? 'Idea en directo' : 'Live idea'
}

const COPY = {
  es: {
    compare: 'Comparativa de respuesta en vivo',
    model: 'Modelo',
    fast: 'Rápido (8B)',
    big: 'Grande',
    latency: 'Latencia',
    agentTitle: 'Bucle de agente y memoria',
    agentTech: 'Estado + tools en bucle',
    agentSimple: 'Cómo actúa un agente',
    agent: 'Agente',
    perceive: 'Percibe',
    decide: 'Decide',
    act: 'Actúa',
    runs: 'ejecuta',
    env: 'Entorno',
    memory: 'Memoria',
    human: 'Control humano',
    said: 'Lo que se ha dicho',
    next: 'Siguiente paso',
    nextText: 'Un ejemplo concreto que lo haga visible.',
    check: 'Comprobar',
    checkText: '¿Qué parte quedaría sin explicar si paramos aquí?',
    photo: 'Referencia visual',
    sketchHint: 'Toca Editar boceto si quieres mover cajas',
    sketch: 'Esquema editable en Excalidraw',
    cycle: 'Ciclo del agente',
    teacherTitle: 'Pista de profe',
    teacher: 'Pregunta para comprobar si quedó claro: ¿qué pasaría aquí si quitamos una de las piezas?',
    voice: 'Gente en llamada',
    bot: 'Bot de voz',
    queue: 'Cola de turnos',
    board: 'Pizarra',
  },
  en: {
    compare: 'Response time, side by side',
    model: 'Model',
    fast: 'Fast (8B)',
    big: 'Large',
    latency: 'Latency',
    agentTitle: 'Agent loop and memory',
    agentTech: 'State + tools in a loop',
    agentSimple: 'How an agent acts',
    agent: 'Agent',
    perceive: 'Perceive',
    decide: 'Decide',
    act: 'Act',
    runs: 'runs',
    env: 'Environment',
    memory: 'Memory',
    human: 'Human check',
    said: 'What was said',
    next: 'Next step',
    nextText: 'One concrete example that makes it visible.',
    check: 'Check',
    checkText: 'What would still be unclear if we stopped here?',
    photo: 'Visual reference',
    sketchHint: 'Use Edit sketch to move the boxes',
    sketch: 'Editable Excalidraw sketch',
    cycle: 'Agent cycle',
    teacherTitle: 'Teacher cue',
    teacher: 'Quick check: what would happen here if we removed one of the pieces?',
    voice: 'People on call',
    bot: 'Voice bot',
    queue: 'Turn queue',
    board: 'Board',
  },
}

export function generateFallbackOpenUI({
  text = '',
  mode = 'visualizer',
  packs = ['elastic'],
  depth = 'simple',
  memeId = '',
} = {}) {
  const low = text.toLowerCase()
  const lang = detectLang(text)
  const t = COPY[lang]
  const topic = esc(shortTopic(text, lang))
  const lines = []
  const refs = []

  const hasElastic = packs.includes('elastic')
  const hasExcali = packs.includes('excali')
  const hasGenz = packs.includes('genz')

  // Detect rough conversational intent so demos feel alive and specific.
  const isAgent = /agente|agent|percibe|perceive|decide|bucle|loop|memoria|memory|autonom/.test(low)
  const isDiscordBot = /discord|bot|llamada|call|turno|spam|cola|queue|producci|viernes|friday|deploy/.test(low)
  const isCompare = /contra|\bvs\b|versus|mejor|better|lento|slow|rápid|fast|400\s?ms|latenc|compar/.test(low)

  if (hasElastic) {
    refs.push('h1')
    lines.push(`h1 = Heading("${topic}", 2)`)

    if (isCompare) {
      refs.push('ch1')
      lines.push(`ch1 = Chart("${t.compare}", [cs1], "bars", {title: "${t.model}"}, {title: "ms", unit: "ms"})`)
      lines.push(
        `cs1 = ChartSeries("${t.latency}", [{x: "${t.fast}", y: 400, label: "400 ms"}, {x: "${t.big}", y: 4000, label: "4 s"}], "blue")`,
      )
    } else if (isAgent) {
      refs.push('fig1')
      lines.push(`fig1 = Figure("${t.agentTitle}", [a1, arr1, a2], "row", "${depth === 'technical' ? t.agentTech : t.agentSimple}")`)
      lines.push(`a1 = Area("${t.agent}", [c1, c2], "blue", "brain")`)
      lines.push(`c1 = Chip("${t.perceive}", "cyan", "eye")`)
      lines.push(`c2 = Chip("${t.decide}", "violet", "cpu")`)
      lines.push(`arr1 = Arrow("${t.runs}", true)`)
      lines.push(`a2 = Area("${t.env}", [c3, c4], "green", "wrench")`)
      lines.push(`c3 = Chip("${t.memory}", "amber", "database")`)
      lines.push(`c4 = Chip("${t.human}", "grey", "shield")`)
    } else {
      refs.push('st1')
      lines.push(`st1 = Steps([s1, s2, s3])`)
      lines.push(`s1 = StepItem("${t.said}", "${esc(text.slice(0, 110))}")`)
      lines.push(`s2 = StepItem("${t.next}", "${t.nextText}")`)
      lines.push(`s3 = StepItem("${t.check}", "${t.checkText}")`)
    }

    const wantsPhoto = /foto|photo|imagen|image|mapa|\bmap\b|ejemplo real|retrato|portrait|turing|edificio|planeta|planet/.test(low)
    if (wantsPhoto) {
      refs.push('img1')
      lines.push(`img1 = WebImage("${topic}", null, "${topic}", "${t.photo}", null, null, "editorial")`)
    }
  }

  if (hasExcali) {
    refs.push('sk1')
    if (isDiscordBot) {
      lines.push(
        `sk1 = MermaidSketch("${topic}", "flowchart LR\\nVoz[${t.voice}] --> Bot[${t.bot}]\\nBot --> Cola[${t.queue}]\\nCola --> Pizarra[${t.board}]", "${t.sketch}", 340)`,
      )
    } else if (isAgent) {
      lines.push(`sk1 = SketchDiagram("${t.cycle}", [sn1, sn2, sn3], [se1, se2, se3], "LR", "${t.sketchHint}", 340)`)
      lines.push(`sn1 = SketchNode("p", "${t.perceive}", null, "ellipse")`)
      lines.push(`sn2 = SketchNode("d", "${t.decide}", "LLM + ${t.memory.toLowerCase()}", "box")`)
      lines.push(`sn3 = SketchNode("a", "${t.act}", "tool", "diamond")`)
      lines.push(`se1 = SketchEdge("p", "d")`)
      lines.push(`se2 = SketchEdge("d", "a")`)
      lines.push(`se3 = SketchEdge("a", "p", "↺")`)
    } else {
      lines.push(`sk1 = SketchNotes("${topic}", ["${esc(text.slice(0, 68))}", "${t.next}", "${t.check}"], "${t.sketch}", 310)`)
    }
  }

  if (hasGenz) {
    const genz = genzBlocks({ text, lang, memeId })
    refs.push(...genz.refs)
    lines.push(...genz.lines)
  }

  if (mode === 'teacher') {
    // The cue has to come from a pack that is actually loaded.
    refs.push('tc1')
    if (hasElastic) lines.push(`tc1 = Callout("tip", "${t.teacher}", "${t.teacherTitle}")`)
    else if (hasGenz) lines.push(`tc1 = RetroDialog("${t.teacherTitle.toLowerCase()}", "${t.teacher.toLowerCase()}", "alert")`)
    else lines.push(`tc1 = SketchNotes("${t.teacherTitle}", ["${t.checkText}"], null, 240)`)
  }

  return `root = Board([${refs.join(', ')}])\n${lines.join('\n')}`
}
