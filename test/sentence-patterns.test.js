import assert from 'node:assert/strict'
import test from 'node:test'
import { sentence } from '../src/activities.js'
import { buildAutomaticFrames } from '../src/automatic-frames.js'
import { gridTracks, makeCard } from '../src/model.js'
import { sentencePattern } from '../src/sentence-patterns.js'

test('a saved track keeps manually chosen column placements and uses only matching input', () => {
  const frame = {
    lang: 'es', rows: 2,
    columns: [{ title: 'Activity', role: 'custom' }, { title: 'Opinion', role: 'custom' }],
    cards: [
      makeCard('Juego al tenis', 'I play tennis', 0, 0), makeCard('Es genial', 'It is great', 1, 0),
      makeCard('Leo', 'I read', 0, 1), makeCard('Es relajante', 'It is relaxing', 1, 1),
    ],
  }
  const patterns = [{ id: 'tennis', name: 'Free time opinion', lang: 'es', slots: sentencePattern(frame, 0) }]
  const input = 'Es genial = It is great\nLeo = I read\nJuego al tenis = I play tennis'
  const [saved] = buildAutomaticFrames(input, 'es', undefined, patterns).layouts
  assert.equal(saved.id, 'tennis')
  assert.deepEqual(saved.frame.columns, frame.columns)
  assert.deepEqual(gridTracks(saved.frame)[0].map(cards => cards.map(card => card.target)), [['Juego al tenis'], ['Es genial']])
  assert.deepEqual(saved.frame.wordBank, [{ target: 'Leo', english: 'I read' }])
  assert.ok(buildAutomaticFrames('Es genial = It is great', 'es', undefined, patterns).layouts.every(layout => layout.id !== saved.id))
  assert.ok(buildAutomaticFrames(input, 'fr', undefined, patterns).layouts.every(layout => layout.id !== saved.id))
})

test('a matching automatic German structure reuses a saved pattern with fresh vocabulary', () => {
  const input = 'am Wochenende = at the weekend\nIch spiele Fußball = I play football\nweil es Spaß macht = because it is fun'
  const source = buildAutomaticFrames(input, 'de').layouts.find(layout => layout.id === 'stretch').frame
  const slots = sentencePattern(source, 0)
  slots[1].title = 'My action'
  const patterns = [{ id: 'german', name: 'Hobbies with a reason', lang: 'de', slots }]
  const fresh = 'nach der Schule = after school\nIch höre Musik = I listen to music\nweil es interessant ist = because it is interesting'
  const [saved] = buildAutomaticFrames(fresh, 'de', undefined, patterns).layouts
  assert.equal(saved.id, 'german')
  assert.equal(saved.frame.columns[1].title, 'My action')
  const [row] = gridTracks(saved.frame)
  assert.equal(sentence(row.map(cards => cards[0]), 'de').target, 'Nach der Schule höre ich Musik, weil es interessant ist.')
  assert.deepEqual(saved.frame.wordBank, [])
})

test('an edited pattern retains a transformed action and a manually placed column on rebuilding', () => {
  const input = 'am Wochenende = at the weekend\nIch spiele Fußball = I play football\nweil es Spaß macht = because it is fun\nDas finde ich gut = I think that is good'
  const source = buildAutomaticFrames(input, 'de').layouts.find(layout => layout.id === 'quick').frame
  const edited = {
    ...source,
    columns: [...source.columns, { title: 'My opinion', role: 'custom' }],
    cards: [...source.cards, makeCard('Das finde ich gut', 'I think that is good', 3, 0)],
  }
  const patterns = [{ id: 'edited', name: 'Hobbies with my opinion', lang: 'de', slots: sentencePattern(edited, 0) }]
  const [saved] = buildAutomaticFrames(input, 'de', undefined, patterns).layouts
  assert.equal(saved.id, 'edited')
  assert.deepEqual(gridTracks(saved.frame)[0].map(cards => cards[0].target),
    ['am Wochenende', 'spiele ich Fußball', 'weil es Spaß macht', 'Das finde ich gut'])
  assert.deepEqual(saved.frame.wordBank, [])
})
