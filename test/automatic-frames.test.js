import assert from 'node:assert/strict'
import test from 'node:test'
import { buildAutomaticFrames, shapeAutomaticFrame } from '../src/automatic-frames.js'
import { generateSentences } from '../src/activities.js'
import { gridTracks, loadSample } from '../src/model.js'

const music = [
  'Tous les jours = Every day', 'Normalement = Normally', 'Hier = Yesterday',
  'Quand j’étais petit = When I was young', 'Demain = Tomorrow', 'Si j’avais plus de temps = If I had more time',
  'J’écoute = I listen to', 'J’aime écouter = I like to listen to', 'J’ai écouté = I listened to',
  'J’écoutais = I used to listen to', 'Je vais écouter = I am going to listen to',
  'J’écouterai = I will listen to', 'J’écouterais = I would listen to',
  'la musique classique = classical music', 'la musique pop = pop music', 'la musique rock = rock music',
  'le jazz = jazz', 'le rap = rap', 'le reggae = reggae', 'parce que = because', 'car = because',
  'c’est = it is', 'cela a été = it was', 'c’était = it was', 'ce sera = it will be', 'ce serait = it would be',
  'très = very', 'intéressant = interesting', 'relaxant = relaxing', 'divertissant = entertaining',
].join('\n')

test('the 30-pair French paste uses French rules even with Spanish selected', () => {
  const { detected, layouts } = buildAutomaticFrames(music, 'es')
  assert.ok(detected)
  assert.deepEqual(layouts.map(({ id }) => id), ['quick', 'paths', 'stretch'])
  for (const { frame, labels } of layouts) {
    assert.equal(frame.lang, 'fr')
    assert.ok(frame.columns.length >= 3 && frame.columns.length <= 5)
    assert.ok([...labels, ...frame.columns.map(({ title }) => title)].every(label => /^[A-Za-z ,0-9+()-]+$/.test(label)))
  }
  const quick = layouts[0].frame
  assert.equal(gridTracks(quick)[0].filter(cell => cell.length).length, 4)
  assert.match(generateSentences(quick, 32)[0].target, /écout[eé]r?.*(?:parce que|car).*(?:intéressant|relaxant|divertissant)/i)
  assert.equal(layouts.find(layout => layout.id === 'stretch').frame.rows, 5)
})

test('Spanish labels are in English and sparse layouts have space for a third phrase', () => {
  const spanish = buildAutomaticFrames('Me gusta = I like\nleer = to read\nporque es divertido = because it is fun', 'es')
  assert.equal(spanish.detected, false)
  assert.deepEqual(spanish.layouts.map(layout => layout.id), ['quick'])
  const quick = spanish.layouts.find(layout => layout.id === 'quick')
  assert.equal(quick.frame.columns.length, 3)
  assert.ok(quick.labels.every(label => /^[A-Za-z ]+$/.test(label)))
  assert.equal(generateSentences(quick.frame, 1)[0].target, 'Me gusta leer porque es divertido.')
  const { layouts } = buildAutomaticFrames('azul = blue\nporque = because', 'es')
  assert.equal(layouts[0].frame.columns.length, 3)
  assert.equal(layouts[0].frame.wordBank.length, 2)
})

test('generic imports and built-in templates share the column bounds', () => {
  for (const lang of ['it', 'pt', 'nl']) {
    const { frame } = buildAutomaticFrames('Hallo = Hello', lang)
    assert.equal(frame.columns.length, 3)
    assert.equal(frame.cards.length, 1)
  }
  for (const lang of ['es', 'fr', 'de']) {
    const original = loadSample(0, lang)
    const fitted = shapeAutomaticFrame(original)
    assert.equal(fitted.columns.length, 5)
    assert.deepEqual(new Set(generateSentences(fitted, 17, 120).map(item => item.target)),
      new Set(generateSentences(original, 17, 120).map(item => item.target)))
  }
})
