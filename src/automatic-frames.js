import { phrase } from './activities.js'
import { baseLanguage, englishColumnTitle } from './languages.js'
import { gridTracks, makeCard, organiseLocally, parseVocabulary } from './model.js'
import { suggestFrenchFrames } from './french-frames.js'
import { suggestGermanFrames } from './german-frames.js'
import { suggestSpanishFrames } from './spanish-frames.js'
import { savedPatternLayouts } from './sentence-patterns.js'

const minimum = 3
const maximum = 5
const emptyColumn = { title: 'Add a phrase', role: 'custom' }

function compressTrack(track, lang) {
  const reasonPart = column => /^(?:Reason|Strength of comment|Description in the comment|Comment starter)/.test(column.title)
  while (track.length >= maximum) {
    const candidates = track.slice(0, -1).map(({ column, cards }, index) => {
      const next = track[index + 1]
      const formatting = [...cards, ...next.cards].some(card =>
        card.englishBeforeNoun || card.englishAfterObject || card.englishAfterVerb || card.englishVerbFirst)
      return { index, size: cards.length * next.cards.length, reason: reasonPart(column) && reasonPart(next.column), formatting }
    })
    candidates.sort((a, b) => Number(a.formatting) - Number(b.formatting) ||
      Number(b.reason) - Number(a.reason) || a.size - b.size || b.index - a.index)
    const { index, reason } = candidates[0]
    if (track.length === maximum && !reason) break
    const [left, right] = track.slice(index, index + 2)
    const leftSize = left.cards.length
    const rightSize = right.cards.length
    const count = leftSize * rightSize
    // Keep every original choice represented when a large product has to be sampled.
    const limit = Math.min(count, Math.max(48, leftSize, rightSize))
    const pairs = new Set()
    for (let i = 0; i < Math.max(leftSize, rightSize); i++) pairs.add((i % leftSize) * rightSize + i % rightSize)
    for (let i = 0; pairs.size < limit; i++) pairs.add(i)
    const cards = [...pairs].map(pair => {
      const first = left.cards[Math.floor(pair / rightSize)]
      const next = right.cards[pair % rightSize]
      const parts = [first, next]
      const { image, imagePage } = first.image ? first : next
      const text = phrase(parts, 'target', -1, lang)
      const english = phrase(parts, 'english', -1, lang)
      return {
        ...makeCard(text, english, index, first.row),
        ...(image ? { image, imagePage } : {}),
        ...((first.exampleTarget || next.exampleTarget) ? { exampleTarget: phrase(parts.map(card =>
          card.exampleTarget ? { ...card, target: card.exampleTarget } : card), 'target', -1, lang) } : {}),
        lowercaseWhenJoined: first.lowercaseWhenJoined,
        commaAfter: next.commaAfter,
        commaAfterTarget: next.commaAfterTarget,
        commaBeforeTarget: first.commaBeforeTarget,
        question: first.question || next.question,
        englishBeforeNoun: first.englishBeforeNoun,
        englishAfterObject: next.englishAfterObject,
        englishAfterVerb: first.englishAfterVerb && next.englishAfterVerb,
        englishVerbFirst: first.englishVerbFirst || next.englishVerbFirst,
      }
    })
    const column = reason ? { title: 'Reason or comment', role: 'reason-clause' } : {
      title: left.column.title === right.column.title ? left.column.title : left.column.title + ' + ' + right.column.title,
      role: left.column.role === right.column.role ? left.column.role : 'custom',
    }
    track.splice(index, 2, { column, cards })
  }
  return track
}

export function shapeAutomaticFrame(frame) {
  const columns = frame.columns.map(column => ({
    ...column, title: englishColumnTitle(column.title, column.role, frame.lang),
  }))
  if (columns.length <= maximum) {
    return { ...frame, columns: [...columns, ...Array(Math.max(0, minimum - columns.length)).fill(emptyColumn)] }
  }
  const tracks = gridTracks(frame).map(track =>
    compressTrack(track.flatMap((cards, index) => cards.length ? [{ column: columns[index], cards }] : []), frame.lang))
  const width = Math.max(minimum, ...tracks.map(track => track.length))
  const headings = Array.from({ length: width }, (_, index) => {
    const definitions = tracks.flatMap(track => track[index] ? [track[index].column] : [])
    const [first] = definitions
    if (!first) return emptyColumn
    return definitions.every(column => column.title === first.title) ? first : { title: 'Sentence part ' + (index + 1), role: 'custom' }
  })
  return { ...frame, columns: headings, cards: tracks.flatMap(track =>
    track.flatMap(({ cards }, col) => cards.map(card => ({ ...card, col })))) }
}

function isFrenchPaste(pairs) {
  const french = /^(?:j['’](?:aime|écout\p{L}*|ai|habite)|je (?:vais|voudrais|suis|n['’]aime)|nous (?:avons|sommes)|quand j['’]|parce qu(?:e\b|['’])|c['’]était|ce (?:sera|serait)|cela a été)\b/iu
  const spanish = /^(?:me (?:gusta|encanta)|yo |porque\b|cuando\b|(?:no )?(?:juego|quiero|escucho)|pienso que)\b/iu
  const beginnings = new Set(pairs.map(([target]) => target.trim().toLowerCase()))
  return [...beginnings].filter(text => french.test(text)).length >= 3 && ![...beginnings].some(text => spanish.test(text))
}

function isGermanPaste(pairs) {
  const beginnings = new Set(pairs.map(([target]) => target.trim().toLowerCase()))
  const german = /^(?:ich\s+\p{L}+|(?:weil|obwohl)\s+\p{L}+|am wochenende\b|nach der schule\b|in den ferien\b)/u
  const spanish = /^(?:me (?:gusta|encanta)|yo |porque\b|cuando\b|(?:no )?(?:juego|quiero|escucho)|pienso que)\b/u
  return [...beginnings].filter(target => german.test(target)).length >= 3 &&
    ![...beginnings].some(target => spanish.test(target))
}

export function buildAutomaticFrames(input, language, name, patterns = []) {
  let pairs = parseVocabulary(input, language, name)
  let detected = false
  let lang = language
  if (baseLanguage(language) === 'es' && !name) {
    const targetFirst = parseVocabulary(input, 'fr')
    if (isFrenchPaste(targetFirst)) lang = 'fr'
    else if (isGermanPaste(targetFirst)) lang = 'de'
    detected = lang !== language
    if (detected) pairs = targetFirst
  }
  const suggest = { es: suggestSpanishFrames, fr: suggestFrenchFrames, de: suggestGermanFrames }[baseLanguage(lang)]
  if (!suggest) {
    const frame = shapeAutomaticFrame(organiseLocally(pairs, lang, name))
    const quick = { id: 'quick', frame: { ...frame, wordBank: [] }, labels: ['Automatic layout'], used: pairs.length }
    const saved = savedPatternLayouts(patterns, pairs, lang, name, [quick])
    return saved.length ? { detected, layouts: [...saved, quick] } : { frame }
  }
  const suggested = suggest(pairs, lang, name)
  const seen = new Set()
  const layouts = []
  for (const layout of suggested) {
    const frame = shapeAutomaticFrame(layout.frame)
    const key = JSON.stringify(gridTracks(frame).map(track => track.map(cards => cards.map(({ target, english }) => [target, english]))))
    if (seen.has(key)) continue
    seen.add(key)
    layouts.push({ ...layout, frame })
  }
  return { detected, layouts: [...savedPatternLayouts(patterns, pairs, lang, name, layouts), ...layouts] }
}
