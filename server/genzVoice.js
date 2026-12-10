/**
 * The `genz` register in one place, used by the system prompt and enforced by tests on the
 * offline generator. Sources and reasoning: docs/genz-voice.md.
 */

// Phrases that read as an adult imitating teenagers (or as 2015-2022 leftovers).
export const BANNED_PHRASES = [
  'no cap', 'fr fr', 'on god', 'bussin', 'yeet', 'sksk', 'yas', 'slay', 'on fleek', 'swag', 'yolo', 'epic fail',
  'periodt', 'lit af', 'dank', 'i can\'t even', 'hot take', 'trap card', 'vibe check', 'fellow kids',
  'pilas puestas', 'de locos', 'tope guay', 'molón', 'mola mazo', 'qué fuerte', 'no chat',
]

export const VOICE_RULES = [
  'Match the speaker\'s language: Spanish in, Spanish out; English in, English out. Never translate their words.',
  'lowercase, including the first letter. Keep capitals only for names and acronyms (API, ADN, ENIAC).',
  'deadpan: state the absurd thing flatly. no exclamation marks, no hype, no emoji strings.',
  'dry contrast beats punchlines: what was promised vs what happened, the claim vs the evidence.',
  'concrete beats generic: quote the speaker\'s own words back at them in \'single quotes\'.',
  'one block is usually the whole joke. add a second only if it says something new, never a third. this overrides any other block count.',
  'at most one slang word per board, only if the speaker already talks like that. when in doubt, plain words.',
  `never write: ${BANNED_PHRASES.join(', ')}.`,
  'never explain the joke or add a caption that repeats it.',
]

const ALLOWED_CAPS = /^(API|ADN|ARN|ATP|CPU|GPU|RAM|SQL|HTML|CSS|JSON|LLM|ENIAC|UI|PR|IA|AI|NPC|DM|OS|URL|HTTP|HTTPS|PDF|TCP|DNS|SDK|CLI|AWS|AFK|GG|FPS|SSH|MVP|IDE|JWT|SSE)s?$/

/** Lint a piece of generated copy. Returns the list of problems (empty when it is on voice). */
export function lintVoice(text = '') {
  const problems = []
  const lower = String(text).toLowerCase()
  for (const phrase of BANNED_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'u').test(lower)) problems.push(`banned phrase: ${phrase}`)
  }
  if (/!/.test(text)) problems.push('exclamation mark')
  for (const word of String(text).match(/\p{Lu}{3,}/gu) || []) {
    if (!ALLOWED_CAPS.test(word)) problems.push(`shouting: ${word}`)
  }
  return problems
}
