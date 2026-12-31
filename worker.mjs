// The web version on Cloudflare Workers. Cloudflare serves ./dist itself and only sends /api/ requests here.
import { handleImageApi } from './image-api.mjs'

const refuse = (status, message) => Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })

export default {
  async fetch(request, env) {
    // Only this app's own pages may use the picture service.
    const origin = request.headers.get('Origin')
    if (request.headers.get('Sec-Fetch-Site') !== 'same-origin' || (origin && origin !== new URL(request.url).origin)) {
      return refuse(403, 'Same-origin request required.')
    }
    // A whole school can share one address, so the limit in wrangler.jsonc is generous.
    const { success } = await env.PICTURE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' })
    if (!success) return refuse(429, 'Too many picture searches. Try again in a minute.')
    return handleImageApi(request.method, request.url, { pixabay: env.PIXABAY_KEY, cache: caches.default })
  },
}
