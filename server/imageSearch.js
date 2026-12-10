import dns from 'node:dns/promises'
import net from 'node:net'

/**
 * Live web image search cascade for Outdraw's WebImage component.
 * Uses OpenUI Gateway Image Search when THESYS_API_KEY is set, and falls back
 * cleanly to zero-key CORS/public endpoints: Wikipedia PageImages -> Openverse -> Wikimedia Commons.
 */

const cache = new Map()
const CACHE_TTL_MS = 1000 * 60 * 15
const MAX_PROXY_BYTES = 5 * 1024 * 1024
const USER_AGENT = 'Outdraw/0.1 (OpenUI live whiteboard)'

function isPrivateAddress(ip) {
  const family = net.isIP(ip)
  if (!family) return true
  if (family === 4) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    )
  }
  const low = ip.toLowerCase()
  return low === '::' || low === '::1' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80')
}

async function assertPublicHttpUrl(rawUrl) {
  let url
  try {
    url = new URL(String(rawUrl || '').trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const host = url.hostname.toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local')) return null
  if (net.isIP(host)) return isPrivateAddress(host) ? null : url
  try {
    const records = await dns.lookup(host, { all: true })
    if (!records.length || records.some((r) => isPrivateAddress(r.address))) return null
    return url
  } catch {
    return null
  }
}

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

/** Proxies verified remote image URLs so Discord Activity CSP and strict hosts work cleanly. */
export async function proxyWebImage(rawUrl, hops = 2) {
  let target = await assertPublicHttpUrl(rawUrl)
  if (!target) return { error: 'invalid-url', status: 400 }

  for (let i = 0; i <= hops; i++) {
    const res = await fetch(target.toString(), {
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT, Accept: 'image/*,*/*;q=0.8' },
      signal: AbortSignal.timeout(8000),
    })
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location')
      if (!location || i === hops) return { error: 'too-many-redirects', status: 502 }
      target = await assertPublicHttpUrl(new URL(location, target).toString())
      if (!target) return { error: 'blocked-redirect', status: 400 }
      continue
    }
    if (!res.ok) return { error: `upstream-${res.status}`, status: 502 }
    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    if (!contentType.startsWith('image/')) return { error: 'not-an-image', status: 415 }
    const declared = Number(res.headers.get('content-length') || 0)
    if (declared > MAX_PROXY_BYTES) return { error: 'image-too-large', status: 413 }
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.length > MAX_PROXY_BYTES) return { error: 'image-too-large', status: 413 }
    return { status: 200, contentType, buffer }
  }
  return { error: 'proxy-failed', status: 502 }
}
