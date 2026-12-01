import { lessons, universal } from './vocabulary.js'

export const kinds = ['Opinions', 'Time phrases', 'Actions', 'Who or where', 'Reasons', 'Extensions', 'Custom']
export const masks = [
  ['full', 'Full text'], ['vowels', 'Vowels missing'], ['consonants', 'Consonants missing'],
  ['initials', 'Initials only'], ['ends', 'First and last letter'], ['hidden', 'Hidden'],
]
export const colors = ['lavender', 'mint', 'peach', 'yellow', 'rose']
const columnsFor = start => [start, 'Actions', 'Who or where', 'Reasons', 'Extensions']
const templateLabels = { Opinions: 'My opinion', 'Time phrases': 'Time phrase or trigger', Actions: 'Activity or action', Reasons: 'Give reasons', Extensions: 'Overall extension' }
export const slug = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const stop = new Set('yo tú él ella mi mis tu su sus me te se nos os el la los las un una unos unas de a en y o con por para que es soy muy más no lo al del tengo era fue hay gusta gustan mucho siempre también además'.split(' ').map(slug))
export function keyword(spanish) {
  const words = spanish.match(/\p{L}+/gu) ?? []
  const last = words.filter(word => !stop.has(slug(word))).at(-1)
  return (last ?? words[0] ?? '').toLowerCase()
}
export const makeCard = (spanish = '', english = '', col = 0, row = 0, searchKeyword = keyword(spanish)) =>
  ({ id: crypto.randomUUID(), spanish, english, col, row, searchKeyword })

export function loadSample(index) {
  const { name, tense, pattern, groups } = lessons[index]
  return {
    name, tense, pattern, rows: 1,
    columns: groups.map(([title, kind]) => ({ title, kind })),
    cards: groups.flatMap(([, , pairs], col) => pairs.map(([es, en, key]) => makeCard(es, en, col, 0, key))),
  }
}

