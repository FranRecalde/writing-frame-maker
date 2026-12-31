import { baseLanguage, languageName } from './languages.js'
import { pictureSlides } from './picture-activities.js'
import { gridTracks, maskText, slug } from './model.js'

export const sections = [
  { id: 'frames', title: 'Sentence builder frames', tasks: ['Full grid', 'English vowels missing', 'English initials', 'Spanish only', 'Spanish vowels missing', 'Spanish initials', 'English only'] },
  { id: 'translation', title: 'Translation tasks', tasks: ['Chunks into English · vowels', 'Chunks into English · initials', 'Chunks into English · no help', 'Chunks into Spanish · vowels', 'Chunks into Spanish · initials', 'Chunks into Spanish · no help', 'Sentences into English · vowels', 'Sentences into English · initials', 'Sentences into English · no help', 'Sentences into Spanish · vowels', 'Sentences into Spanish · initials', 'Sentences into Spanish · no help'] },
  { id: 'listening', title: 'Listening', tasks: ['Dictation · vowels missing', 'Dictation · initials', 'Jumbled dictation', 'Crazy dictation', 'Dictation · no help', 'Dictation · fill the gaps'] },
  { id: 'reading', title: 'Reading', tasks: ['Reading text', 'Find the Spanish', 'True or false', 'Gap fill with word bank', 'Multiple choice A to D', 'Correct the English'] },
  { id: 'writing', title: 'Writing', tasks: ['Reorder the chunks', 'Complete the sentences', 'Translate into Spanish'] },
]
export const lessonSections = frame => sections.map(section => ({ ...section, tasks: section.tasks.map(task => task.replaceAll('Spanish', languageName(frame.lang, frame.langName))) }))
export const allChoices = sections.flatMap(({ id, tasks }) => tasks.map((_, i) => id + ':' + i))
export const frameMasks = [
  ['full', 'full'], ['full', 'vowels'], ['full', 'initials'], ['full', 'hidden'],
  ['vowels', 'full'], ['initials', 'full'], ['hidden', 'full'],
]
export const readyCards = frame => frame.cards.filter(card => card.target.trim() && card.english.trim())

