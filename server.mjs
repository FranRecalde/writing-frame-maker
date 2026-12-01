import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { safeTitle } from './src/images.js'

const root = fileURLToPath(new URL('./dist', import.meta.url))
const host = '127.0.0.1'
const port = Number(process.env.PORT ?? 4173)
const pixabay = process.env.PIXABAY_KEY?.trim()
const status = { pixabay: Boolean(pixabay), arasaac: true, wikimedia: true, openverse: true }
const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }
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

const sensitive = value => [pixabay].filter(Boolean).some(key =>
  String(value).includes(key) || String(value).includes(encodeURIComponent(key)))

async function imageResults(req, res, params) {
  if (req.method !== 'GET') throw error(405, 'Use GET.')
  const q = params.get('q')?.trim()
  const page = params.get('page') ?? '1'
  const type = params.get('type')
  if (!validText(q, 100) || !safeTitle(q) || !/^(?:[1-9]|[1-4]\d|50)$/.test(page) ||
    !['vector', 'illustration'].includes(type)) throw error(400, 'Supply a valid search query, type and page.')
  if (!pixabay) return json(res, 200, [])
  const url = new URL('https://pixabay.com/api/')
  url.search = new URLSearchParams({ key: pixabay, q, image_type: type, safesearch: 'true', page, per_page: '12' })
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(6000) })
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
      safeTitle(image.url, image.sourceUrl) && Object.values(image).every(value => validText(value, 2000) && !sensitive(value)) ? [image] : []
  })
  return json(res, 200, output)
}

async function imageFile(req, res, url) {
  if (req.method !== 'GET') throw error(405, 'Use GET.')
  if (!url || url.length > 2000 || !isHttpsImage(url, cdnHosts) || sensitive(url)) throw error(400, 'Image host is unavailable.')
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(6500) })
  const type = response.headers.get('content-type')?.split(';')[0]
  if (!response.ok || !/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(type)) throw error(502, 'Image unavailable.')
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 8_000_000) throw error(413, 'Image is too large.')
    chunks.push(chunk)
  }
  res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'no-store' })
  res.end(Buffer.concat(chunks))
}

export const server = createServer(async (req, res) => {
  let api = false
  try {
    const actualPort = server.address()?.port ?? port
    if (![host + ':' + actualPort, 'localhost:' + actualPort].includes(req.headers.host)) return json(res, 403, { error: 'Use localhost.' })
    const { pathname, searchParams } = new URL(req.url, 'http://localhost')
    api = pathname.startsWith('/api/')
    if (api && req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return json(res, 403, { error: 'Same-origin request required.' })
    if (pathname === '/api/status') return json(res, 200, status)
    if (pathname === '/api/images/pixabay') return await imageResults(req, res, searchParams)
    if (pathname === '/api/images/file') return await imageFile(req, res, searchParams.get('url'))
    if (api) return json(res, 404, { error: 'API route not found.' })
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Use GET.' })
    const path = resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname))
    if (!path.startsWith(root + sep)) return json(res, 404, { error: 'Page not found.' })
    const body = await readFile(path)
    res.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch (err) {
    if (!res.headersSent) json(res, err.status ?? (api ? 502 : 404), { error: err.status ? err.message :
      api ? 'The provider did not return usable results.' : 'Page not found. Run npm run build if this is a new checkout.' })
    else res.end()
  }
})
server.listen(port, host, () => {
  console.log('Writing Frame Maker is running at http://' + host + ':' + server.address().port)
  console.log('Providers configured ' + JSON.stringify(status))
})
