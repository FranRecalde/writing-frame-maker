import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createImageSearch, imageKey, keepImage, providers, reducePhrase, safeTitle } from '../src/images.js'
import { frameLabels, pictureActivities, pictureChoices, pictureLabels } from '../src/picture-activities.js'
import { keywordsFromList, suggestions } from '../src/keywords.js'
import { roles } from '../src/languages.js'
import { createPowerPoint } from '../src/powerpoint.js'
import { allChoices, buildDeck, generateSentences } from '../src/activities.js'
import { loadSample, makeCard, maskText, organiseLocally, migrateFrame, matchingVoices, parseVocabulary, speak } from '../src/model.js'

test('imports French and German pairs in each format and assigns grammar roles', () => {
  const fr = parseVocabulary('J’aime = I like\n"Bonjour, Paul","Hello, Paul"\navec mes amis\twith my friends\nHier – Yesterday\nÉcouter\nTo listen', 'fr')
  assert.deepEqual(fr, [['J’aime', 'I like'], ['Bonjour, Paul', 'Hello, Paul'], ['avec mes amis', 'with my friends'],
    ['Hier', 'Yesterday'], ['Écouter', 'To listen']])
  assert.throws(() => parseVocabulary('Hallo =', 'de'), /German and English/)
  assert.throws(() => parseVocabulary('Salut', 'fr'), /no translation/)
  const french = organiseLocally(parseVocabulary('Hier = yesterday\nJ’aime = I like\njouer = to play\navec ma sœur = with my sister\ncar il pleut = because it rains\nmais je joue = but I play', 'fr'), 'fr')
  assert.equal(french.lang, 'fr')
  assert.deepEqual(french.columns.map(col => col.role), ['time-phrase', 'opinion-verb', 'infinitive', 'prep-phrase', 'reason-clause', 'connective'])
  assert.equal(french.columns[0].title, 'Expression de temps')
  const german = organiseLocally(parseVocabulary('Heute\tToday\nIch möchte – I would like\nFußball spielen,to play football\nmit meiner Schwester\nwith my sister\ndenn es macht Spaß = because it is fun\nund ich übe oft = and I practise often', 'de'), 'de')
  assert.deepEqual(german.columns.map(col => col.role), ['time-phrase', 'opinion-verb', 'prep-phrase', 'infinitive', 'reason-clause', 'connective'])
  assert.equal(german.columns[0].title, 'Zeitangabe')
})

test('migrates old saved target text, role, keyword and image metadata', () => {
  const frame = migrateFrame({ tense: 'Past', pattern: 'TANGO', columns: [{ title: 'Acción', kind: 'Actions' }],
    cards: [{ id: 'legacy', spanish: 'el fútbol', english: 'the football', searchKeyword: 'fútbol', col: 0, row: 0,
      image: { id: 30, url: 'https://static.arasaac.org/pictograms/30/30_300.png', label: 'fútbol' } }] })
  assert.equal(frame.lang, 'es')
  assert.equal(frame.columns[0].role, 'infinitive')
  assert.equal(frame.cards[0].target, 'el fútbol')
  assert.equal(frame.cards[0].searchKeyword, 'football')
  assert.equal(frame.cards[0].image.provider, 'ARASAAC')
  assert.equal(frame.cards[0].image.license, 'CC BY-NC-SA')
  assert.match(frame.cards[0].image.sourceUrl, /30$/)
  assert.ok(!Object.hasOwn(frame, 'tense') && !Object.hasOwn(frame.cards[0], 'spanish'))
  assert.deepEqual(migrateFrame(frame), frame)
})

test('derives a short English image keyword while preserving negative meaning', () => {
  for (const [input, expected] of [['to play football', 'football'], ['I went to the beach', 'beach'],
    ['to swim', 'swim'], ['I am swimming', 'swim'], ['with my friends', 'friend'], ['I don’t like it', 'dislike'],
    ['I do not swim', 'not swim'], ['I watch a film', 'film']]) assert.equal(reducePhrase(input), expected)
})

test('scaffolds accented letters and preserves punctuation', () => {
  assert.equal(maskText('¡Hola, José!', 'vowels'), '¡H_l_, J_s_!')
  assert.equal(maskText('niño', 'consonants'), '_i_o')
  assert.equal(maskText('Buenos días', 'initials'), 'B_ _ _ _ _ d_ _ _')
  assert.equal(maskText('Buenos días', 'ends'), 'B____s d__s')
  assert.equal(maskText('Hola', 'hidden'), '')
})

