/**
 * Bilingual (ES + EN) transcript heuristics shared by the gate, the meme matcher and the
 * offline fallback generator. Speech-to-text output is noisy, so every rule here works on
 * accent-folded lowercase words and tolerates missing punctuation.
 */

export function fold(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

export function words(text = '') {
  return fold(text).match(/[a-z0-9]+(?:'[a-z]+)?/g) || []
}

const ES_HINTS = new Set(
  'que de la el en y los las un una por con para como pero esto eso esta este hay tiene porque cuando vale tambien mas muy nos se lo del al es son vamos hoy ahora entonces pues yo tu si no ya'.split(' '),
)
const EN_HINTS = new Set(
  'the and of to is are was we you it that this with for on be have has not but so what when then just like our your they their my im its can will would should about now today'.split(' '),
)

export function detectLang(text = '', fallback = 'es') {
  const raw = String(text)
  let es = /[ñ¿¡áéíóú]/i.test(raw) ? 2 : 0
  let en = 0
  for (const w of words(raw)) {
    if (ES_HINTS.has(w)) es += 1
    if (EN_HINTS.has(w)) en += 1
  }
  if (es === en) return fallback
  return es > en ? 'es' : 'en'
}

// Hesitations are never content. Multi-word discourse markers are removed as phrases first.
const FILLER_PHRASES = [
  'o sea', 'es decir', 'a ver', 'sabes lo que te digo', 'por asi decirlo', 'como se dice', 'no se como decirlo',
  'you know', 'i mean', 'kind of', 'sort of', 'let me see', 'let me think', 'how do i say',
]
const FILLER_WORDS = new Set(
  'eh em ehm mm mmm hmm ah uh uhm um erm este pues bueno vale okay ok like literal literalmente tipo osea aja ya si yeah yep right well basically actually so anyway entonces nada venga'.split(' '),
)

export function contentWords(text = '') {
  let t = ` ${words(text).join(' ')} `
  for (const phrase of FILLER_PHRASES) t = t.split(` ${phrase} `).join(' ')
  return t.trim().split(/\s+/).filter((w) => w && !FILLER_WORDS.has(w))
}

export function fillerRatio(text = '') {
  const total = words(text).length
  if (!total) return 1
  return 1 - contentWords(text).length / total
}

// A sentence that stops on one of these is almost certainly still being spoken.
const DANGLING = new Set(
  'y o pero porque que de del la el los las un una unos unas con sin para por en a al como cuando donde si aunque mientras entonces sea su sus mi mis tu es son esta the a an and or but because that of to with without for in on at as if while when where so is are my your our their its this these into than then which who'.split(' '),
)

export function looksUnfinished(text = '') {
  const raw = String(text).trim()
  if (!raw) return true
  if (/(\.\.\.|…|[,:;\-—])$/.test(raw)) return true
  if (/[.!?]["»”']?$/.test(raw)) return false
  const w = words(raw)
  return w.length > 0 && DANGLING.has(w[w.length - 1])
}

const TOPIC_SHIFT_CUES = [
  /\bcambiando de tema\b/, /\bcambiamos de tema\b/, /\botro tema\b/, /\botra cosa\b(?! que)/,
  /\bpasamos a(l)? (siguiente|otro|ver|hablar)\b/, /\bahora vamos (con|a hablar|a ver otra)\b/,
  /\bsiguiente (punto|tema|apartado|bloque)\b/, /\bpor otro lado\b/, /\bdejando (eso|esto) (a un lado|de lado)\b/,
  /\bhablemos de\b/, /\bahora toca\b/,
  /\bchanging (the )?(topic|subject)\b/, /\bdifferent (topic|subject)\b/, /\bnext (topic|up|section|point|thing)\b/,
  /\bmoving on\b/, /\blet'?s (talk about|move on|switch)\b/, /\bswitching gears\b/, /\bon another note\b/,
  /\bunrelated\b.*\bbut\b/, /\banyway,? (so )?(new|another|different)\b/,
]

export function hasTopicShiftCue(text = '') {
  // Only the opening of the utterance counts: "...and next up we'll see why" mid-sentence is noise.
  const head = words(text).slice(0, 14).join(' ')
  return TOPIC_SHIFT_CUES.some((re) => re.test(head))
}

const STOPWORDS = new Set(
  [...ES_HINTS, ...EN_HINTS, ...FILLER_WORDS, ...DANGLING, 'hace', 'hacer', 'cosa', 'cosas', 'thing', 'things', 'one', 'dos', 'two', 'there', 'here', 'aqui', 'alli'],
)

export function keywords(text = '') {
  return words(text).filter((w) => w.length > 2 && !STOPWORDS.has(w))
}

/** Crude stem so "agente/agentes" and "deploy/deploying" overlap without a model. */
export function stems(text = '') {
  return new Set(keywords(text).map((w) => w.slice(0, 5)))
}

export function lexicalSimilarity(a = '', b = '') {
  const A = stems(a)
  const B = stems(b)
  if (!A.size || !B.size) return 0
  let shared = 0
  for (const s of A) if (B.has(s)) shared += 1
  return shared / Math.sqrt(A.size * B.size)
}
