/**
 * Zero-key meme template lookup via Imgflip get_memes + safe fallback feed.
 */

let templatesCache = { ts: 0, list: [] }
const ONE_DAY_MS = 1000 * 60 * 60 * 24

const FALLBACK_TEMPLATES = [
  { id: '181913649', name: 'Drake Hotline Bling', url: 'https://i.imgflip.com/30b1gx.jpg', box_count: 2 },
  { id: '87743020', name: 'Two Buttons', url: 'https://i.imgflip.com/1g8my4.jpg', box_count: 3 },
  { id: '112126428', name: 'Distracted Boyfriend', url: 'https://i.imgflip.com/1ur9b0.jpg', box_count: 3 },
  { id: '129242436', name: 'Change My Mind', url: 'https://i.imgflip.com/24y43o.jpg', box_count: 2 },
  { id: '131087935', name: 'Running Away Balloon', url: 'https://i.imgflip.com/261o3j.jpg', box_count: 5 },
  { id: '217743513', name: 'UNO Draw 25 Cards', url: 'https://i.imgflip.com/3lmzyx.jpg', box_count: 2 },
  { id: '438680', name: 'Batman Slapping Robin', url: 'https://i.imgflip.com/9ehk.jpg', box_count: 2 },
  { id: '93895088', name: 'Expanding Brain', url: 'https://i.imgflip.com/1jwhww.jpg', box_count: 4 },
  { id: '124822590', name: 'Left Exit 12 Off Ramp', url: 'https://i.imgflip.com/22bdq6.jpg', box_count: 3 },
  { id: '188390779', name: 'Woman Yelling At Cat', url: 'https://i.imgflip.com/345v97.jpg', box_count: 2 },
  { id: '80707627', name: 'Sad Pablo Escobar', url: 'https://i.imgflip.com/1c1uej.jpg', box_count: 3 },
  { id: '97984', name: 'Disaster Girl', url: 'https://i.imgflip.com/23ls.jpg', box_count: 2 },
  { id: '252600902', name: 'Always Has Been', url: 'https://i.imgflip.com/46e43q.png', box_count: 2 },
  { id: '161865971', name: 'Marked Safe From', url: 'https://i.imgflip.com/2odckz.jpg', box_count: 2 },
]

export async function getMemeTemplates() {
  if (templatesCache.list.length && Date.now() - templatesCache.ts < ONE_DAY_MS) {
    return templatesCache.list
  }
  try {
    const controller = new AbortController()
    const t = setTimeout(() => controller.abort(), 5000)
    const res = await fetch('https://api.imgflip.com/get_memes', { signal: controller.signal })
    clearTimeout(t)
    if (res.ok) {
      const json = await res.json()
      const memes = json?.data?.memes
      if (Array.isArray(memes) && memes.length) {
        templatesCache = { ts: Date.now(), list: memes }
        return memes
      }
    }
  } catch {
    // Fall back to curated static Imgflip list.
  }
  return FALLBACK_TEMPLATES
}

export async function resolveMemeTemplate({ templateId, query } = {}) {
  const list = await getMemeTemplates()
  if (templateId) {
    const byId = list.find((m) => String(m.id) === String(templateId))
    if (byId) return byId
  }
  const q = String(query || '').toLowerCase().trim()
  if (q) {
    const words = q.split(/\s+/).filter((w) => w.length > 2)
    let best = null
    let bestScore = 0
    for (const item of list) {
      const name = item.name.toLowerCase()
      const score = words.reduce((acc, w) => (name.includes(w) ? acc + 1 : acc), 0)
      if (score > bestScore) {
        bestScore = score
        best = item
      }
    }
    if (best) return best
  }
  return list[0] || FALLBACK_TEMPLATES[0]
}
