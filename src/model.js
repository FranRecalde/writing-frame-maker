import { lessons } from './vocabulary.js'
import { baseLanguage, englishColumnTitle, heading, languageName, roleIds, validLanguage } from './languages.js'
import { arasaacResult, reducePhrase } from './images.js'

export const masks = [
  ['full', 'Full text'], ['vowels', 'Vowels missing'], ['consonants', 'Consonants missing'],
  ['initials', 'Initials only'], ['ends', 'First and last letter'], ['hidden', 'Hidden'],
]
export const colors = ['lavender', 'mint', 'peach', 'yellow', 'rose']
export const slug = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const makeCard = (target = '', english = '', col = 0, row = 0, searchKeyword = reducePhrase(english)) =>
  ({ id: crypto.randomUUID(), target, english, col, row, searchKeyword })

export function loadSample(index, lang = 'es', langName) {
  const { name, groups } = lessons[index]
  const code = baseLanguage(lang)
  const languageIndex = ['es', 'fr', 'de'].indexOf(code)
  if (languageIndex < 0) return null
  const ordered = code === 'de' && index === 0 ? [groups[0], groups[2], groups[1], ...groups.slice(3)] : groups
  return {
    name, lang, langName, rows: 1,
    columns: ordered.map(({ title, role }) => ({ title: title ?? heading(role), role })),
    cards: ordered.flatMap(({ pairs }, col) => pairs.map(pair => makeCard(pair[languageIndex + 1], pair[0], col))),
  }
}

export const sampleText = frame => frame.cards.map(card => card.target + ' = ' + card.english).join('\n')

const pastRoles = { Opinions: 'opinion-verb', 'Time phrases': 'time-phrase', Actions: 'infinitive',
  'Who or where': 'prep-phrase', Reasons: 'reason-clause', Extensions: 'connective', Custom: 'custom' }

export function migrateFrame({ tense, pattern, ...frame }) {
  const lang = validLanguage(frame.lang) ? frame.lang : 'es'
  return {
    ...frame, lang,
    columns: frame.columns.map(({ kind, ...col }) => {
      const role = roleIds.includes(col.role) ? col.role : pastRoles[kind] ?? 'custom'
      return { ...col, title: englishColumnTitle(col.title, role, lang), role }
    }),
    cards: frame.cards.map(({ spanish, ...card }) => ({
      ...card, target: card.target ?? spanish ?? '', english: card.english ?? '',
      searchKeyword: spanish !== undefined ? reducePhrase(card.english) : card.searchKeyword ?? reducePhrase(card.english),
      image: card.image?.providerKey || card.image == null ? card.image :
        arasaacResult(card.image.id ?? String(card.image.url ?? '').match(/pictograms\/(\d+)/)?.[1], card.image.url),
    })),
  }
}

function spanishLanguageSignal(text) {
  const words = (text.toLowerCase().match(/\p{L}+/gu) ?? [])
  const spanish = /^(?:yo|tú|él|ella|nosotros|mi|mis|el|la|los|las|una|unas|un|unos|y|que|porque|es|son|tiene|lleva|hace|gusta|pienso|diría|sería|soy|hay|para|por|del|quien)$/
  const english = /^(?:i|my|our|your|he|she|they|we|it|the|as|is|are|am|has|think|say|that|would|who|where|because|and|with|than|have|some|wears|favourite|favorite|english|spanish|someone|less|more|from|this|can|could|should|there)$/
  const lexical = words.reduce((score, word) => score + Number(spanish.test(word)) - Number(english.test(word)), 0)
  return lexical + (/[áéíóúñü¿¡]|\p{L}\/a(?:s)?\b/iu.test(text) ? 3 : 0)
}

