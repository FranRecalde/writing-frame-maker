import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'

test('provider routes keep credentials server-side and validate origin, schema and titles', async () => {
  const nativeFetch = globalThis.fetch
  const pixKey = 'fixture-pixabay-secret'
  const pexKey = 'fixture-pexels-secret'
  const geminiKey = 'fixture-gemini-secret'
  Object.assign(process.env, { PORT: '0', PIXABAY_KEY: pixKey, PEXELS_KEY: pexKey, GEMINI_API_KEY: geminiKey })
  const requestGemini = []
  globalThis.fetch = async (input, options) => {
    const url = new URL(input)
    if (url.hostname === 'pixabay.com') {
      assert.equal(url.searchParams.get('key'), pixKey)
      assert.equal(url.searchParams.get('safesearch'), 'true')
      assert.equal(url.searchParams.get('image_type'), 'vector')
      return Response.json({ hits: [
        { webformatURL: 'https://cdn.pixabay.com/study.png', user: 'Educator', pageURL: 'https://pixabay.com/study', secret: pixKey },
        { webformatURL: 'https://cdn.pixabay.com/unsafe.png', user: 'Author', pageURL: 'https://pixabay.com/unsafe', tags: 'swastika' },
        { webformatURL: 'https://cdn.pixabay.com/rejected.png', user: pixKey, pageURL: 'https://pixabay.com/rejected' },
      ] })
    }
    if (url.hostname === 'api.pexels.com') {
      assert.equal(options.headers.Authorization, pexKey)
      return Response.json({ photos: [{
        src: { medium: 'https://images.pexels.com/lesson.jpg' }, photographer: 'Photographer', url: 'https://www.pexels.com/photo/lesson',
        alt: 'a person reading', private: pexKey,
      }] })
    }
    if (url.hostname === 'generativelanguage.googleapis.com') {
      assert.equal(options.headers['x-goog-api-key'], geminiKey)
      const body = JSON.parse(options.body)
      const params = JSON.parse(body.contents[0].parts[0].text)
      requestGemini.push(params)
      const result = params.vocabulary ?
        { columns: [{ title: 'Expression de temps', role: 'time-phrase' }],
          items: [{ id: '1', target: params.vocabulary[0].target, english: 'yesterday', columnIndex: 0, searchKeyword: 'yesterday' }] } :
        { items: [{ target: 'hier', english: 'yesterday' }, { target: 'demain', english: 'tomorrow' }, { target: 'demain', english: 'tomorrow' }] }
      if (params.vocabulary?.[0].target === 'heute') result.items[0].target = 'morgen'
      return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] })
    }
    throw new Error('Unexpected upstream host.')
  }

  const { server } = await import('../server.mjs')
  if (!server.listening) await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  try {
    const request = (path, options) => nativeFetch(base + path, options)
    const post = (path, body) => request(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify(body),
    })
    const status = await request('/api/status')
    assert.deepEqual(await status.json(), { gemini: true, pixabay: true, pexels: true, arasaac: true, wikimedia: true, openverse: true })
    for (const path of ['/api/images/pixabay?q=study&type=vector&page=1', '/api/images/pexels?q=study&page=1']) {
      const response = await request(path)
      const body = await response.text()
      assert.equal(response.status, 200, body)
      assert.equal(JSON.parse(body).length, 1)
      assert.deepEqual(Object.keys(JSON.parse(body)[0]).sort(), ['author', 'license', 'sourceUrl', 'url'])
      assert.doesNotMatch(body, /fixture-.+-secret/)
      assert.doesNotMatch(JSON.stringify([...response.headers]), /fixture-.+-secret/)
      assert.equal((await request(path, { headers: { Origin: 'https://other.example' } })).status, 403)
    }
    assert.equal((await request('/api/images/pixabay?q=study&type=photo&page=1')).status, 400)
    assert.equal((await request('/api/images/pexels?q=study&page=0')).status, 400)
    assert.equal((await request('/api/images/file?url=https://example.com/image.png')).status, 400)
    const categorised = await post('/api/categorise', { lang: 'fr', text: 'hier = yesterday' })
    assert.equal(categorised.status, 200)
    assert.equal((await categorised.json()).columns[0].role, 'time-phrase')
    assert.equal(requestGemini[0].lang, 'fr')
    assert.equal((await post('/api/categorise', { lang: '%%', text: 'hier = yesterday' })).status, 400)
    assert.equal((await post('/api/categorise', { lang: 'de', text: 'heute = yesterday' })).status, 502)
    const keywords = await post('/api/keywords', {
      lang: 'fr', role: 'time-phrase', heading: 'Quand', existing: [{ target: 'hier', english: 'yesterday' }],
    })
    assert.equal(keywords.status, 200)
    assert.deepEqual(await keywords.json(), { items: [{ target: 'demain', english: 'tomorrow' }] })
    assert.equal((await post('/api/keywords', { lang: 'fr', role: 'invalid', heading: 'Quand', existing: [] })).status, 400)
    assert.equal((await post('/api/keywords', { lang: 'fr', role: 'time-phrase', heading: 'x'.repeat(40_000), existing: [] })).status, 413)
  } finally {
    globalThis.fetch = nativeFetch
    await new Promise(resolve => server.close(resolve))
  }
})
