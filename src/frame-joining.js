import { baseLanguage } from './languages.js'
import { makeCard } from './model.js'

export function canJoinCards(source, destination) {
  return source && destination && source.id !== destination.id &&
    [source, destination].every(card => card.target.trim() && card.english.trim())
}

function inSentenceOrder(source, destination) {
  return source.row === destination.row && source.col < destination.col
    ? [source, destination] : [destination, source]
}

function joinText(first, next, comma = false) {
  return first.trim() + (comma && !/[,;:]$/.test(first.trim()) ? ', ' : ' ') + next.trim()
}

export function joinedText(source, destination, lang) {
  const [first, next] = inSentenceOrder(source, destination)
  const splitSentence = /[.!?…]$/.test(first.target.trim())
  const lowercase = next.lowercaseWhenJoined ||
    baseLanguage(lang) === 'es' && /^(?:es|son|era|eran|fue|fueron|será|serán|sería|serían|está|están|hay)\b/iu.test(next.target.trim())
  const right = lowercase && !splitSentence
    ? next.target.trim().replace(/^\p{Lu}(?=\p{Ll})/u, letter => letter.toLowerCase())
    : next.target
  return {
    target: joinText(first.target, right, first.commaAfter),
    english: joinText(first.english, next.english, first.commaAfter),
  }
}

function joinedCard(source, destination, lang) {
  const [first, next] = inSentenceOrder(source, destination)
  const { target, english } = joinedText(source, destination, lang)
  const picture = destination.image ? destination : source
  return {
    ...makeCard(target, english, destination.col, destination.row),
    ...(picture.image ? { image: picture.image, imagePage: picture.imagePage } : {}),
    ...(first.lowercaseWhenJoined ? { lowercaseWhenJoined: true } : {}),
    ...(next.commaAfter ? { commaAfter: true } : {}),
  }
}

function removeEmptyColumn(frame, col) {
  if (frame.cards.some(card => card.col === col)) return frame
  return {
    ...frame,
    columns: frame.columns.filter((_, index) => index !== col),
    cards: frame.cards.map(card => card.col > col ? { ...card, col: card.col - 1 } : card),
  }
}

export function joinFrameCards(frame, source, destination) {
  if (!canJoinCards(source, destination)) return frame
  const card = joinedCard(source, destination, frame.lang)
  return removeEmptyColumn({
    ...frame,
    cards: frame.cards.filter(item => item.id !== source.id)
      .map(item => item.id === destination.id ? card : item),
  }, source.col)
}

export function columnMerge(frame, source, destination) {
  if (!canJoinCards(source, destination) || Math.abs(source.col - destination.col) !== 1) return null
  const left = Math.min(source.col, destination.col)
  const right = left + 1
  const rows = new Map()
  for (const card of frame.cards) {
    if (card.col !== left && card.col !== right) continue
    if (!rows.has(card.row)) rows.set(card.row, [[], []])
    rows.get(card.row)[card.col - left].push(card)
  }
  let count = 0
  for (const [before, after] of rows.values()) {
    if (!before.length || !after.length || ![...before, ...after].every(card => card.target.trim() && card.english.trim())) return null
    count += before.length * after.length
  }
  // Avoid creating a large Cartesian product in the browser's saved frame.
  return count <= 2000 ? { left, right, rows, count } : null
}

export function mergeFrameColumns(frame, source, destination) {
  const plan = columnMerge(frame, source, destination)
  if (!plan) return frame
  const { left, right, rows } = plan
  const cards = [...rows.values()].flatMap(([before, after]) => before.flatMap(first =>
    after.map(next => ({ ...joinedCard(next, first, frame.lang), col: left }))))
  const columns = frame.columns.map((column, index) => index === left ? frame.columns[destination.col] : column)
  return removeEmptyColumn({
    ...frame, columns,
    cards: [...frame.cards.filter(card => card.col !== left && card.col !== right), ...cards],
  }, right)
}
