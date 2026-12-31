import test from 'node:test'
import assert from 'node:assert/strict'
import { columnMerge, joinedText, joinFrameCards, mergeFrameColumns } from '../src/frame-joining.js'
import { gridTracks, loadSample, makeCard, migrateFrame } from '../src/model.js'

const columns = ['Reason', 'Reason verb', 'Description'].map(title => ({ title, role: 'custom' }))
const frame = (...cards) => ({ lang: 'es', columns, rows: 2, cards })

test('joining a card previews sentence order and removes a column when it becomes empty', () => {
  const es = makeCard('Es', 'it is', 1, 0)
  const porque = makeCard('porque', 'because', 0, 0)
  const adjective = makeCard('divertido', 'fun', 2, 0)
  const original = frame(porque, es, adjective)
  assert.deepEqual(joinedText(es, porque, 'es'), { target: 'porque es', english: 'because it is' })
  assert.deepEqual(joinedText(porque, es, 'es'), joinedText(es, porque, 'es'))
  const result = joinFrameCards(original, es, porque)
  assert.deepEqual(result.columns.map(column => column.title), ['Reason', 'Description'])
  assert.deepEqual(gridTracks(result)[0].map(cell => cell.map(card => card.target)), [['porque es'], ['divertido']])
  assert.equal(original.columns.length, 3)
})

test('merging adjacent columns preserves all choices and combines them separately in each track', () => {
  const porque = makeCard('porque', 'because', 0, 0)
  const es = makeCard('es', 'it is', 1, 0)
  const ya = makeCard('ya que', 'since', 0, 0)
  const puesto = makeCard('puesto que', 'given that', 0, 1)
  const son = makeCard('son', 'they are', 1, 1)
  const adjective = makeCard('divertidas', 'fun', 2, 1)
  const original = frame(porque, es, ya, puesto, son, adjective)
  assert.equal(columnMerge(original, es, porque).count, 3)
  const single = joinFrameCards(original, es, porque)
  assert.equal(single.columns.length, 3)
  assert.equal(columnMerge(single, son, puesto), null)
  const all = mergeFrameColumns(original, es, porque)
  assert.deepEqual(all.columns.map(column => column.title), ['Reason', 'Description'])
  assert.deepEqual(gridTracks(all).map(row => row.map(cell => cell.map(card => card.target))),
    [[['porque es', 'ya que es'], []], [['puesto que son'], ['divertidas']]])
  assert.equal(mergeFrameColumns(original, adjective, porque), original)
})

test('moves remain available for unpaired or blank cards without offering a whole-column merge', () => {
  const porque = makeCard('porque', 'because', 0, 0)
  const es = makeCard('es', 'it is', 1, 0)
  const otherTrack = makeCard('era', 'it was', 1, 1)
  const incomplete = makeCard('', '', 1, 0)
  assert.equal(columnMerge(frame(porque, es, otherTrack), es, porque), null)
  assert.equal(columnMerge(frame(porque, es, incomplete), es, porque), null)
})

test('English headings cover saved defaults and samples while preserving edited titles', () => {
  const migrated = migrateFrame({ lang: 'es', cards: [], columns: [
    { title: 'Motivo de la comparación', role: 'reason-clause' },
    { title: 'Sujeto + verbo', role: 'subject-verb' },
    { title: 'My custom heading', role: 'custom' },
  ] })
  assert.deepEqual(migrated.columns.map(column => column.title), ['Reason for comparison', 'Subject and verb', 'My custom heading'])
  assert.equal(loadSample(1, 'fr').columns[0].title, 'Greetings')
})
