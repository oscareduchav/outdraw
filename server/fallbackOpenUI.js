/**
 * Zero-config fallback OpenUI Lang generator when no external LLM_API_KEY is configured.
 * Produces real, valid OpenUI Lang matching every active pack (elastic, excali, genz),
 * mode (visualizer vs teacher), depth, and live spoken topic.
 */

function esc(str = '') {
  return String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n+/g, ' ').trim()
}

function shortTopic(text = '') {
  const clean = String(text).replace(/[¿?¡!.,;:]+/g, ' ').trim()
  const words = clean.split(/\s+/).filter(Boolean).slice(0, 7)
  return words.length ? words.join(' ') : 'Idea en directo'
}

export function generateFallbackOpenUI({
  text = '',
  mode = 'visualizer',
  packs = ['elastic'],
  depth = 'simple',
  harness = 'mic',
} = {}) {
  const low = text.toLowerCase()
  const topic = esc(shortTopic(text))
  const lines = []
  const refs = []

  const hasElastic = packs.includes('elastic')
  const hasExcali = packs.includes('excali')
  const hasGenz = packs.includes('genz')

  // Detect rough conversational intent so demos feel alive and specific.
  const isAgent = /agente|percibe|decide|bucle|memoria|autonom/.test(low)
  const isDiscordBot = /discord|bot|llamada|turno|spam|cola|producci|viernes|deploy/.test(low)
  const isCompare = /contra|vs|mejor|lento|rápid|400ms|latencia|compar/.test(low)

  if (hasElastic) {
    refs.push('h1')
    lines.push(`h1 = Heading("${topic}", 2)`)

    if (isCompare) {
      refs.push('ch1')
      lines.push(
        `ch1 = Chart("Comparativa de respuesta en vivo", [cs1], "bars", {title: "Modelo"}, {title: "ms", unit: "ms"}, "Contexto actual")`,
      )
      lines.push(
        `cs1 = ChartSeries("Latencia", [{x: "Rápido (8B)", y: 400, label: "400 ms"}, {x: "Grande", y: 4000, label: "4 s"}], "blue")`,
      )
    } else if (isAgent) {
      refs.push('fig1')
      lines.push(`fig1 = Figure("Bucle de agente y memoria", [a1, arr1, a2], "row", "${depth === 'technical' ? 'Estado + tools en bucle' : 'Cómo actúa un agente'}")`)
      lines.push(`a1 = Area("Agente", [c1, c2], "blue", "brain")`)
      lines.push(`c1 = Chip("Percibe", "cyan", "eye")`)
      lines.push(`c2 = Chip("Decide", "violet", "cpu")`)
      lines.push(`arr1 = Arrow("ejecuta", true)`)
      lines.push(`a2 = Area("Entorno", [c3, c4], "green", "wrench")`)
      lines.push(`c3 = Chip("Memoria", "amber", "database")`)
      lines.push(`c4 = Chip("Control humano", "grey", "shield")`)
    } else {
      refs.push('st1')
      lines.push(`st1 = Steps([s1, s2, s3])`)
      lines.push(`s1 = StepItem("Entrada (${esc(harness)})", "${esc(text.slice(0, 110))}")`)
      lines.push(`s2 = StepItem("Estructura visual", "Piezas OpenUI generadas sin pasar por un chat.")`)
      lines.push(`s3 = StepItem("Ajuste vivo", "Modo ${mode === 'teacher' ? 'profe activo' : 'visualizador limpio'}.")`)
    }

    if (!hasGenz && !hasExcali) {
      refs.push('img1')
      const q = isAgent ? 'artificial intelligence neural network diagram' : isDiscordBot ? 'audio waveform studio' : topic
      lines.push(`img1 = WebImage("${esc(q)}", undefined, "${topic}", "Referencia visual en directo", "WEB", undefined, "editorial")`)
    }
  }

  if (hasExcali) {
    refs.push('sk1')
    if (isDiscordBot) {
      lines.push(
        `sk1 = MermaidSketch("${topic}", "flowchart LR\\nVoz[Gente en llamada] --> Bot[Bot de voz]\\nBot --> Cola[Cola de turnos]\\nCola --> Pizarra[Outdraw UI]", "Esquema editable en Excalidraw", 340)`,
      )
    } else if (isAgent) {
      lines.push(
        `sk1 = SketchDiagram("Ciclo del agente", [sn1, sn2, sn3], [se1, se2, se3], "LR", "Toca Editar boceto si quieres mover cajas", 340)`,
      )
      lines.push(`sn1 = SketchNode("p", "Percibe", "micro / estado", "ellipse")`)
      lines.push(`sn2 = SketchNode("d", "Decide", "LLM + memoria", "box")`)
      lines.push(`sn3 = SketchNode("a", "Actúa", "pizarra / tool", "diamond")`)
      lines.push(`se1 = SketchEdge("p", "d", "texto")`)
      lines.push(`se2 = SketchEdge("d", "a", "acción")`)
      lines.push(`se3 = SketchEdge("a", "p", "bucle")`)
    } else {
      lines.push(
        `sk1 = SketchNotes("${topic}", ["${esc(text.slice(0, 68))}", "Pack Excalidraw vivo", "Harness: ${esc(harness)}"], "Lienzo bocetado automático", 310)`,
      )
    }
  }

  if (hasGenz) {
    if (isDiscordBot || /suicidio|viernes|deploy|pillado|caos/.test(low)) {
      refs.push('m1', 'p1')
      lines.push(
        `m1 = MemeCard("Deploy un viernes a las 23:00", "trap-card", "97984", "disaster girl", undefined, "CONFIAMOS EN QUE NO ROMPA", "PROD EN LLAMAS", undefined, "TRAP CARD", "Actívala cuando alguien diga 'es un cambio de 2 líneas'.")`,
      )
      lines.push(
        `p1 = HotTakePoll("¿Desplegamos ahora mismo o lo dejamos para el lunes?", "CALL POLL", [{id: "ship", label: "A producción sin miedo", votes: 3}, {id: "wait", label: "Mejor mañana con café", votes: 5}, {id: "rollback", label: "Rollback listo", votes: 2}])`,
      )
    } else {
      refs.push('m1', 'v1')
      lines.push(
        `m1 = MemeCard("${topic}", "two-panel", "181913649", "drake hotline bling", undefined, undefined, undefined, ["Leer un muro de texto en chat", "Ver la pizarra construirse mientras hablas"], "REAL", "OpenUI + contexto vivo")`,
      )
      lines.push(
        `v1 = VibeCheck("COMPRENSIÓN EN VIVO", ${mode === 'teacher' ? 78 : 92}, "${mode === 'teacher' ? 'pilas puestas' : 'locked in'}", "perdido", "clarísimo", ["${esc(harness)}", "${esc(depth)}"])`,
      )
    }

    if (!refs.includes('img1')) {
      refs.push('rb1')
      lines.push(
        `rb1 = ReactionBurst("EN DIRECTO", [{label: "NO CHAT", shape: "pill", color: "yellow", tiltDeg: -4}, {label: "LIVE", shape: "tape", color: "pink", tiltDeg: 3}], "Generado al vuelo desde lo que acabas de decir")`,
      )
    }
  }

  if (mode === 'teacher') {
    refs.push('tc1')
    lines.push(
      `tc1 = Callout("tip", "Pregunta para comprobar si quedó claro: ¿qué pasaría aquí si quitamos el control humano o falla la fuente de entrada?", "Pista de profe")`,
    )
  }

  return `root = Board([${refs.join(', ')}])\n${lines.join('\n')}`
}
