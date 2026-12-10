/**
 * Private whispers for the speaker in teacher mode, spaced by the `Asiduidad` interval.
 * Rules only: no model calls, so they can run on every gate decision.
 */
import { cadenceProfile } from '../../../server/gate/cadence.js'
import { detectLang, fillerRatio, keywords, words } from '../../../server/text.js'

const COPY = {
  es: {
    fillers: { kind: 'Ritmo', text: () => 'Muchas muletillas en este tramo. Una pausa en silencio suena mejor.' },
    monologue: { kind: 'Pausa', text: (m) => `Llevas ${m} min sin parar. Lanza una pregunta y espera cinco segundos.` },
    topic: { kind: 'Transición', text: (t) => `Cambias de tema. Cierra «${t}» en una frase antes de seguir.` },
    check: { kind: 'Comprobar', text: (t) => `Pide a alguien que explique «${t}» con sus palabras.` },
  },
  en: {
    fillers: { kind: 'Pace', text: () => 'Lots of filler in this stretch. A silent pause sounds better.' },
    monologue: { kind: 'Pause', text: (m) => `${m} min without a break. Ask a question and wait five seconds.` },
    topic: { kind: 'Transition', text: (t) => `New topic. Close “${t}” in one sentence before moving on.` },
    check: { kind: 'Check', text: (t) => `Ask someone to explain “${t}” in their own words.` },
  },
}

/** A silence this long ends a monologue. */
const BREATH_MS = 8000
const MONOLOGUE_MS = 120000

/** The two longest distinctive words stand in for "what we are talking about". */
function topicOf(text) {
  const said = String(text).toLowerCase().match(/\p{L}+/gu) || []
  const wanted = new Set(keywords(text))
  const fold = (w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '')
  const picked = [...new Set(said.filter((w) => wanted.has(fold(w))))].sort((a, b) => b.length - a.length).slice(0, 2)
  return said.filter((w) => picked.includes(w)).filter((w, i, a) => a.indexOf(w) === i).join(' ')
}

export function createCueScheduler({ now = () => Date.now() } = {}) {
  let lastCueAt = null
  let runStartedAt = null
  let lastSpeechAt = null
  let recent = []
  let previousTopic = ''

  return {
    /** Call for every chunk that reaches the board. Returns a cue or null. */
    observe({ text, action, cadence }) {
      const t = now()
      if (lastSpeechAt === null || t - lastSpeechAt > BREATH_MS) runStartedAt = t
      lastSpeechAt = t
      lastCueAt ??= t
      recent = [...recent, text].slice(-4)

      const copy = COPY[detectLang(recent.join(' '))]
      const topic = topicOf(text)
      const closing = previousTopic
      if (topic) previousTopic = topic

      if (t - lastCueAt < cadenceProfile(cadence).cueIntervalMs) return null

      let cue = null
      const joined = recent.join(' ')
      if (words(joined).length >= 20 && fillerRatio(joined) > 0.38) cue = ['fillers']
      else if (t - runStartedAt > MONOLOGUE_MS) cue = ['monologue', Math.round((t - runStartedAt) / 60000)]
      else if (action === 'NEW_SCENE' && closing) cue = ['topic', closing]
      else if (topic) cue = ['check', topic]
      if (!cue) return null

      lastCueAt = t
      const [key, arg] = cue
      return { id: `${key}-${t}`, kind: copy[key].kind, text: copy[key].text(arg) }
    },
    reset() {
      lastCueAt = null
      runStartedAt = null
      lastSpeechAt = null
      recent = []
      previousTopic = ''
    },
  }
}
