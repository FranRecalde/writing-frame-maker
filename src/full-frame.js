import { makeCard } from './model.js'

// One card can stand for several pasted phrases, for example a pronoun and verb that German swaps round.
export const entryIds = entry => entry.ids ?? [entry.id]

// Choose the rows that place the most phrases, stopping when another row would add almost nothing.
const averageId = part => part.entries.reduce((sum, entry) => sum + entryIds(entry)[0], 0) / part.entries.length
// Vocabulary is normally pasted in sentence order, so columns that run backwards are probably a poor match.
// Phrases that appear a second time, such as both halves of a comparison, are not counted.
const backwards = row => {
  const seen = new Set()
  // A time phrase may open a sentence wherever it was pasted.
  const cells = row.cells.filter((part, i) => {
    if (!i && part.slot === 'time') return false
    const ids = part.entries.flatMap(entryIds)
    const repeated = ids.every(id => seen.has(id))
    ids.forEach(id => seen.add(id))
    return !repeated
  })
  return cells.filter((part, i) => i && averageId(part) < averageId(cells[i - 1])).length / Math.max(1, cells.length - 1)
}

export function coveringRows(rows, limit = 6) {
  const used = new Set()
  const chosen = []
  const ids = row => new Set(row.cells.flatMap(part => part.entries.flatMap(entryIds)))
  const candidates = [...new Map(rows.map(row => [row.cells.map(part => part.entries.map(entry => entryIds(entry).join('+') + entry.target).join(',')).join('|'), row])).values()]
    .map(row => ({ row, ids: [...ids(row)], backwards: backwards(row) }))
  while (chosen.length < limit) {
    let best = null
    let value = 0
    for (const candidate of candidates) {
      const fresh = candidate.ids.filter(id => !used.has(id)).length
      const score = fresh * (1 - candidate.backwards) - candidate.row.cells.length * 0.15 + candidate.row.priority * 0.05 +
        // Matching rows, such as el pelo and los ojos, are easier to read than one long and one short.
        (chosen.some(row => row.label === candidate.row.label && row.cells.length === candidate.row.cells.length || row.cells.length === candidate.row.cells.length && entryIds(row.cells[0].entries[0])[0] === entryIds(candidate.row.cells[0].entries[0])[0]) ? 0.8 : 0)
      if (fresh && score > value) { best = candidate; value = score }
    }
    if (!best || chosen.length && value < 0.4) break
    chosen.push(best.row)
    best.ids.forEach(id => used.add(id))
  }
  // A colour row for the dog needs one for the cat as well, even though the colours are already placed.
  for (const row of [...chosen]) {
    if (!row.family) continue
    const shape = item => item.family + item.cells.map(part => part.slot).join()
    for (const other of rows) {
      if (chosen.length >= limit || shape(other) !== shape(row) || chosen.some(item => item.family === row.family && item.variant === other.variant)) continue
      const best = rows.filter(item => shape(item) === shape(row) && item.variant === other.variant)
        .sort((a, b) => ids(b).size - ids(a).size)[0]
      chosen.splice(chosen.indexOf(row) + 1, 0, best)
    }
  }
  return chosen
}

// Rows in the full frame follow different patterns, so each column is numbered by its place in the sentence.
export function fullProposal(rows, entries, slots, lang, langName) {
  const parts = rows.map(row => ({ ...row, cells: row.cells.map((part, i) => ({ ...part, title: slots[part.slot], slot: i })) }))
  const width = Math.max(...parts.map(row => row.cells.length))
  const columns = Array.from({ length: width }, (_, i) => {
    const found = [...new Map(parts.flatMap(row => row.cells[i] ? [[row.cells[i].title[0], row.cells[i].title]] : [])).values()]
    return found.length === 1 ? { title: found[0][0], role: found[0][1] } : { title: 'Sentence part ' + (i + 1), role: 'custom' }
  })
  const used = new Set(rows.flatMap(row => row.cells.flatMap(part => part.entries.flatMap(entryIds))))
  const cards = rows.flatMap((row, i) => row.cells.flatMap((part, col) => part.entries.map(entry => ({
    ...makeCard(entry.target, entry.english, col, i),
    ...(part.slot === 'condition' ? { commaAfter: true } : {}),
    ...(entry.exampleTarget ? { exampleTarget: entry.exampleTarget } : {}),
    lowercaseWhenJoined: col > 0 && part.slot !== 'name' && entry.kind !== 'name',
    ...entry.card,
  }))))
  return { id: 'full', labels: rows.map(row => row.label), used: used.size,
    frame: { name: 'My sentence builder', lang, langName, rows: rows.length, columns, cards,
      wordBank: entries.filter(entry => !used.has(entry.id)).map(({ target, english }) => ({ target, english })) } }
}

// Adds the full frame when it uses more of the list than the layouts a language already offers.
export function withFullFrame(layouts, rows, entries, slots, lang, langName) {
  const full = coveringRows(rows)
  if (!full.length) return layouts
  const layout = fullProposal(full, entries, slots, lang, langName)
  // A row with a single unfinished column is only a list, so it does not count against the full frame.
  const placed = item => {
    const single = item.labels.flatMap((label, i) => new Set(item.frame.cards.filter(card => card.row === i).map(card => card.col)).size < 2 && label !== 'Complete sentences' ? [i] : [])
    return item.used - item.frame.cards.filter(card => single.includes(card.row)).length
  }
  if (layout.used <= Math.max(0, ...layouts.map(placed))) return layouts
  if (layouts.some(placed)) return [...layouts, layout]
  const quick = { ...fullProposal(full.slice(0, 1), entries, slots, lang, langName), id: 'quick' }
  return full.length > 1 ? [quick, layout] : [quick]
}

// Every combination of an opening, a main clause and an ending.
export function rowBuilder(openings, endings, { maximum = 5, tenseOf } = {}) {
  const rows = []
  const add = (label, parts, { priority = 3, max = maximum, family, variant } = {}) => {
    const cells = parts.filter(Boolean)
    if (cells.length < 2 || cells.length > max || cells.some(part => !part.entries.length)) return
    rows.push({ label, cells, priority, family, variant })
  }
  const sentences = (label, core, options = {}) => {
    if (core.some(part => part && !part.entries.length)) return
    const parts = core.filter(Boolean)
    // Verbs of different tenses go on separate rows, so each row can take the time phrases that suit it.
    const main = parts.findIndex(part => part.slot === 'verb')
    if (tenseOf && main >= 0 && !options.tense) {
      for (const [tense, same] of Map.groupBy(parts[main].entries, tenseOf)) {
        sentences(label, parts.map((part, i) => i === main ? { ...part, entries: same } : part), { ...options, tense })
      }
      return
    }
    const used = parts.flatMap(part => part.entries.flatMap(entryIds))
    for (const start of options.closedStart ? [[]] : openings(used, options)) {
      for (const end of options.closed ? [[]] : endings(used, options)) if (!overlap(start, end)) add(label, [...start, ...parts, ...end], options)
    }
  }
  return { rows, add, sentences }
}
// The same phrase should not open and close one sentence.
const idsOf = parts => parts.flatMap(part => part.entries.flatMap(entryIds))
const overlap = (start, end) => { const ids = idsOf(start); return idsOf(end).some(id => ids.includes(id)) }
export const cell = (slot, entries) => ({ slot, entries })
export const without = (list, used) => list.filter(entry => !entryIds(entry).some(id => used.includes(id)))
export const later = (list, marker) => {
  if (!marker) return list
  const found = list.filter(entry => entryIds(entry)[0] > entryIds(marker)[0])
  return found.length ? found : list
}