test('reshuffling is repeatable and cards stay in their own track', () => {
  const frame = loadSample(0)
  const baseline = generateSentences(frame, 1)
  assert.deepEqual(generateSentences(frame, 1), baseline)
  assert.notDeepEqual(generateSentences(frame, 2), baseline)
  frame.rows = 2
  frame.cards = [makeCard('Me gusta', 'I like', 0, 0), makeCard('nadar', 'swimming', 1, 0),
    makeCard('Ayer', 'Yesterday', 0, 1), makeCard('nadé', 'I swam', 1, 1)]
  assert.deepEqual(generateSentences(frame, 19).map(item => item.target).sort(), ['Ayer nadé.', 'Me gusta nadar.'])
})

test('builds all 60 slides with adjacent answers and teacher notes', () => {
  for (const lang of ['es', 'fr', 'de']) for (let i = 0; i < 3; i++) {
    const frame = loadSample(i, lang)
    const { slides } = buildDeck(frame, 1, allChoices)
    assert.equal(slides.length, 60)
    for (const [id, count] of Object.entries({ frames: 7, translation: 24, listening: 12, reading: 11, writing: 6 })) {
      assert.equal(slides.filter(slide => slide.id === id).length, count)
    }
    slides.forEach((slide, index) => {
      if (slide.id !== 'frames' && !slide.letter && !slide.answer) {
        assert.equal(slides[index + 1].title, slide.title + ' — Answers')
      }
    })
    assert.equal(slides.filter(slide => slide.script?.length).length, 6)
    assert.equal(slides.find(slide => slide.title === 'Correct the English').rows.length, 4)
    const gridTarget = new Set(frame.cards.map(card => card.target))
    const multipleChoice = slides.find(slide => slide.title === 'Multiple choice A to D')
    for (const [, options] of multipleChoice.rows) {
      const choices = options.split('   ·   ')
      assert.equal(choices.length, 4)
      assert.ok(choices.every(choice => gridTarget.has(choice.slice(3))))
    }
    const gridWords = new Set(frame.cards.flatMap(card => card.target.toLowerCase().match(/[\p{L}\p{M}\p{N}]+(?:[-’'][\p{L}\p{M}]+)*/gu)))
    assert.ok(slides.find(slide => slide.title === 'Crazy dictation').cloud.every(word => gridWords.has(word)))
    assert.equal(buildDeck(frame, 1, ['reading:1']).slides.length, 3)
    assert.equal(buildDeck(frame, 1, ['writing:2']).slides.length, 2)
  }
})



test('tries the provider chain, exhausts results before advancing and wraps', async () => {
  const calls = []
  const pix = (id) => ({ url: 'https://cdn.pixabay.com/' + id + '.png', author: 'Artist',
    sourceUrl: 'https://pixabay.com/' + id, license: 'Pixabay License' })
  const search = createImageSearch(async url => {
    calls.push(url)
    let data
    if (url.includes('bestsearch') && url.includes('/fr/')) data = [{ _id: 1 }]
    else if (url.includes('/fr/search')) data = [{ _id: 2 }]
    else if (url.startsWith('/api/images/pixabay') && url.includes('type=vector')) data = url.endsWith('page=1') ? [pix(1), pix(2)] :
      url.endsWith('page=2') ? [pix(3)] : []
    else if (url.includes('wikimedia')) data = { query: { pages: {} } }
    else if (url.includes('openverse')) data = { results: [] }
    else data = []
    return Response.json(data)
  }, async () => {})
  const config = { pixabay: true }
  const card = makeCard('chien', 'dog')
  const seen = []
  for (let i = 0; i < 7; i++) {
    const next = await search.next(card, 'fr', config)
    assert.ok(next)
    Object.assign(card, next)
    seen.push([card.image.providerKey, card.imagePage, card.image.url.split('/').at(-1)])
  }
  assert.deepEqual(seen, [
    ['arasaac', 1, '1_300.png'], ['arasaac', 1, '2_300.png'],
    ['pixabay_vector', 1, '1.png'], ['pixabay_vector', 1, '2.png'], ['pixabay_vector', 2, '3.png'],
    ['arasaac', 1, '1_300.png'], ['arasaac', 1, '2_300.png'],
  ])
  assert.deepEqual(providers.map(({ key }) => key), ['arasaac', 'pixabay_vector', 'wikimedia', 'openverse', 'pixabay_illustration'])
  assert.match(calls[0], /fr\/bestsearch\/chien$/)
  assert.ok(calls.some(url => url.includes('type=vector') && url.includes('q=dog')))
  assert.ok(calls.findIndex(url => url.includes('openverse')) < calls.findIndex(url => url.includes('type=illustration')))
  // Saved cards with the old photo filter still search every source.
  assert.ok(await search.next(card, 'fr', config, 'photos'))
})

test('filters unsafe provider titles and retries ARASAAC in English', async () => {
  for (const title of ['Flag of a hate_group', 'swastika symbol', 'White-power insignia', 'Nazi insignia']) assert.equal(safeTitle(title), false)
  assert.equal(safeTitle('Girl reading a book'), true)
  const calls = []
  const search = createImageSearch(async url => {
    calls.push(url)
    return Response.json(url.includes('/en/') ? [{ _id: 123, keywords: [{ keyword: 'dog' }] }] :
      [{ _id: 6, keywords: [{ keyword: 'hate-symbol' }] }])
  }, async () => {})
  const result = await search.next(makeCard('Hund', 'a dog'), 'de-DE', {})
  assert.match(result.image.url, /123_300/)
  assert.deepEqual(calls.map(url => new URL(url).pathname), [
    '/api/pictograms/de/bestsearch/Hund', '/api/pictograms/de/search/Hund',
    '/api/pictograms/en/bestsearch/dog', '/api/pictograms/en/search/dog',
  ])
})

test('filters key words by role and remembers user-assigned roles across tracks', () => {
  const frame = loadSample(0, 'fr')
  const rows = keywordsFromList(frame, [['hier', 'yesterday'], ['avec Paul', 'with Paul']],
    [{ target: 'à mon club', english: 'at my club', role: 'prep-phrase' }], 2, 0)
  assert.ok(rows.some(pair => pair.target === 'avec mes amis' && pair.added))
  assert.ok(rows.some(pair => pair.target === 'avec Paul' && !pair.added))
  assert.ok(rows.some(pair => pair.target === 'à mon club' && !pair.added))
  assert.ok(rows.every(pair => pair.target !== 'hier'))
  for (const lang of ['es', 'fr', 'de']) for (const role of Object.keys(roles)) {
    assert.ok(suggestions(lang, role).length >= 8)
  }
  assert.equal(suggestions('fr', 'reason-clause')[0].target, 'parce que c’est amusant')
})

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lgcAAAAASUVORK5CYII='
function picturedFrame(lang = 'fr') {
  const frame = loadSample(0, lang)
  frame.cards = frame.cards.map(card => ({ ...card, image: { url: png, provider: 'Upload', license: 'User-supplied' } }))
  return frame
}

test('builds every picture activity with adjacent answers and credits', () => {
  const frame = picturedFrame()
  for (const { id, title } of pictureActivities('fr')) {
    const { slides } = buildDeck(frame, 7, ['pictures:' + id], { images: true, labelMode: 'both' })
    assert.equal(slides.length, id === 'bingo' ? 7 : 3, id)
    assert.equal(slides.at(-1).id, 'credits')
    for (let i = 0; i < slides.length - 1; i += 2) {
      assert.ok(slides[i].title.startsWith(title), id)
      assert.ok(slides[i].pictures?.length || slides[i].page, id)
      assert.equal(slides[i + 1].answer, true, id)
      assert.equal(slides[i].labelMode, 'both')
    }
    if (id === 'bingo') {
      assert.equal(slides[0].pictures.length, 9)
      assert.equal(slides[0].script.length, 12)
      assert.notDeepEqual(slides[0].pictures, slides[2].pictures)
    }
    if (id === 'listen') assert.equal(slides[0].script.length, 6)
    if (id === 'wordsearch') assert.ok(slides[0].puzzle.length >= 8)
    if (id === 'frame') assert.equal(slides[0].picturesOnly, true)
    if (id === 'sentence') assert.ok(slides[0].pictures.every(row => row.cards.length === frame.columns.length))
  }
  assert.equal(buildDeck(frame, 3, pictureChoices, { images: true }).slides.length, 29)
  assert.equal(buildDeck(frame, 3).slides.length, 60)
  assert.equal(buildDeck(frame, 3, ['frames:0'], { images: true }).slides.length, 2)
})

test('applies label modes and serialises a worksheet with pictures, notes and credits', async () => {
  const frame = picturedFrame('de')
  const card = frame.cards[0]
  assert.deepEqual(pictureLabels(card, 'target'), [card.target, ''])
  assert.deepEqual(pictureLabels(card, 'english'), ['', card.english])
  assert.deepEqual(pictureLabels(card, 'both'), [card.target, card.english])
  assert.deepEqual(frameLabels(card, ['full', 'hidden'], 'both'), [card.target, ''])
  assert.deepEqual(frameLabels(card, ['full', 'vowels'], 'english'), ['', maskText(card.english, 'vowels')])
  const options = { images: true, labelMode: 'both', format: 'worksheet' }
  const { slides } = buildDeck(frame, 2, ['frames:0', 'pictures:bingo', 'pictures:sentence'], options)
  const { ppt, missed } = await createPowerPoint(frame, slides, options, async () => ({
    images: new Map([[png, { data: png, width: 1, height: 1 }]]), missed: 0,
  }))
  const output = await ppt.write({ outputType: 'nodebuffer' })
  assert.equal(missed, 0)
  assert.equal(output.readUInt32LE(0), 0x04034b50)
  assert.ok(output.includes('ppt/media/image'))
  assert.ok(output.includes('ppt/notesSlides/notesSlide2.xml'))
  assert.ok(output.includes('Credits'))
  assert.ok(output.includes('I love'))
  assert.ok(output.includes(Buffer.from(card.target)))
  assert.ok(output.includes('Richtig') === false)
})

test('selects exact target voices before prefix voices and reports missing voices', () => {
  const german = { lang: 'de-DE', voiceURI: 'german' }
  const swiss = { lang: 'de-CH', voiceURI: 'swiss' }
  const english = { lang: 'en-GB', voiceURI: 'english' }
  const saved = [globalThis.speechSynthesis, globalThis.SpeechSynthesisUtterance]
  try {
    const spoken = []
    globalThis.speechSynthesis = { getVoices: () => [swiss, german, english], speak: utterance => spoken.push(utterance) }
    globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
    assert.deepEqual(matchingVoices('de-DE'), [german, swiss])
    assert.ok(speak('Guten Tag', 'de-DE'))
    assert.ok(speak('Good afternoon', 'en'))
    assert.equal(spoken[0].voice, german)
    assert.equal(spoken[1].voice, english)
    assert.equal(speak('Bonjour', 'fr', { onError: message => assert.match(message, /Install a French voice/) }), false)
  } finally {
    [globalThis.speechSynthesis, globalThis.SpeechSynthesisUtterance] = saved
  }
})

test('saves a chosen Pixabay picture on the card and keeps cycling from its original link', async () => {
  const calls = []
  const image = { url: 'https://pixabay.com/get/g123_640.png', provider: 'Pixabay', providerKey: 'pixabay_vector', author: 'Artist' }
  const kept = await keepImage(image, async url => { calls.push(url); return new Response('png') }, async (blob, size) => ({ data: 'data:image/png;base64,AA', size }))
  assert.deepEqual(calls, ['/api/images/file?url=' + encodeURIComponent(image.url)])
  assert.equal(kept.url, 'data:image/png;base64,AA')
  assert.equal(imageKey(kept), image.url)
  const arasaac = { url: 'https://static.arasaac.org/pictograms/1/1_300.png', providerKey: 'arasaac' }
  assert.equal(await keepImage(arasaac, () => { throw new Error('ARASAAC links do not expire.') }), arasaac)
})

test('puts bare nouns in a noun column with a heading in the taught language', () => {
  const list = ['Ich spiele gern = I like playing', 'Fußball = football', 'Tennis = tennis', 'weil es Spaß macht = because it is fun']
  const frame = organiseLocally(parseVocabulary(list.join('\n'), 'de'), 'de')
  const nouns = frame.columns.findIndex(column => column.role === 'noun-phrase')
  assert.equal(frame.columns[nouns].title, 'Nomen')
  assert.deepEqual(frame.cards.filter(card => card.col === nouns).map(card => card.target), ['Fußball', 'Tennis'])
  assert.ok(frame.columns.every(column => column.title !== 'Custom'))
})