export function parseVocabulary(input, lang = 'es', name, { partial = false } = {}) {
  const label = languageName(lang, name)
  const pairs = []
  const doubleEquals = new Map()
  let pending = []
  const unquote = text => text.trim().replace(/^"|"$/g, '').replace(/""/g, '"')
  const flush = () => {
    if (!partial && pending.length % 2) throw new Error('One line has no translation. Add its English pair and try again.')
    for (let i = 0; i + 1 < pending.length; i += 2) pairs.push([pending[i], pending[i + 1]])
    pending = []
  }
  for (const raw of input.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const double = /^(?:es|fr|de)$/.test(baseLanguage(lang)) ? /\s*==\s*/.exec(line) : null
    const match = double ?? /\t+|\s*=\s*|\s*\|\s*/.exec(line) ?? /\s+[–—-]\s+/.exec(line) ??
      /,(?=(?:[^"]*"[^"]*")*[^"]*$)/.exec(line)
    if (!match) {
      pending.push(unquote(line))
      continue
    }
    flush()
    const right = line.slice(match.index + match[0].length)
    const sides = [unquote(line.slice(0, match.index)), unquote(double ? right.replace(/\\$/, '') : right)]
    if (sides.some(side => !side)) {
      if (partial) continue
      throw new Error('Each vocabulary pair needs ' + label + ' and English text.')
    }
    if (double && baseLanguage(lang) === 'es') doubleEquals.set(sides, spanishLanguageSignal(sides[0]) - spanishLanguageSignal(sides[1]))
    pairs.push(sides)
  }
  flush()
  if (!partial && !pairs.length) throw new Error('Paste at least one ' + label + ' and English pair.')
  // Use the list to orient ambiguous pairs, such as names or isolated adjectives.
  const direction = [...doubleEquals.values()].reduce((sum, score) => sum + Math.sign(score), 0)
  for (const [pair, score] of doubleEquals) {
    if ((Math.abs(score) >= 3 || !direction ? score : direction) < 0) pair.reverse()
  }
  return pairs
}

const rules = {
  es: [
    /^(ayer|hoy|manana|anoche|el (lunes|martes|miercoles|jueves|viernes|sabado|domingo|ano pasado|verano pasado|proximo)|los fines de semana|despues de clase|todos los dias|normalmente|a veces|la (semana|primavera)|este|durante|cuando|en (verano|invierno|otono))\b/,
    /^(?:no )?(me (gusta|encanta|interesa|gustaba|gustaria)|odio|prefiero|creo que|pienso que)\b/,
    /^(con|en|cerca de|al lado de|a casa|para|desde|sin)\b/,
    /^(porque|ya que|puesto que)\b/,
    /^(ademas|tambien|sin embargo|pero|por eso|y|aunque|o)\b/,
    /^(el|la|los|las|un|una|unos|unas|mi|mis)\b/,
    /^\p{L}+(?:ar|er|ir)(?:se)?\b/u,
  ],
  fr: [
    /^(hier|aujourd'hui|demain|le (week-end|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)|l'(ete|hiver|annee)|en (ete|hiver|automne)|au printemps|apres l'ecole|pendant|d'habitude|parfois|chaque|tous les)\b/,
    /^(j'(aime|adore|apprecie)|je (prefere|deteste|n'aime|n'adore|pense|crois))\b/,
    /^(avec|a|au|aux|en|dans|chez|pres de|sans|pour|sous|sur)\b/,
    /^(parce que\b|parce qu'|car\b|puisque\b|puisqu')/,
    /^(et|mais|ou|pourtant|cependant|donc|aussi|en plus)\b/,
    /^(un|une|des|le|la|les|l'|du|mon|ma|mes)(?=\s|')|^l'/,
    /^\p{L}+(?:er|ir|re)\b/u,
  ],
  de: [
    /^(gestern|heute|morgen|letzte[nmsr]?|am (wochenende|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|im (sommer|winter|herbst|fruhling)|in den ferien|nach der schule|normalerweise|manchmal|jeden|jede)\b/,
    /^(ich (mag|liebe|hasse|bevorzuge|mochte|will|kann|finde|ziehe)|mir gefallt)\b/,
    /^(mit|bei|zu|zum|zur|in|im|an|am|auf|unter|ohne|neben|fur|vor|hinter)\b/,
    /^(weil|denn|da)\b/,
    /^(und|aber|oder|doch|deshalb|ausserdem|trotzdem|sondern)\b/,
    /^(der|die|das|ein|eine|einen|dem|den|mein|meine)\b/,
    /(?:en|ern|eln)$/,
  ],
}
const ruleRoles = ['time-phrase', 'opinion-verb', 'prep-phrase', 'reason-clause', 'connective', 'noun-phrase', 'infinitive']
export function infer(target, lang = 'es', english = '') {
  const value = slug(target).toLowerCase().trim().replace(/^[¡¿]/, '').replace(/’/g, "'")
  const en = english.toLowerCase().trim()
  const match = rules[baseLanguage(lang)]?.findIndex(rule => rule.test(value)) ?? -1
  if (/^(very|rather|quite|really|extremely|too|a bit|so|fairly)$/.test(en)) return 'intensifier'
  if (/^(not|never|nothing|no one|nobody|neither|no longer|none|not at all|no)$/.test(en)) return 'negation'
  if (match >= 0 && match < 6) return ruleRoles[match]
  if (/^because\b/.test(en)) return 'reason-clause'
  if (/^(and|but|or|however|although)\b/.test(en)) return 'connective'
  if (/^(i|you|he|she|we|they|it)\s/.test(en) || /^(je|j'|tu|il|elle|nous|vous|ils|elles|ich|du|er|sie|wir|ihr)\b/.test(value)) return 'subject-verb'
  if (match === 6 || /^to\s+\p{L}/u.test(en)) return 'infinitive'
  if (/^(a|an|the|my|your|some)\s/.test(en)) return 'noun-phrase'
  if (/^(with|at|in|near|under|beside|from|without|on|by)\s/.test(en)) return 'prep-phrase'
  if (/^[\p{L}-]+$/u.test(value) && /^(fun|interesting|easy|difficult|boring|good|bad|big|small|relaxing|happy|tired|new|old|beautiful|long|short|nice|quick|slow|kind|expensive|cheap|green|red|blue)$/.test(en)) return 'adjective'
  // A bare noun: German capitalises nouns; otherwise a one- or two-word English noun with no verb.
  const words = target.trim().split(/\s+/)
  if (baseLanguage(lang) === 'de' && words.length <= 3 && /^\p{Lu}/u.test(words.at(-1))) return 'noun-phrase'
  if (/^\p{L}+(?:\s\p{L}+)?$/u.test(en) && !/^(i|you|he|she|we|they|it)$/.test(en)) return 'noun-phrase'
  return 'custom'
}

export function organiseLocally(pairs, lang = 'es', langName) {
  const complete = ([target]) => /^[¡¿]?\p{Lu}.*[.!?]$/u.test(target) || /^(hola[,!.]|en .+\b(hay|tiene|está)\b)/i.test(target)
  const completeSentences = pairs.every(complete)
  const assigned = pairs.map(([target, english]) => completeSentences ? 'custom' : infer(target, lang, english))
  const german = baseLanguage(lang) === 'de'
  const order = ['time-phrase', 'opinion-verb', 'subject-verb', 'negation', 'intensifier',
    ...(german ? ['prep-phrase', 'infinitive'] : ['infinitive', 'prep-phrase']),
    'noun-phrase', 'adjective', 'custom', 'reason-clause', 'connective'].filter(role => assigned.includes(role))
  return { name: 'My sentence builder', lang, langName, rows: 1,
    columns: order.map(role => ({ title: heading(role), role })),
    cards: pairs.map(([target, english], i) => makeCard(target, english, order.indexOf(assigned[i]))),
  }
}

export function maskText(text, mode) {
  if (mode === 'hidden' || mode === 'pictures') return ''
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

export function matchingVoices(lang, voices = globalThis.speechSynthesis?.getVoices() ?? []) {
  const exact = voice => voice.lang.toLowerCase() === lang.toLowerCase()
  return voices.filter(voice => baseLanguage(voice.lang) === baseLanguage(lang)).sort((a, b) => Number(exact(b)) - Number(exact(a)))
}

export function speak(text, lang, { onError, onStart, onEnd, rate = 0.88, voiceURI, name } = {}) {
  const synth = globalThis.speechSynthesis
  const label = languageName(lang, name)
  if (!synth || !globalThis.SpeechSynthesisUtterance) {
    onError?.(label + ' audio is unavailable in this browser.')
    return false
  }
  const voices = matchingVoices(lang)
  const voice = voices.find(item => item.voiceURI === voiceURI) ?? voices[0]
  if (!voice) {
    onError?.('Install a ' + label + ' voice in your device settings.')
    return false
  }
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = voice.lang
  speech.voice = voice
  speech.rate = rate
  speech.onstart = onStart
  speech.onend = onEnd
  speech.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) onError?.(label + ' audio could not play. Check your device’s speech voices.')
  }
  synth.speak(speech)
  return true
}
