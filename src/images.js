const stopWords = new Set('to the a an my your his her its our their some any i it you he she we they him them us me of in on at for with and or because am is are was were be being been can could would should do does did have has had very always often really last go going went playing play listening listen watching watch visited visit ate eat lots good'.split(' '))
const negation = /(^|[\s'’])(no|not|never|nunca|jamás|ne|pas|jamais|nicht|kein\w*|nie|niemals)(?=$|[\s'’])|n['’]t\b/i

export function negativeForms(text, lang) {
  const t = text.toLowerCase().replace(/’/g, "'")
  const out = []
  const verb = t.match(/\b(?:don't|do not|doesn't|does not|didn't|did not|never|not)\s+([a-z]+)/)
  if (verb?.[1] === 'like') out.push({ lang: 'en', word: 'dislike' })
  if (verb) out.push({ lang: 'en', word: 'not ' + verb[1] })
  if (lang === 'es' && /\bno\s+(?:me|te|le|nos|os|les)?\s*gustan?\b/.test(t)) out.push({ lang, word: 'no gustar' })
  if (lang === 'fr' && /n'\s*aim\w*\s+pas|ne\s+pas\s+aimer/.test(t)) out.push({ lang, word: 'ne pas aimer' })
  if (lang === 'de' && (/\b(mag|magst|mögen|mögt)\b.*\bnicht\b/.test(t) || /\bnicht\s+mögen\b/.test(t))) out.push({ lang, word: 'nicht mögen' })
  return out
}

export function reducePhrase(raw = '') {
  const text = raw.trim().toLowerCase()
  if (negation.test(text)) return negativeForms(text, 'en')[0]?.word ?? text.replace(/^to\s+/, '')
  const words = text.match(/\p{L}+(?:[-’']\p{L}+)*/gu) ?? []
  const filtered = words.filter(word => !stopWords.has(word))
  const key = filtered.length === 1 ? filtered[0] : filtered.at(-1)
  const word = key ?? words.find(item => /^(go|play|listen|watch|eat|visit)\w*$/.test(item)) ?? ''
  const irregular = { swam: 'swim', swimming: 'swim', ran: 'run', running: 'run', ate: 'eat', went: 'go', playing: 'play', listening: 'listen', watching: 'watch', visited: 'visit', friends: 'friend', films: 'film', photos: 'photo' }
  return irregular[word] ?? word
}

export const arasaacCredit = 'Pictograms by Sergio Palao · ARASAAC · Government of Aragón · CC BY-NC-SA'
export function arasaacResult(id, url = 'https://static.arasaac.org/pictograms/' + id + '/' + id + '_300.png') {
  return { url, provider: 'ARASAAC', providerKey: 'arasaac', author: 'Sergio Palao', license: 'CC BY-NC-SA',
    attribution: arasaacCredit, sourceUrl: id ? 'https://arasaac.org/pictograms/en/' + id : 'https://arasaac.org/terms-of-use' }
}

export const UNSAFE_TITLE = /hate[\s_-]*(group|symbol|crime)|nazi|swastika|ku[\s_-]*klux|\bkkk\b|white[\s_-]*power|fascis|\bisis\b|terroris|supremac|anti-?sharp|american front/i
export const safeTitle = (...fields) => !fields.some(value => UNSAFE_TITLE.test(String(value ?? '')))
const wikiReject = /\.(tif|tiff|pdf|djvu|ogv|webm|gif|xcf|stl)($|\?)/i
const wikiPhrases = ['coat of arms', 'flag of', 'chart', 'graph', 'diagram', 'signature', 'stamp', 'logo of',
  'our world in data', 'statistics', 'data', 'trend', 'percent', 'population', 'election', 'temperature', 'anomaly', 'syntax', 'x-bar']
function suitableTitle(title, query) {
  const t = title.toLowerCase().replaceAll('_', ' ')
  const year = /\b(1[6-9]\d\d|20\d\d)\b/
  return safeTitle(t) && !(year.test(t) && !year.test(query)) && !(/\bmaps?\b/.test(t) && !/\bmaps?\b/.test(query)) &&
    !wikiPhrases.some(value => t.includes(value) && !query.includes(value))
}

export const providers = [
  { key: 'arasaac', name: 'ARASAAC', kind: 'clipart', delay: 200 },
  { key: 'pixabay_vector', name: 'Pixabay Vector', badge: 'Pixabay', kind: 'clipart', delay: 100, config: 'pixabay' },
  { key: 'wikimedia', name: 'Wikimedia Commons', badge: 'Wikimedia', kind: 'clipart', delay: 250 },
  { key: 'openverse', name: 'Openverse', kind: 'clipart', delay: 1150 },
  { key: 'pixabay_illustration', name: 'Pixabay Illustration', badge: 'Pixabay', kind: 'clipart', delay: 100, config: 'pixabay' },
]

const httpsUrl = value => typeof value === 'string' && /^https:\/\//i.test(value)
const distinct = results => [...new Map(results.filter(image => image && httpsUrl(image.url)).map(item => [item.url, item])).values()]
const clean = text => String(text ?? '').replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').trim()
const encode = encodeURIComponent
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

export function createImageSearch(fetcher = (...args) => fetch(...args), wait = pause) {
  const cache = new Map()
  const rateQueues = new Map()
  const work = []
  let active = 0
  function drain() {
    while (active < 3 && work.length) {
      active++
      work.shift()().finally(() => { active--; drain() })
    }
  }
  function request(provider, url) {
    const key = provider.config ?? provider.key
    const slot = (rateQueues.get(key) ?? Promise.resolve()).then(() => new Promise((resolve, reject) => {
      work.push(async () => {
        try {
          const response = await fetcher(url, { signal: AbortSignal.timeout(6500) })
          if (response.status === 404) resolve(null)
          else if (!response.ok) reject(new Error('Provider returned HTTP ' + response.status))
          else resolve(await response.json())
        } catch (error) { reject(error) }
      })
      drain()
    }))
    rateQueues.set(key, slot.catch(() => {}).then(() => wait(provider.delay)))
    return slot
  }

  async function arasaac(provider, { query, target, lang }) {
    const base = lang.toLowerCase().split('-')[0]
    const candidates = [
      ...(target ? [{ lang: base, word: target }, ...negativeForms(target, base)] : []),
      { lang: 'en', word: query }, ...negativeForms(query, 'en'),
      ...(negation.test(target) || negation.test(query) ? [{ lang: 'en', word: 'no' }] : []),
    ]
    let failure
    const seen = new Set()
    for (const candidate of candidates) {
      const key = candidate.lang + '/' + candidate.word
      if (!candidate.word || seen.has(key)) continue
      seen.add(key)
      const found = []
      for (const mode of ['bestsearch', 'search']) {
        try {
          const data = await request(provider, 'https://api.arasaac.org/api/pictograms/' + candidate.lang + '/' + mode + '/' + encode(candidate.word))
          if (Array.isArray(data)) found.push(...data.filter(item => Number.isInteger(item._id) &&
            safeTitle(...(item.keywords ?? []).map(word => word.keyword), item.description)).map(item => arasaacResult(item._id)))
        } catch (error) { failure = error }
        if (distinct(found).length >= 12) break
      }
      if (found.length) return distinct(found).slice(0, 12)
    }
    if (failure) throw failure
    return []
  }

  async function searchPage(provider, { query, target, lang }, page) {
    const result = (url, author, sourceUrl, license, attribution) => ({
      url, provider: provider.badge ?? provider.name, providerKey: provider.key, author, license,
      attribution: attribution || author + ' · ' + provider.name + ' · ' + license,
      sourceUrl: httpsUrl(sourceUrl) ? sourceUrl : '',
    })
    if (!query || !safeTitle(query)) return []
    if (provider.key === 'arasaac') return page === 1 ? arasaac(provider, { query, target, lang }) : []
    if (provider.config) {
      const type = provider.config === 'pixabay' ? '&type=' + provider.key.split('_')[1] : ''
      const data = await request(provider, '/api/images/' + provider.config + '?q=' + encode(query) + type + '&page=' + page)
      return distinct((data ?? []).filter(item => safeTitle(item.url, item.sourceUrl, item.author))
        .map(item => result(item.url, item.author, item.sourceUrl, item.license)))
    }
    if (provider.key === 'openverse') {
      const data = await request(provider, 'https://api.openverse.org/v1/images/?q=' + encode(query) + '&page_size=12&extension=svg&page=' + page)
      return distinct((data?.results ?? []).filter(item => suitableTitle(item.title || item.url || '', query) &&
        safeTitle(item.url, item.creator, item.foreign_landing_url)).map(item =>
        result(item.thumbnail || item.url, item.creator || 'Openverse contributor', item.foreign_landing_url || item.url,
          [item.license?.toUpperCase(), item.license_version].filter(Boolean).join(' ') || 'See source', item.attribution)))
    }
    for (const term of ['filetype:svg "' + query + '"', 'filetype:svg ' + query, 'filetype:svg ' + query + ' icon', 'filetype:drawing ' + query]) {
      const data = await request(provider, 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsroffset=' +
        (page - 1) * 12 + '&gsrsearch=' + encode(term) + '&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=500')
      const items = Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index).flatMap(item => {
        const info = item.imageinfo?.[0]
        const meta = info?.extmetadata
        const url = info?.thumburl || info?.url
        const author = clean(meta?.Artist?.value || meta?.Credit?.value) || 'Wikimedia contributor'
        if (!url || !suitableTitle(item.title ?? '', query) || !safeTitle(url, author, info.url) ||
          [item.title, url, info.url].some(value => wikiReject.test(value)) || /our world in data/i.test(author)) return []
        return [result(url, author, info.descriptionurl, clean(meta?.LicenseShortName?.value || meta?.UsageTerms?.value) || 'See source')]
      })
      if (items.length) return distinct(items)
      if (page > 1 && data?.query?.pages) break
    }
    return []
  }

  function list(provider, terms, page = 1) {
    const key = JSON.stringify([provider.key, terms.query, provider.key === 'arasaac' ? [terms.target, terms.lang] : [], page])
    if (!cache.has(key)) {
      if (cache.size >= 500) cache.delete(cache.keys().next().value)
      cache.set(key, searchPage(provider, terms, page).catch(error => { cache.delete(key); throw error }))
    }
    return cache.get(key)
  }

  async function next(card, lang, configured, filter = card.imageFilter || 'any', cycle = true) {
    if (!providers.some(provider => provider.kind === filter)) filter = 'any'
    const available = providers.filter(provider => (!provider.config || configured[provider.config]) && (filter === 'any' || filter === provider.kind))
    const terms = { query: card.searchKeyword.trim().toLowerCase(), target: card.target.trim(), lang }
    if (!terms.query) return null
    const current = cycle ? available.findIndex(provider => provider.key === card.image?.providerKey) : -1
    const start = Math.max(current, 0)
    for (let offset = 0; offset <= available.length && available.length; offset++) {
      if (offset === available.length && current < 0) break
      const provider = available[(start + offset) % available.length]
      let page = offset === 0 && current >= 0 ? card.imagePage || 1 : 1
      const results = await list(provider, terms, page).catch(() => [])
      const index = offset === 0 && current >= 0 ? results.findIndex(item => item.url === imageKey(card.image)) : -1
      const result = results[index + 1]
      if (result && result.url !== imageKey(card.image)) return { image: result, imagePage: page }
      if (offset === 0 && current >= 0 && index >= 0 && provider.key !== 'arasaac' && page < 50) {
        page++
        const paged = await list(provider, terms, page).catch(() => [])
        const image = paged.find(item => !results.some(old => old.url === item.url))
        if (image) return { image, imagePage: page }
      }
    }
    return null
  }

  return { list, next }
}

export const imageSearch = createImageSearch()

// The link a picture was found under, even after it has been saved as a data URL.
export const imageKey = image => image?.remoteUrl ?? image?.url

// Pixabay links expire after about a day, so a chosen Pixabay picture is saved on the card itself.
export async function keepImage(image, fetcher = (...args) => fetch(...args), resize = resizeImage) {
  if (!image?.providerKey?.startsWith('pixabay') || image.url.startsWith('data:')) return image
  const response = await fetcher('/api/images/file?url=' + encodeURIComponent(image.url), { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('Picture could not be saved.')
  const { data } = await resize(await response.blob(), 400)
  return { ...image, url: data, remoteUrl: image.url }
}
export const usedProviders = cards => [...new Set(cards.map(card => card.image?.provider).filter(Boolean))]

export async function resizeImage(blob, maxSize = 600) {
  const bitmap = await createImageBitmap(blob)
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    const photo = /image\/(jpeg|webp)/.test(blob.type)
    if (photo) {
      context.fillStyle = 'white'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return { data: canvas.toDataURL(photo ? 'image/jpeg' : 'image/png', 0.86), width: canvas.width, height: canvas.height }
  } finally { bitmap.close() }
}
