/**
 * Offline `genz` blocks (no LLM key): picks one format from what was just said and fills it
 * with deadpan copy in the speaker's language. See server/genzVoice.js for the register.
 */
import { getTemplate, lexicalScores } from './memes.js'
import { fold, keywords, words } from './text.js'

const str = (v) => JSON.stringify(String(v))
const arr = (values) => `[${values.map(str).join(', ')}]`
const obj = (o) =>
  `{${Object.entries(o)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? arr(v) : typeof v === 'number' ? v : str(v)}`)
    .join(', ')}}`
const objs = (list) => `[${list.map(obj).join(', ')}]`

/** The speaker's own words, lowercased and cut at a word boundary. */
export function quote(text, max = 7) {
  const parts = String(text).toLowerCase().replace(/[¿?¡!"“”«».,;:]+/g, ' ').trim().split(/\s+/)
  return parts.slice(0, max).join(' ') + (parts.length > max ? '…' : '')
}

function meme(id, lang) {
  const t = getTemplate(id)
  return `MemeCard(${str(id)}, ${arr(t.example[lang])})`
}

const FORMATS = {
  bingo: ({ lang }) => [
    lang === 'es'
      ? `BingoCard("bingo de clase", ${arr(['"esto entra en el examen"', 'piden las diapos', 'no se oye al fondo', '"¿se ve mi pantalla?"', 'silencio de 40 segundos', '"como vimos ayer"', 'el proyector, otra vez', '"una última cosa"', 'pregunta a falta de un minuto'])})`
      : `BingoCard("lecture bingo", ${arr(['"this will be on the exam"', 'someone asks for the slides', '"can you see my screen?"', 'you\'re on mute', '40 seconds of silence', '"as we saw last week"', 'projector, again', '"one last thing"', 'question with one minute left'])})`,
  ],
  deploy: ({ lang }) => [
    meme('delaware-deploy', lang),
    lang === 'es'
      ? `HotTakePoll("¿desplegamos hoy?", ${objs([{ id: 'ship', label: 'sí, qué puede pasar', votes: 3 }, { id: 'monday', label: 'el lunes, como personas', votes: 5 }, { id: 'someone', label: 'que lo haga otro', votes: 4 }])})`
      : `HotTakePoll("are we shipping today?", ${objs([{ id: 'ship', label: 'yes, what could happen', votes: 3 }, { id: 'monday', label: 'monday, like adults', votes: 5 }, { id: 'someone', label: 'someone else can press it', votes: 4 }])})`,
  ],
  thread: ({ lang, text }) => [
    lang === 'es'
      ? `DmThreadCard(${objs([{ from: 'tú', text: quote(text, 9) }, { from: 'el bot', text: 'os he oído a los tres a la vez' }, { from: 'tú', text: 'vale, y?' }, { from: 'el bot', text: 'y he elegido no contestar' }])}, null, "visto 23:14")`
      : `DmThreadCard(${objs([{ from: 'you', text: quote(text, 9) }, { from: 'the bot', text: 'i heard all three of you at once' }, { from: 'you', text: 'ok and' }, { from: 'the bot', text: 'and i chose silence' }])}, null, "seen 11:14 pm")`,
  ],
  tiers: ({ lang }) => [
    lang === 'es'
      ? `TierList("según lo que tarda", [{tier: "S", items: ["contesta antes de que acabes"]}, {tier: "B", items: ["bien, pero tarde"]}, {tier: "D", items: ["\\"déjame pensarlo\\""]}, {tier: "F", items: ["spinner infinito"]}])`
      : `TierList("ranked by waiting time", [{tier: "S", items: ["answers before you finish"]}, {tier: "B", items: ["right, but late"]}, {tier: "D", items: ["\\"let me think about it\\""]}, {tier: "F", items: ["the infinite spinner"]}])`,
  ],
  matrix: ({ lang }) => [
    lang === 'es'
      ? `AlignmentMatrix("dónde cae tu solución", ["rápida", "lenta"], ["funciona", "no funciona"], [{label: "el sueño", items: ["nadie la ha visto"]}, {label: "lo normal", items: ["funciona, mañana"]}, {label: "la demo", items: ["falla al instante"]}, {label: "legacy", items: ["falla con calma"]}])`
      : `AlignmentMatrix("where your fix lands", ["fast", "slow"], ["works", "doesn't"], [{label: "the dream", items: ["never observed"]}, {label: "normal", items: ["works, tomorrow"]}, {label: "the demo", items: ["fails instantly"]}, {label: "legacy", items: ["fails calmly"]}])`,
  ],
  iceberg: ({ lang, text }) => {
    const k = topicWords(text).slice(0, 3)
    const top = k.length ? k : [lang === 'es' ? 'la idea' : 'the idea']
    return [
      lang === 'es'
        ? `IcebergChart("iceberg: ${quoteSafe(text, 4)}", [{label: "lo que se cuenta", items: ${arr(top)}}, {label: "lo que se descubre luego", items: ["los casos raros", "la documentación desactualizada"]}, {label: "lo que nadie dice", items: ["funciona y no se sabe por qué"]}])`
        : `IcebergChart("iceberg: ${quoteSafe(text, 4)}", [{label: "what gets explained", items: ${arr(top)}}, {label: "what you find later", items: ["edge cases", "docs from three versions ago"]}, {label: "what nobody says", items: ["it works and nobody knows why"]}])`,
    ]
  },
  receipt: ({ lang, text }) => {
    const k = topicWords(text).slice(0, 3)
    const items = (k.length ? k : [lang === 'es' ? 'la charla' : 'the talk']).map((label, i) => ({ label, value: `x${i + 1}` }))
    return [
      lang === 'es'
        ? `ThermalReceipt("ticket de la sesión", ${objs([...items, { label: '"es muy fácil"', value: 'x4' }])}, {label: "entendido", value: "más o menos"}, "no se admiten devoluciones")`
        : `ThermalReceipt("session receipt", ${objs([...items, { label: '"it\'s pretty simple"', value: 'x4' }])}, {label: "understood", value: "roughly"}, "no refunds")`,
    ]
  },
  starter: ({ lang, text }) => {
    const k = topicWords(text).slice(0, 2)
    const first = k[0] || (lang === 'es' ? 'este tema' : 'this topic')
    return [
      lang === 'es'
        ? `StarterPack(${str(`starter pack: ${first}`)}, ${objs([{ label: first, note: 'obviamente' }, { label: '14 pestañas abiertas', note: 'ninguna leída' }, { label: 'café frío' }, { label: k[1] || 'una libreta', note: 'sin estrenar' }])})`
        : `StarterPack(${str(`starter pack: ${first}`)}, ${objs([{ label: first, note: 'obviously' }, { label: '14 open tabs', note: 'none read' }, { label: 'cold coffee' }, { label: k[1] || 'a notebook', note: 'still blank' }])})`,
    ]
  },
  dialog: ({ lang, text }) => [
    lang === 'es'
      ? `RetroDialog("aviso", ${str(`has dicho "${quote(text, 6)}". ¿seguro?`)}, "confirm", ["no", "sí, claro"])`
      : `RetroDialog("warning", ${str(`you said "${quote(text, 6)}". are you sure?`)}, "confirm", ["no", "yes, obviously"])`,
  ],
  study: ({ lang }) => [
    meme('wanderer-syllabus', lang),
    lang === 'es'
      ? `VibeCheck("de cara al examen", 31, "se está negociando", "perdidos", "con apuntes")`
      : `VibeCheck("exam readiness", 31, "in negotiations", "lost", "has notes")`,
  ],
}

// Words from the request itself ("give me a recap of...") are not what the talk was about.
const REQUEST_WORDS = new Set(
  'give recap summary summarize covered cover show make put let look talk typical student about under hood resumen hazme haz resume llevamos vamos ver pon ponlo ensena dime tipico estudiante dentro'.split(' '),
)
// keywords() is accent-folded for matching; give the words back the way they were said.
function topicWords(text) {
  const wanted = new Set(keywords(text).filter((w) => !REQUEST_WORDS.has(w)))
  const said = String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
  return [...new Set(said.filter((w) => wanted.has(fold(w))))]
}

function quoteSafe(text, max) {
  return quote(text, max).replace(/["\\]/g, '')
}

// First match wins, so explicit format requests sit above topic guesses.
const INTENTS = [
  ['bingo', /\bbingo\b/],
  ['receipt', /\b(ticket|recibo|factura|receipt|resumen|recap|to sum up|en resumen)\b/],
  ['iceberg', /\b(iceberg|por dentro|under the hood|en el fondo|capas|layers)\b/],
  ['starter', /\b(starter ?pack|kit basico|el tipico|the typical|todo el mundo|everybody)\b/],
  ['matrix', /\b(matriz|matrix|cuadrante|quadrant|alignment|dos ejes|two axes)\b/],
  ['deploy', /\b(deploy\w*|despleg\w*|viernes|friday|produccion|production)\b/],
  ['thread', /\b(bot|chat|dm|whatsapp|mensaje\w*|message\w*|llamada|a la vez|at once|turnos)\b/],
  ['tiers', /\b(tier ?list|ranking|compar\w*|contra|versus|vs|mejor que|better than|peor|worse|latencia|latency)\b/],
  ['study', /\b(examen|exam|temario|syllabus|estudi\w*|study\w*|deberes|homework)\b/],
  ['dialog', /\b(ojo|cuidado|careful|warning|peligro|cuidadito|error|se ha roto|broke|crash\w*|seguro)\b/],
]

export function pickFormat(text) {
  const t = fold(text)
  return INTENTS.find(([, re]) => re.test(t))?.[0] || null
}

/** Returns OpenUI statements for at most two genz blocks. */
export function genzBlocks({ text = '', lang = 'es', memeId = '' } = {}) {
  const format = pickFormat(text)
  const calls = format ? FORMATS[format]({ lang, text }) : []

  if (!format) {
    const picked = getTemplate(memeId)
    const best = picked ? null : lexicalScores(text).sort((a, b) => b.score - a.score)[0]
    // One shared stem is coincidence; a whole keyword or two stems is a match.
    const template = picked || (best.score >= 2 ? best.template : getTemplate('tabby-stare'))
    // One-box memes quote the speaker back at them, which is always on topic. Multi-box ones
    // need a joke per box, so offline they use the bank's own example.
    calls.push(
      template.slots.length === 1 && words(text).length
        ? `MemeCard(${str(template.id)}, ${arr([`"${quote(text, 8)}"`])})`
        : meme(template.id, lang),
    )
    calls.push(
      lang === 'es'
        ? `ReactionBurst("ya.", ["tiene sentido", "no me lo creo", "repite"])`
        : `ReactionBurst("right.", ["makes sense", "citation needed", "say it again"])`,
    )
  }

  const refs = calls.map((_, i) => `gz${i + 1}`)
  return { refs, lines: calls.map((call, i) => `${refs[i]} = ${call}`) }
}