export function shuffler(seed) {
  return function shuffle(values) {
    const result = [...values]
    for (let i = result.length - 1; i > 0; i--) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const j = Math.floor(seed / 4294967296 * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
}

const unique = values => [...new Set(values)]
const trimSentence = text => text.trim().replace(/[.]+$/, '')
const capitalize = text => text.replace(/^(\P{L}*)(\p{L})/u, (_, head, letter) => head + letter.toUpperCase())
const punctuate = text => text && !/[.!?…]$/.test(text) ? text + '.' : text
export function phrase(chunks, field, omit = -1, lang) {
  const language = baseLanguage(lang)
  const german = field === 'target' && language === 'de'
  const englishFromGerman = field === 'english' && language === 'de'
  const french = field === 'target' && language === 'fr'
  if (englishFromGerman) {
    const verb = chunks.findIndex(card => card.englishVerbFirst)
    let position = verb
    while (position > 0 && chunks[position - 1].englishAfterVerb) position--
    if (position < verb) chunks = [...chunks.slice(0, position), chunks[verb], ...chunks.slice(position, verb), ...chunks.slice(verb + 1)]
  }
  if (field === 'english' && language === 'fr' && chunks.some(card => card.englishAfterObject)) {
    const quantity = chunks.findIndex(card => card.englishAfterObject)
    chunks = [...chunks]
    if (quantity < chunks.length - 1) {
      const [card] = chunks.splice(quantity, 1)
      chunks.splice(quantity + 1, 0, card)
    }
  }
  return chunks.map((card, i) => {
    let value = i === omit ? '__________' : card[field].trim()
    if (field === 'english' && card.englishOmit) return ''
    if (field === 'english' && language === 'fr') {
      if (card.englishBeforeNoun && i > 0) return ''
      if (chunks[i + 1]?.englishBeforeNoun) {
        const adjective = chunks[i + 1].english.trim()
        const article = /^(a|an|the|some)\s+/i.exec(value)
        const determiner = article && (/^an?$/i.test(article[1]) ? (/^[aeiou]/i.test(adjective) ? 'an' : 'a') : article[1])
        value = article ? determiner + ' ' + adjective + ' ' + value.slice(article[0].length) : adjective + ' ' + value
      }
    }
    if (field === 'target' && i > 0 && card.lowercaseWhenJoined && !/[.!?…]$/.test(chunks[i - 1].target.trim())) {
      value = value.replace(french ? /^\p{Lu}(?=['’]?\p{Ll})/u : /^\p{Lu}(?=\p{Ll})/u, letter => letter.toLowerCase())
    }
    const clause = /^(weil|denn|da|aber|sondern|obwohl|wenn|dass)\s/i.test(card[field]) ||
      /^(?:um|ohne|statt|anstatt) .+ \bzu \S+/i.test(card[field])
    const afterSubordinate = /^(?:weil|da|obwohl|wenn|dass)\s/i.test(chunks[i - 1]?.[field] ?? '') && /^(und|aber|oder)\s/i.test(card[field])
    const previous = chunks[i - 1]
    const needsComma = german && (clause || afterSubordinate || card.commaBeforeTarget || previous?.commaAfterTarget) || previous?.commaAfter
    if (field === 'english' && language === 'fr' && previous &&
      /(?:\bto|^(?:I|we|you|he|she|they) (?:can|must|should|could))$/i.test(previous.english.trim())) {
      value = value.replace(/^to\s+/i, '')
    }
    if (englishFromGerman && card.englishVerbFirst && previous && /\b(?:to|will|would|can|could|should|must)\b[ ,]*$/i.test(previous.english.trim())) {
      value = value.replace(/^to\s+/i, '')
    }
    return previous && needsComma && !/[,;:]$/.test(previous[field].trim()) ? ', ' + value : value
  }).filter(Boolean).reduce((text, value) => {
    if (!text) return value
    if (french) {
      // de + le, de + les, à + le and à + les always contract.
      const contracted = /(?:^|\s)(de|à)$/i.exec(text) && /^(les?) /.exec(value)
      if (contracted) {
        const [, article] = contracted
        const joined = / ?de$/i.test(text) ? { le: 'du', les: 'des' } : { le: 'au', les: 'aux' }
        return text.replace(/(?:de|à)$/i, word => /^\p{Lu}/u.test(word) ? capitalize(joined[article]) : joined[article]) + value.slice(article.length)
      }
      // Il n'y a pas de piscine: the article becomes de after a negative, except with être.
      const negative = /(?:^|\s)(?:pas|plus|jamais)$/i.test(text) && !/(?:est|était|sont|étaient|suis) pas$/i.test(text) && /^(?:(?:une?|des|du|de la)(?:\s+|$)|de l['’])/i.exec(value)
      if (negative) {
        const noun = value.slice(negative[0].length)
        if (!noun) return text + ' de'
        return text + (/^[aeiouyàâéèêëîïôûœ]/i.test(noun) ? ' d’' : ' de ') + noun
      }
      const head = /^(?:[aeiouyàâäéèêëîïôöùûüœæ])/i.test(value)
      if (/^ils?\b/i.test(value) && /\bsi$/i.test(text)) return text.slice(0, -1) + '’' + value
      if (head && /\b(?:que|de|puisque)$/.test(text)) return text.replace(/e$/, '’') + value
      if (/\b(?:qu|d|puisqu)['’]$/i.test(text)) {
        if (head || /^[h_]/i.test(value)) return text + value
        return text.replace(/['’]$/, 'e ') + value
      }
      if (/['’]$/.test(text)) return text + value
    }
    // de + el and a + el always contract in Spanish.
    if (field === 'target' && language === 'es' && /(?:^|\s)(?:de|a)$/i.test(text) && /^el /.test(value)) return text + value.slice(1)
    return text + ' ' + value
  }, '').replace(/\s+([,.!?;:])/g, '$1')
}

export function sentence(chunks, lang) {
  return {
    chunks,
    target: finishSentence(phrase(chunks, 'target', -1, lang), chunks, lang),
    english: finishSentence(phrase(chunks, 'english', -1, lang), chunks, lang),
  }
}

function finishSentence(value, chunks, lang) {
  const text = capitalize(baseLanguage(lang) === 'de' ? value.replace(/,$/, '') : value)
  return chunks.some(card => card.question) ? text.replace(/[.!?]+$/, '') + '?' : punctuate(text)
}

export function generateSentences(frame, seed, limit = 4) {
  const shuffle = shuffler(seed)
  const sets = gridTracks(frame, readyCards(frame)).map(track => track.filter(cell => cell.length)
    .map(cell => shuffle([...new Map(cell.map(card => [card.target.trim() + '\n' + card.english.trim(), card])).values()])))
  const gcd = (a, b) => b === 0n ? a : gcd(b, a % b)
  const tracks = shuffle(sets.filter(track => track.length)).map(track => {
    const total = track.reduce((count, cell) => count * BigInt(cell.length), 1n)
    let stride = (total * 618n / 1000n) || 1n
    while (gcd(stride, total) !== 1n) stride++
    return { track, visited: 0n, cursor: 0n, stride, total }
  })
  const result = []
  const seen = new Set()
  // Interleave tracks while visiting each shuffled Cartesian product without materialising it.
  let attempts = 0
  while (result.length < limit && attempts < limit * 100 && tracks.some(track => track.visited < track.total)) {
    for (const state of tracks) {
      if (state.visited >= state.total || result.length >= limit) continue
      let cursor = state.cursor
      state.cursor = (state.cursor + state.stride) % state.total
      state.visited++
      const chunks = state.track.map(cards => {
        const size = BigInt(cards.length)
        const card = cards[Number(cursor % size)]
        cursor /= size
        return card
      })
      const item = sentence(chunks, frame.lang)
      const key = item.target + '\n' + item.english
      if (!seen.has(key)) {
        seen.add(key)
        result.push(item)
      }
      attempts++
    }
  }
  return result
}

export function framePages(frame) {
  const pages = []
  const cellsPerPage = 8
  const columnsPerPage = 6
  for (let start = 0; start < frame.columns.length; start += columnsPerPage) {
    const columns = frame.columns.slice(start, start + columnsPerPage)
    let used = 0
    let bands = []
    const flush = () => {
      if (bands.length) pages.push({ columns, start, bands })
      used = 0
      bands = []
    }
    gridTracks(frame).forEach((track, row) => {
      const cells = track.slice(start, start + columnsPerPage)
      const height = Math.max(1, ...cells.map(cell => cell.length))
      for (let top = 0; top < height;) {
        if (used === cellsPerPage) flush()
        const size = Math.min(height - top, cellsPerPage - used)
        bands.push({ row, size, cells: cells.map(cell => cell.slice(top, top + size)) })
        used += size
        top += size
      }
    })
    flush()
  }
  return pages
}

export function buildDeck(frame, seed, choices = allChoices, options = {}) {
  const labels = lessonSections(frame)
  const label = languageName(frame.lang, frame.langName)
  const localize = text => text.replaceAll('Spanish', label)
  const include = new Set(choices)
  const shuffle = shuffler(seed + 4973)
  const cards = readyCards(frame)
  const chunks = shuffle(cards).slice(0, 4)
  const sentences = generateSentences(frame, seed)
  const slides = []
  const selected = (id, index) => include.has(id + ':' + index)
  const pair = (id, index, subtitle, rows, answers, extras = {}) => {
    if (!selected(id, index)) return
    const title = labels.find(section => section.id === id).tasks[index]
    slides.push({ id, title, subtitle: localize(subtitle), rows: rows.length ? rows : ['Add more distinct chunks to create this exercise.'], ...extras })
    slides.push({ id, title: title + ' — Answers', subtitle: 'Review as a class', rows: answers.length ? answers : ['No prompts for this grid.'], answer: true })
  }

  frameMasks.forEach((languages, i) => {
    if (!selected('frames', i)) return
    const pages = framePages(frame)
    pages.forEach((page, index) => slides.push({ id: 'frames',
      title: labels[0].tasks[i] + (pages.length > 1 ? ' (' + (index + 1) + '/' + pages.length + ')' : ''),
      page, languages }))
  })

  for (let i = 0; i < 12; i++) {
    const sources = i < 6 ? chunks : sentences
    const targetTarget = Math.floor(i / 3) % 2 === 1
    const to = targetTarget ? 'target' : 'english'
    const from = targetTarget ? 'english' : 'target'
    const mode = ['vowels', 'initials', 'hidden'][i % 3]
    pair('translation', i, 'Task ' + (i + 1) + '  ·  Translate into ' + (targetTarget ? 'Spanish' : 'English'),
      sources.map(item => [item[from], maskText(item[to], mode) || '________________________________']),
      sources.map(item => [item[from], item[to]]))
  }

  const targets = sentences.slice(0, 3)
  const gapIndex = item => Math.min(item.chunks.length - 1, Math.floor(item.chunks.length / 2))
  const blank = item => finishSentence(phrase(item.chunks, 'target', gapIndex(item), frame.lang), item.chunks, frame.lang)
  const words = text => text.match(/[\p{L}\p{M}\p{N}]+(?:[-’'][\p{L}\p{M}]+)*/gu) ?? []
  const permute = (values, separator) => {
    const mixed = shuffle(values)
    if (mixed.length > 1 && mixed.join(separator) === values.join(separator)) mixed.push(mixed.shift())
    return mixed.join(separator)
  }
  const targetCards = new Set(targets.flatMap(item => item.chunks.map(card => card.id)))
  const targetWords = unique(targets.flatMap(item => words(item.target.toLowerCase())))
  const distractorWords = shuffle(unique(cards.filter(card => !targetCards.has(card.id))
    .flatMap(card => words(card.target.toLowerCase())))).filter(word => !targetWords.includes(word)).slice(0, 8)
  const listenRows = [
    targets.map(item => maskText(item.target, 'vowels')),
    targets.map(item => maskText(item.target, 'initials')),
    targets.map(item => permute(words(item.target.toLowerCase()), '  /  ')),
    targets.map(() => '________________________________________'),
    targets.map(() => '________________________________________'),
    targets.map(blank),
  ]
  const listenInstructions = ['Write the missing Spanish vowels.', 'Use the initials to write what you hear.',
    'Listen and put the words in order.', 'Use the word cloud to reconstruct the sentences.',
    'Write each sentence as you hear it.', 'Listen and fill each gap with the missing Spanish chunk.']
  listenRows.forEach((rows, i) => pair('listening', i, listenInstructions[i], rows, targets.map(item => item.target), {
    script: targets.map(item => item.target), ...(i === 3 ? { cloud: shuffle([...targetWords, ...distractorWords]) } : {}),
  }))

  if (sentences.length) {
    const letterParts = Array.from({ length: 4 }, (_, i) => sentences[i % sentences.length])
    const lines = letterParts.map(item => trimSentence(item.target).replace(/,$/, ''))
    const continuations = lines.map(line => line.replace(/^(Me|El|La|Los|Las|Hola|Buenos|Buenas|Durante|En|Ayer|Hoy|Mañana|Prefiero|Normalmente|Visité|Fui|Comí)\b/u,
      word => word.toLowerCase()))
    const spanishLetter = 'Querido amigo:\n\nAcabo de leer tu email. Espero que todo vaya bien. '
      + punctuate(lines[0]) + ' También ' + punctuate(continuations[1]) + ' ¡Qué guay! Y '
      + punctuate(continuations[2]) + ' Pero ' + punctuate(continuations[3]) + ' ¡Qué bueno!\n\nUn beso,\nMartina'
    const locale = baseLanguage(frame.lang)
    const letter = locale === 'es' ? spanishLetter : ({ fr: 'Bonjour !\n\nMerci pour ton message.\n\n', de: 'Hallo!\n\nDanke für deine Nachricht.\n\n' }[locale] ?? '') +
      lines.map(punctuate).join('\n\n') + ({ fr: '\n\nÀ bientôt,\nMartina', de: '\n\nLiebe Grüße\nMartina' }[locale] ?? '\n\nMartina')
    if (sections[3].tasks.some((_, i) => selected('reading', i))) slides.push({ id: 'reading', title: 'Reading text', subtitle: 'A letter from Martina', letter })

    const readingCards = [...new Map(letterParts.flatMap(item => item.chunks).map(card => [card.id, card])).values()]
    const focus = shuffle(readingCards).slice(0, 4)
    const readable = new Set(readingCards.map(card => slug(card.english.trim())))
    const other = (card, field) => shuffle(cards.filter(candidate => candidate.id !== card.id && slug(candidate[field].trim()) !== slug(card[field].trim())))
      .sort((a, b) => Number(b.col === card.col) - Number(a.col === card.col))
    pair('reading', 1, 'Find these chunks in Martina’s letter and write the Spanish.', focus.map(card => card.english),
      focus.map(card => [card.english, card.target]))

    const statements = focus.map((card, i) => {
      const wrong = i % 2 ? other(card, 'english').find(candidate => !readable.has(slug(candidate.english.trim()))) : null
      return wrong ? [wrong.english, 'False'] : [card.english, 'True']
    })
    pair('reading', 2, 'Did Martina use each of these phrases? Write true or false.', statements.map(([statement]) => statement), statements)

    const gaps = letterParts.map(item => item.chunks[gapIndex(item)])
    const distractors = shuffle(cards.filter(card => gaps.every(gap => slug(gap.target.trim()) !== slug(card.target.trim()))))
    const bank = shuffle(unique([...gaps, ...distractors.slice(0, 3)].map(card => card.target.trim())))
    pair('reading', 3, 'Restore the missing chunks using the word bank.', letterParts.map(blank), gaps.map(card => card.target), { bank })

    const options = focus.flatMap(card => {
      const alternatives = unique(other(card, 'target').map(candidate => candidate.target.trim())).slice(0, 3)
      const choices = shuffle([card.target.trim(), ...alternatives])
      const labels = choices.map((value, i) => 'ABCD'[i] + '. ' + value)
      return choices.length > 1 ? [[[card.english, labels.join('   ·   ')], [card.english, labels[choices.indexOf(card.target.trim())]]]] : []
    })
    pair('reading', 4, 'Choose the Spanish chunk that matches the English.', options.map(([prompt]) => prompt), options.map(([, answer]) => answer))

    const swaps = letterParts.flatMap((item, i) => {
      const used = new Set(item.chunks.map(chunk => slug(chunk.english.trim())))
      const indices = shuffle(item.chunks.map((_, index) => index))
      for (const index of indices) {
        const correct = item.chunks[index]
        const replacement = other(correct, 'english').find(candidate => candidate.row === correct.row && !used.has(slug(candidate.english.trim())))
        if (replacement) {
          const changed = item.chunks.map((card, n) => n === index ? replacement : card)
          return [[lines[i], sentence(changed).english, item.english]]
        }
      }
      return []
    })
    pair('reading', 5, 'Each English translation has one incorrect chunk. Replace it.', swaps.map(([es, wrong]) => [es, wrong]),
      swaps.map(([es, , correct]) => [es, correct]))
  }

  pair('writing', 0, 'Put the Spanish chunks in the order used in the sentence builder.',
    sentences.map(item => permute(item.chunks.map(card => card.target), '  /  ')), sentences.map(item => item.target))
  pair('writing', 1, 'Use the English to complete each Spanish sentence.',
    sentences.map(item => [item.english, blank(item)]), sentences.map(item => item.target))
  pair('writing', 2, 'Translate each sentence into Spanish.',
    sentences.map(item => [item.english, '________________________________']), sentences.map(item => item.target))
  if (options.images) {
    slides.push(...pictureSlides(frame, seed, include, options.labelMode ?? 'both'))
    const used = new Map()
    for (const slide of slides) {
      const cards = [...(slide.page?.bands.flatMap(band => band.cells.flat()) ?? []), ...(slide.pictures?.flatMap(row => row.cards) ?? [])]
      for (const card of cards) if (card.image) used.set(card.id, card)
    }
    if (used.size) slides.push({ id: 'credits', title: 'Credits', credits: [...used.values()] })
  }
  return { slides, sentences }
}
