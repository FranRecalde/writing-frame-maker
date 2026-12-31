import assert from 'node:assert/strict'
import { test } from 'node:test'
import worker from '../worker.mjs'

const key = 'fixture-pixabay-secret'
const site = 'https://framer.example'
const call = (path, { headers, allowed = true, ...options } = {}) => worker.fetch(
  new Request(site + path, { headers: { 'Sec-Fetch-Site': 'same-origin', ...headers }, ...options }),
  { PIXABAY_KEY: key, PICTURE_LIMIT: { limit: async () => ({ success: allowed }) } })

test('the web version only answers its own pages, limits requests, and caches picture searches', async t => {
  const store = new Map()
  globalThis.caches = { default: {
    match: async url => store.get(url)?.clone(),
    put: async (url, response) => { store.set(url, response) },
  } }
  t.after(() => { delete globalThis.caches })
  const upstream = t.mock.method(globalThis, 'fetch', async () => Response.json({ hits: [
    { webformatURL: 'https://pixabay.com/get/study.png', user: 'Educator', pageURL: 'https://pixabay.com/study' },
    { webformatURL: 'https://cdn.pixabay.com/leak.png', user: key, pageURL: 'https://pixabay.com/leak' },
  ] }))
  const search = '/api/images/pixabay?q=study&type=vector&page=1'

  assert.equal((await call(search, { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403)
  assert.equal((await call(search, { headers: { 'Sec-Fetch-Site': 'none' } })).status, 403)
  assert.equal((await call(search, { headers: { Origin: 'https://other.example' } })).status, 403)
  assert.equal((await call(search, { allowed: false })).status, 429)
  assert.equal(upstream.mock.callCount(), 0)

  for (let i = 0; i < 2; i++) {
    const response = await call(search)
    const body = await response.text()
    assert.equal(response.status, 200)
    assert.equal(JSON.parse(body).length, 1)
    assert.ok(!body.includes(key))
  }
  assert.equal(upstream.mock.callCount(), 1)
  assert.ok(![...store.keys()].some(url => url.includes(key)))

  assert.deepEqual(await (await call('/api/status')).json(), { pixabay: true, arasaac: true, wikimedia: true, openverse: true })
  assert.equal((await call('/api/status', { method: 'POST' })).status, 405)
  assert.equal((await call('/api/images/file?url=https://example.com/a.png')).status, 400)
  assert.equal((await call('/api/other')).status, 404)
})
