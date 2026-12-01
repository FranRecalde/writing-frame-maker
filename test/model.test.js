import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allChoices, buildDeck, generateSentences } from '../src/activities.js'
import { loadSample, makeCard, maskText, organiseLocally, parseVocabulary, universalPhrases } from '../src/model.js'

test('imports common formats and classifies the three opening patterns', () => {
  assert.deepEqual(parseVocabulary('Me gusta = I like\n"Hola, amigo","Hello, friend"\nen casa\tat home\nAyer\nYesterday'),
    [['Me gusta', 'I like'], ['Hola, amigo', 'Hello, friend'], ['en casa', 'at home'], ['Ayer', 'Yesterday']])
  assert.throws(() => parseVocabulary('Hola'), /no translation/)
  assert.equal(organiseLocally([['Me gusta', 'I like'], ['nadar', 'swimming']], 'Present').pattern, 'MANGO')
  assert.equal(organiseLocally([['Ayer', 'Yesterday'], ['nadé', 'I swam']], 'Past').pattern, 'TANGO')
  const custom = organiseLocally([['Hola, soy de Inglaterra', 'Hello, I am from England'], ['En Barcelona hay muchos restaurantes', 'There are many restaurants in Barcelona']], 'Present')
  assert.equal(custom.pattern, 'Custom')
  assert.equal(custom.columns.length, 1)
  assert.equal(universalPhrases('Future', 'mañana', 'Time phrases')[0][1][0][0], 'Mañana')
})

test('scaffolds accented letters and preserves punctuation', () => {
  assert.equal(maskText('¡Hola, José!', 'vowels'), '¡H_l_, J_s_!')
  assert.equal(maskText('niño', 'consonants'), '_i_o')
  assert.equal(maskText('Buenos días', 'initials'), 'B_ _ _ _ _ d_ _ _')
  assert.equal(maskText('Buenos días', 'ends'), 'B____s d__s')
  assert.equal(maskText('Hola', 'hidden'), '')
})

test('reshuffling is repeatable and cards stay in their own track', () => {
  const frame = loadSample(0)
  const baseline = generateSentences(frame, 1)
  assert.deepEqual(generateSentences(frame, 1), baseline)
  assert.notDeepEqual(generateSentences(frame, 2), baseline)
  frame.rows = 2
  frame.cards = [makeCard('Me gusta', 'I like', 0, 0), makeCard('nadar', 'swimming', 1, 0),
    makeCard('Ayer', 'Yesterday', 0, 1), makeCard('nadé', 'I swam', 1, 1)]
  assert.deepEqual(generateSentences(frame, 19).map(item => item.spanish).sort(), ['Ayer nadé.', 'Me gusta nadar.'])
})

test('builds all 60 slides with adjacent answers and teacher notes', () => {
  for (let i = 0; i < 3; i++) {
    const frame = loadSample(i)
    const { slides } = buildDeck(frame, 1, allChoices)
    assert.equal(slides.length, 60)
    for (const [id, count] of Object.entries({ frames: 7, translation: 24, listening: 12, reading: 11, writing: 6 })) {
      assert.equal(slides.filter(slide => slide.id === id).length, count)
    }
    slides.forEach((slide, index) => {
      if (slide.id !== 'frames' && !slide.letter && !slide.answer) {
        assert.equal(slides[index + 1].title, slide.title + ' — Answers')
      }
    })
    assert.equal(slides.filter(slide => slide.script?.length).length, 6)
    assert.equal(slides.find(slide => slide.title === 'Correct the English').rows.length, 4)
    const gridSpanish = new Set(frame.cards.map(card => card.spanish))
    const multipleChoice = slides.find(slide => slide.title === 'Multiple choice A to D')
    for (const [, options] of multipleChoice.rows) {
      const choices = options.split('   ·   ')
      assert.equal(choices.length, 4)
      assert.ok(choices.every(choice => gridSpanish.has(choice.slice(3))))
    }
    const gridWords = new Set(frame.cards.flatMap(card => card.spanish.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)))
    assert.ok(slides.find(slide => slide.title === 'Crazy dictation').cloud.every(word => gridWords.has(word)))
    assert.equal(buildDeck(frame, 1, ['reading:1']).slides.length, 3)
    assert.equal(buildDeck(frame, 1, ['writing:2']).slides.length, 2)
  }
})
