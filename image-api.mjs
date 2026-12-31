// The picture service, shared by the local server (server.mjs) and the web version (worker.mjs).
import { safeTitle } from './src/images.js'

const validText = (value, max = 500) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
const error = (status, message) => Object.assign(new Error(message), { status })

const cdnHosts = new Set(['static.arasaac.org', 'api.arasaac.org', 'cdn.pixabay.com', 'pixabay.com',
  'upload.wikimedia.org', 'api.openverse.org', 'images.openverse.org'])
function isHttpsImage(url, allowed) {
  try {
    const parsed = new URL(url)
    // Pixabay serves its full-size pictures from pixabay.com/get/, never other pixabay.com pages.
    const pixabayPage = parsed.hostname === 'pixabay.com' && allowed === cdnHosts && !parsed.pathname.startsWith('/get/')
    return parsed.protocol === 'https:' && !parsed.port && !parsed.username && !parsed.password && allowed.has(parsed.hostname) && !pixabayPage
  } catch { return false }
}

const sensitive = (value, key) => Boolean(key) &&
  (String(value).includes(key) || String(value).includes(encodeURIComponent(key)))

async function imageResults(params, pixabay, cache) {
  const q = params.get('q')?.trim()
  const page = params.get('page') ?? '1'
  const type = params.get('type')
  if (!validText(q, 100) || !safeTitle(q) || !/^(?:[1-9]|[1-4]\d|50)$/.test(page) ||
    !['vector', 'illustration'].includes(type)) throw error(400, 'Supply a valid search query, type and page.')
  if (!pixabay) return []
  // Pixabay asks for searches to be cached for 24 hours, and allows 100 a minute per key.
  const cacheKey = 'https://cache.invalid/pixabay?' + new URLSearchParams({ q: q.toLowerCase(), type, page })
  const cached = await cache?.match(cacheKey)
  if (cached) return cached.json()
  const url = new URL('https://pixabay.com/api/')
  url.search = new URLSearchParams({ key: pixabay, q, image_type: type, safesearch: 'true', page, per_page: '12' })
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6000) })
  if (!response.ok) throw error(502, 'Image provider unavailable.')
  const data = await response.json()
  // Picture links are on pixabay.com/get/ (full size) or cdn.pixabay.com (previews).
  const imageHosts = new Set(['cdn.pixabay.com', 'pixabay.com'])
  const pageHosts = new Set(['pixabay.com', 'www.pixabay.com'])
  const output = (data.hits ?? []).slice(0, 12).flatMap(item => {
    const image = { url: item.webformatURL || item.largeImageURL, author: item.user || 'Pixabay contributor',
      sourceUrl: item.pageURL, license: 'Pixabay Content License' }
    const picture = isHttpsImage(image.url, imageHosts) &&
      (new URL(image.url).hostname === 'cdn.pixabay.com' || new URL(image.url).pathname.startsWith('/get/'))
    return safeTitle(q, item.tags, item.pageURL, item.user) && picture && isHttpsImage(image.sourceUrl, pageHosts) &&
      safeTitle(image.url, image.sourceUrl) && Object.values(image).every(value => validText(value, 2000) && !sensitive(value, pixabay)) ? [image] : []
  })
  await cache?.put(cacheKey, Response.json(output, { headers: { 'Cache-Control': 'public, max-age=86400' } }))
  return output
}

async function imageFile(url, pixabay) {
  if (!url || url.length > 2000 || !isHttpsImage(url, cdnHosts) || sensitive(url, pixabay)) throw error(400, 'Image host is unavailable.')
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6500) })
  const type = response.headers.get('content-type')?.split(';')[0]
  if (!response.ok || !/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(type)) throw error(502, 'Image unavailable.')
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 8_000_000) throw error(413, 'Image is too large.')
    chunks.push(chunk)
  }
  return new Response(new Blob(chunks), { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'no-store' } })
}

const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function handleImageApi(method, url, { pixabay, cache } = {}) {
  const { pathname, searchParams } = new URL(url)
  const key = pixabay?.trim()
  try {
    if (method !== 'GET') throw error(405, 'Use GET.')
    if (pathname === '/api/status') return json(200, { pixabay: Boolean(key), arasaac: true, wikimedia: true, openverse: true })
    if (pathname === '/api/images/pixabay') return json(200, await imageResults(searchParams, key, cache))
    if (pathname === '/api/images/file') return await imageFile(searchParams.get('url'), key)
    throw error(404, 'API route not found.')
  } catch (failure) {
    return json(failure.status ?? 502, { error: failure.status ? failure.message : 'The provider did not return usable results.' })
  }
}
