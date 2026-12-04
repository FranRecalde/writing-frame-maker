import { pairKey } from './keywords.js'
import { gridTracks, makeCard, slug } from './model.js'

export function sentencePattern(frame, row) {
  const track = gridTracks(frame)[row]
  return track.flatMap((cards, col) => {
    const examples = cards.filter(card => card.target.trim() && card.english.trim()).map(({
      target, english, lowercaseWhenJoined, commaAfter, commaAfterTarget, commaBeforeTarget,
      englishBeforeNoun, englishAfterObject, englishAfterVerb, englishVerbFirst, englishOmit, question,
    }) => ({
      target, english, lowercaseWhenJoined, commaAfter, commaAfterTarget, commaBeforeTarget,
      englishBeforeNoun, englishAfterObject, englishAfterVerb, englishVerbFirst, englishOmit, question,
    }))
    return examples.length ? [{ ...frame.columns[col], examples }] : []
  })
}

export function savedPatternLayouts(patterns, pairs, lang, langName, layouts) {
  const eligible = patterns.filter(pattern => pattern.lang.toLowerCase() === lang.toLowerCase())
  if (!eligible.length) return []
  const input = new Map(pairs.map(([target, english]) => {
    const pair = { target, english }
    return [pairKey(pair), pair]
  }))
  const byEnglish = Map.groupBy(input.values(), pair => slug(pair.english.trim()))
  const automaticCards = new Set(layouts.flatMap(layout => layout.frame.cards.map(pairKey)))
  return eligible.flatMap(pattern => {
    const columns = pattern.slots.map(({ title, role }) => ({ title, role }))
    const matches = layouts.filter(layout => layout.frame.rows === 1).map(layout => ({
      layout,
      track: gridTracks(layout.frame)[0].flatMap((cards, col) =>
        cards.length ? [{ cards, ...layout.frame.columns[col] }] : []),
    })).filter(({ track }) => track.length === columns.length && track.every(({ role, title }, col) =>
      role === columns[col].role && (role !== 'custom' || title === columns[col].title)))
    const match = matches.sort((a, b) => b.layout.used - a.layout.used)[0]
    const assigned = new Set()
    const placed = pattern.slots.map(slot => slot.examples.flatMap(example => {
      const key = pairKey(example)
      const pair = input.get(key)
      if (pair) {
        assigned.add(key)
        return [{ ...example, ...pair }]
      }
      // The automatic rules may have changed word order, punctuation or split a clause.
      // Recover an edited pattern's transformed card only when its input is unambiguous.
      const sameGloss = byEnglish.get(slug(example.english.trim()))
      if (!automaticCards.has(key) || sameGloss?.length !== 1) return []
      assigned.add(pairKey(sameGloss[0]))
      assigned.add(key)
      return [example]
    }))
    const cells = placed.map((examples, col) => {
      const cards = (match?.track[col].cards ?? []).filter(card => !assigned.has(pairKey(card))).concat(examples)
      return cards.map(card => ({ ...makeCard(card.target, card.english), ...card, col, row: 0 }))
    })
    if (cells.some(cards => !cards.length)) return []
    const unused = match?.layout.frame.wordBank ?? [...input.values()]
    const wordBank = unused.filter(pair => !assigned.has(pairKey(pair)))
    return [{
      id: pattern.id, title: pattern.name, description: 'Your saved column order.',
      used: input.size - wordBank.length, labels: [pattern.name],
      frame: { name: pattern.name, lang, langName, rows: 1, columns, cards: cells.flat(), wordBank },
    }]
  })
}
