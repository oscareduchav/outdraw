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

/** Largest font size (in cqw) at which `text` should fit inside the slot box. */
export function fitFontSize(text, slot, imageWidth, imageHeight) {
  const chars = Math.max(1, String(text || '').length)
  const boxW = slot.w * 0.9
  const boxH = slot.h * (imageHeight / imageWidth) * 0.84
  // A glyph averages ~0.56em wide with 1.15em line height.
  const byArea = Math.sqrt((boxW * boxH) / (chars * 0.56 * 1.15))
  const longestWord = Math.max(...String(text || ' ').split(/\s+/).map((w) => w.length), 1)
  const byWord = boxW / (longestWord * 0.6)
  const byHeight = boxH / 1.15
  return Number(Math.max(2.2, Math.min(6.4, byArea, byWord, byHeight)).toFixed(2))
}

/**
 * Make It Meme style scoring: every voter upvoting is 1000 points, each downvote subtracts
 * its share (it can go negative) and "meh" counts as a voter without moving the score.
 */
export function scoreVotes({ up = 0, meh = 0, down = 0 } = {}) {
  const voters = up + meh + down
  return voters ? Math.round((1000 * (up - down)) / voters) : 0
}
