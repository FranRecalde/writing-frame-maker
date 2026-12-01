import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'

test('provider routes keep credentials server-side and validate origin, schema and titles', async () => {
  const nativeFetch = globalThis.fetch
  const pixKey = 'fixture-pixabay-secret'
  Object.assign(process.env, { PORT: '0', PIXABAY_KEY: pixKey })
  globalThis.fetch = async (input, options) => {
    const url = new URL(input)
    if (url.hostname === 'pixabay.com') {
      assert.equal(url.searchParams.get('key'), pixKey)
      assert.equal(url.searchParams.get('safesearch'), 'true')
      assert.equal(url.searchParams.get('image_type'), 'vector')
      return Response.json({ hits: [
        { webformatURL: 'https://pixabay.com/get/g0study_640.png', user: 'Educator', pageURL: 'https://pixabay.com/study', secret: pixKey },
        { webformatURL: 'https://pixabay.com/users/someone/', user: 'Not a picture', pageURL: 'https://pixabay.com/other' },
        { webformatURL: 'https://cdn.pixabay.com/unsafe.png', user: 'Author', pageURL: 'https://pixabay.com/unsafe', tags: 'swastika' },
        { webformatURL: 'https://cdn.pixabay.com/rejected.png', user: pixKey, pageURL: 'https://pixabay.com/rejected' },
      ] })
    }
    throw new Error('Unexpected upstream host.')
  }

  const { server } = await import('../server.mjs')
  if (!server.listening) await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  try {
    const request = (path, options) => nativeFetch(base + path, options)
    const status = await request('/api/status')
    assert.deepEqual(await status.json(), { pixabay: true, arasaac: true, wikimedia: true, openverse: true })
    for (const path of ['/api/images/pixabay?q=study&type=vector&page=1']) {
      const response = await request(path)
      const body = await response.text()
      assert.equal(response.status, 200, body)
      assert.equal(JSON.parse(body).length, 1)
      assert.equal(JSON.parse(body)[0].url, 'https://pixabay.com/get/g0study_640.png')
      assert.deepEqual(Object.keys(JSON.parse(body)[0]).sort(), ['author', 'license', 'sourceUrl', 'url'])
      assert.doesNotMatch(body, /fixture-.+-secret/)
      assert.doesNotMatch(JSON.stringify([...response.headers]), /fixture-.+-secret/)
      assert.equal((await request(path, { headers: { Origin: 'https://other.example' } })).status, 403)
    }
    assert.equal((await request('/api/images/pixabay?q=study&type=photo&page=1')).status, 400)
    assert.equal((await request('/api/images/pixabay?q=study&type=vector&page=0')).status, 400)
    assert.equal((await request('/api/images/pexels?q=study&page=1')).status, 404)
    assert.equal((await request('/api/images/file?url=' + encodeURIComponent('https://pixabay.com/users/someone/'))).status, 400)
    assert.equal((await request('/api/images/file?url=https://example.com/image.png')).status, 400)
  } finally {
    globalThis.fetch = nativeFetch
    await new Promise(resolve => server.close(resolve))
  }
})

test('image routes skip unconfigured providers without fetching upstream', async t => {
  const nativeFetch = globalThis.fetch
  const upstream = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Unconfigured providers must not call upstream.')
  })
  process.env.PORT = '0'
  delete process.env.PIXABAY_KEY

  const { server } = await import('../server.mjs?unconfigured')
  if (!server.listening) await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))

  const base = 'http://127.0.0.1:' + server.address().port
  const status = await (await nativeFetch(base + '/api/status')).json()
  assert.equal(status.pixabay, false)
  assert.equal('pexels' in status, false)
  for (const route of [
    '/api/images/pixabay?q=study&type=vector',
    '/api/images/pixabay?q=study&type=illustration',
  ]) {
    const response = await nativeFetch(base + route)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), [])
  }
  assert.equal(upstream.mock.callCount(), 0)
})
