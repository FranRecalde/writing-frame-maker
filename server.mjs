import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleImageApi } from './image-api.mjs'

const root = fileURLToPath(new URL('./dist', import.meta.url))
const host = '127.0.0.1'
const port = Number(process.env.PORT ?? 4173)
const pixabay = process.env.PIXABAY_KEY?.trim()
const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(body))
}
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }
export const server = createServer(async (req, res) => {
  let api = false
  try {
    const actualPort = server.address()?.port ?? port
    if (![host + ':' + actualPort, 'localhost:' + actualPort].includes(req.headers.host)) return json(res, 403, { error: 'Use localhost.' })
    const { pathname } = new URL(req.url, 'http://localhost')
    api = pathname.startsWith('/api/')
    if (api && req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return json(res, 403, { error: 'Same-origin request required.' })
    if (api) {
      const response = await handleImageApi(req.method, new URL(req.url, 'http://localhost'), { pixabay })
      res.writeHead(response.status, Object.fromEntries(response.headers))
      return res.end(Buffer.from(await response.arrayBuffer()))
    }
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
  console.log('Framer is running at http://' + host + ':' + server.address().port)
  console.log('Pixabay pictures ' + (pixabay ? 'on' : 'off'))
})
