/**
 * Live web image search cascade for Outdraw's WebImage component.
 * Uses OpenUI Gateway Image Search when THESYS_API_KEY is set, and falls back
 * cleanly to zero-key CORS/public endpoints: Wikipedia PageImages -> Openverse -> Wikimedia Commons.
 */

const cache = new Map()
const CACHE_TTL_MS = 1000 * 60 * 15
const USER_AGENT = 'Outdraw/0.1 (OpenUI live whiteboard)'

function cleanHtml(raw = '') {
  return String(raw).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}

async function fetchJson(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        ...(options.headers || {}),
      },
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function searchThesys(query, num = 4) {
  const apiKey = process.env.THESYS_API_KEY || ''
  if (!apiKey) return []
  const data = await fetchJson('https://api.thesys.dev/v1/search/images', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: query.slice(0, 500), num_results: num }),
  })
  return (data?.results || []).map((r) => ({
    title: r.title || query,
    url: r.image_url,
    thumbUrl: r.thumbnail_url || r.image_url,
    source: r.source || 'web',
    credit: r.source || 'Web image',
    pageUrl: r.page_url || '',
    width: r.width || undefined,
    height: r.height || undefined,
  }))
}

async function searchWikipedia(query, num = 4) {
  const u = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query,
  )}&gsrlimit=${num}&prop=pageimages|info&piprop=thumbnail|original&pithumbsize=720&inprop=url&format=json&origin=*`
  const data = await fetchJson(u)
  const pages = Object.values(data?.query?.pages || {})
  return pages
    .filter((p) => p?.thumbnail?.source || p?.original?.source)
    .map((p) => ({
      title: p.title || query,
      url: p.original?.source || p.thumbnail?.source,
      thumbUrl: p.thumbnail?.source || p.original?.source,
      source: 'wikipedia',
      credit: `Wikipedia · ${p.title}`,
      pageUrl: p.fullurl || p.canonicalurl || '',
      width: p.thumbnail?.width,
      height: p.thumbnail?.height,
    }))
}

async function searchOpenverse(query, num = 4) {
  const u = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${num}`
  const data = await fetchJson(u)
  return (data?.results || [])
    .filter((r) => r && !r.mature && (r.thumbnail || r.url))
    .map((r) => ({
      title: r.title || query,
      url: r.thumbnail || r.url,
      thumbUrl: r.thumbnail || r.url,
      source: 'openverse',
      credit: [r.creator, r.license?.toUpperCase()].filter(Boolean).join(' · ') || 'Openverse CC',
      pageUrl: r.foreign_landing_url || '',
      width: r.width,
      height: r.height,
    }))
}

async function searchWikimediaCommons(query, num = 4) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query,
  )}&gsrnamespace=6&gsrlimit=${num}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=720&format=json&origin=*`
  const data = await fetchJson(u)
  const pages = Object.values(data?.query?.pages || {})
  return pages
    .map((p) => {
      const info = p?.imageinfo?.[0]
      if (!info || !/^image\//.test(info.mime || '')) return null
      const artist = cleanHtml(info.extmetadata?.Artist?.value)
      const license = cleanHtml(info.extmetadata?.LicenseShortName?.value)
      return {
        title: String(p.title || query).replace(/^File:/i, ''),
        url: info.thumburl || info.url,
        thumbUrl: info.thumburl || info.url,
        source: 'commons',
        credit: [artist?.slice(0, 42), license].filter(Boolean).join(' · ') || 'Wikimedia Commons',
        pageUrl: info.descriptionurl || '',
        width: info.thumbwidth || info.width,
        height: info.thumbheight || info.height,
      }
    })
    .filter(Boolean)
}

export async function searchWebImages(query, limit = 4) {
  const clean = String(query || '').trim()
  if (!clean) return []

  const key = `${clean.toLowerCase()}::${limit}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.results

  let results = await searchThesys(clean, limit)
  if (!results.length) {
    const [wiki, openverse] = await Promise.all([searchWikipedia(clean, limit), searchOpenverse(clean, limit)])
    results = [...wiki, ...openverse]
  }
  if (!results.length) {
    results = await searchWikimediaCommons(clean, limit)
  }

  const deduped = []
  const seen = new Set()
  for (const item of results) {
    const k = item.thumbUrl || item.url
    if (!k || seen.has(k)) continue
    seen.add(k)
    deduped.push(item)
    if (deduped.length >= limit) break
  }

  cache.set(key, { ts: Date.now(), results: deduped })
  return deduped
}
