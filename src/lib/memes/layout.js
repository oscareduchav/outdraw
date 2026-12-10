/**
 * Geometry and scoring helpers for slot-anchored memes. Slot coordinates are percentages of
 * the image box; font sizes come out in `cqw` so a meme scales without measuring the DOM.
 */

const clampPct = (v, fallback) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback)

export function slotStyle(slot) {
  return {
    left: `${clampPct(slot.x, 0)}%`,
    top: `${clampPct(slot.y, 0)}%`,
    width: `${clampPct(slot.w, 100)}%`,
    height: `${clampPct(slot.h, 20)}%`,
    transform: slot.rot ? `rotate(${slot.rot}deg)` : undefined,
    textAlign: slot.align || 'center',
  }
}

const GLYPH_EM = 0.56 // average glyph width of a semibold sans
const LINE_EM = 1.15

/** Greedy word wrap: how many lines `text` takes with `perLine` characters per line. */
export function countLines(text, perLine) {
  let lines = 1
  let used = 0
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    if (word.length > perLine) return Infinity
    const next = used ? used + 1 + word.length : word.length
    if (next > perLine) {
      lines++
      used = word.length
    } else {
      used = next
    }
  }
  return lines
}

/** Largest font size (in cqw) at which `text` fits inside the slot box once wrapped. */
export function fitFontSize(text, slot, imageWidth, imageHeight) {
  const boxH = slot.h * (imageHeight / imageWidth) * 0.92
  for (let size = 6.4; size > 2.2; size -= 0.1) {
    // The text span has 0.45em of padding on each side.
    const perLine = Math.floor((slot.w * 0.97 - 0.9 * size) / (size * GLYPH_EM))
    if (countLines(text, perLine) * size * LINE_EM <= boxH) return Number(size.toFixed(2))
  }
  return 2.2
}

/**
 * Make It Meme style scoring: every voter upvoting is 1000 points, each downvote subtracts
 * its share (it can go negative) and "meh" counts as a voter without moving the score.
 */
export function scoreVotes({ up = 0, meh = 0, down = 0 } = {}) {
  const voters = up + meh + down
  return voters ? Math.round((1000 * (up - down)) / voters) : 0
}