export function parseVocabulary(input) {
  const pairs = []
  let pending = []
  const flush = () => {
    for (let i = 0; i + 1 < pending.length; i += 2) pairs.push([pending[i], pending[i + 1]])
    if (pending.length % 2) throw new Error('One line has no translation. Add its English pair and try again.')
    pending = []
  }
  for (const raw of input.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const delimiter = [/(?:\t+|\s*=\s*|\s*\|\s*)/, /\s+[–—-]\s+/, /,(?=(?:[^"]*"[^"]*")*[^"]*$)/]
      .map(pattern => line.search(pattern)).find(index => index >= 0)
    if (delimiter === undefined) {
      pending.push(line.replace(/^"|"$/g, ''))
      continue
    }
    flush()
    const sides = [line.slice(0, delimiter), line.slice(delimiter).replace(/^(?:\s*[=|–—,-]\s*|\t+)/, '')]
      .map(side => side.trim().replace(/^"|"$/g, '').replace(/""/g, '"'))
    if (sides.some(side => !side)) throw new Error('Each vocabulary pair needs Spanish and English text.')
    pairs.push(sides)
  }
  flush()
  if (!pairs.length) throw new Error('Paste at least one Spanish and English pair.')
  return pairs
}

const infer = es => {
  const value = slug(es).replace(/^[¡¿]/, '')
  if (/^(porque|ya que|puesto que)\b/.test(value)) return 'Reasons'
  if (/^(ademas|tambien|sin embargo|pero|por eso|y\b)/.test(value)) return 'Extensions'
  if (/^(me (gusta|encanta|interesa|gustaba|gustaria)|odio|prefiero|en mi opinion|creo que|pienso que)\b/.test(value)) return 'Opinions'
  if (/^(ayer|hoy|manana|anoche|el (lunes|martes|miercoles|jueves|viernes|sabado|domingo|ano pasado)|los fines de semana|despues de clase|todos los dias|normalmente|a veces|el proximo|la (semana|primavera)|este|durante|cuando|en (verano|invierno|otono))\b/.test(value)) return 'Time phrases'
  if (/^(hola|buenos dias|buenas tardes|buenas noches)\b/.test(value)) return 'Saludos'
  if (/^(con|en|cerca de|al lado de|a casa)\b/.test(value)) return 'Who or where'
  return 'Actions'
}

export function organiseLocally(pairs, tense) {
  // ponytail: phrase rules place common chunks; Gemini or manual editing handles unfamiliar syntax.
  const types = pairs.map(([es]) => infer(es))
  const has = kind => types.includes(kind)
  const hasSubject = has('Saludos')
  const withOpinion = has('Opinions')
  const withTime = has('Time phrases')
  const standalone = ([es]) => /^(?:[¡¿])?\p{Lu}.*[.!?]$/u.test(es) || /^(hola[,!.]|en .+\b(hay|tiene|está)\b)/i.test(es)
  const customSentences = pairs.every(standalone)
  const combinedOpeners = withOpinion && withTime
  const pattern = customSentences || hasSubject || combinedOpeners || (!withOpinion && !withTime) ? 'Custom' : withOpinion ? 'MANGO' : 'TANGO'
  const customOrder = ['Saludos', 'Time phrases', 'Opinions', 'Actions', 'Who or where', 'Reasons', 'Extensions'].filter(has)
  const customLabels = { 'Time phrases': 'Cuándo', Opinions: 'Opiniones', Actions: 'Acciones o descripciones', 'Who or where': 'Con quién o dónde', Reasons: 'Razones', Extensions: 'Ideas adicionales' }
  const order = customSentences ? ['Oraciones'] : pattern === 'Custom'
    ? customOrder.length <= 5 ? customOrder : ['Inicio', ...customOrder.filter(kind => !['Saludos', 'Time phrases', 'Opinions'].includes(kind))]
    : columnsFor(withOpinion ? 'Opinions' : 'Time phrases')
  const cards = pairs.map(([es, en], i) => {
    const col = customSentences ? 0 : order.indexOf(types[i])
    return makeCard(es, en, col < 0 ? 0 : col)
  })
  return { name: 'My sentence builder', tense, pattern, rows: 1, columns: order.map(kind => ({
    title: (pattern === 'Custom' ? customLabels[kind] : templateLabels[kind]) ?? kind,
    kind: kinds.includes(kind) ? kind : 'Custom',
  })), cards }
}

export function universalPhrases(tense, query, preferred) {
  const groups = Object.entries(universal[tense] ?? {})
    .sort(([a], [b]) => Number(b === preferred) - Number(a === preferred))
  return groups.map(([category, phrases]) => [category, phrases.filter(pair => slug(pair.join(' ')).includes(slug(query.trim())))])
    .filter(([, phrases]) => phrases.length)
}

export function maskText(text, mode) {
  if (mode === 'hidden') return ''
  if (mode === 'full') return text
  return text.replace(/\p{L}[\p{L}\p{M}]*/gu, word => {
    const letters = word.normalize('NFC').match(/\p{L}\p{M}*/gu) ?? []
    const vowel = letter => /^[aeiou]/.test(slug(letter))
    return letters.map((letter, i) => {
      if (mode === 'vowels') return vowel(letter) ? '_' : letter
      if (mode === 'consonants') return vowel(letter) ? letter : '_'
      if (mode === 'initials') return i === 0 ? letter : i === 1 ? '_' : ' _'
      return i === 0 || i === letters.length - 1 ? letter : '_'
    }).join('')
  })
}

export function gridTracks(frame, cards = frame.cards) {
  const tracks = Array.from({ length: frame.rows }, () => frame.columns.map(() => []))
  for (const card of cards) tracks[card.row]?.[card.col]?.push(card)
  return tracks
}

export function speak(text, onError) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    onError?.('Spanish audio is unavailable in this browser.')
    return
  }
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = 'es-ES'
  const voices = window.speechSynthesis.getVoices()
  speech.voice = voices.find(voice => voice.lang === 'es-ES') ?? voices.find(voice => voice.lang.startsWith('es')) ?? null
  if (!speech.voice && voices.length) {
    onError?.('Install a Spanish voice in your device settings to use audio.')
    return
  }
  speech.rate = 0.88
  speech.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) onError?.('Spanish audio could not play. Check your device’s speech voices.')
  }
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(speech)
}
