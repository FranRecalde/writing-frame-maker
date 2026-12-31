import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSentences } from '../src/activities.js'
import { gridTracks, parseVocabulary } from '../src/model.js'
import { suggestSpanishFrames } from '../src/spanish-frames.js'

const layoutsFor = text => suggestSpanishFrames(parseVocabulary(text))
const sentences = frame => generateSentences(frame, 47, 40).map(item => item.target)
const pair = entry => JSON.stringify([entry.target, entry.english])

test('Spanish suggestions separate opinion and habit routes and keep unused phrases available', () => {
  const input = `
Me gusta = I like
jugar al fútbol = to play football
leer = to read
Normalmente = Normally
juego al fútbol = I play football
leo = I read
porque es divertido = because it is fun
aunque = although
`
  const layouts = layoutsFor(input)
  assert.deepEqual(layouts.map(item => item.id), ['quick', 'paths', 'stretch', 'full'])
  const [quick, paths, stretch] = layouts.map(item => item.frame)
  assert.deepEqual(new Set(sentences(quick)), new Set(['Normalmente me gusta jugar al fútbol.', 'Normalmente me gusta leer.']))
  assert.deepEqual(new Set(sentences(paths)), new Set([
    'Me gusta jugar al fútbol.', 'Me gusta leer.', 'Normalmente juego al fútbol.', 'Normalmente leo.',
  ]))
  assert.ok(sentences(stretch).every(text => text.endsWith('porque es divertido.') && !text.includes('Normalmente Me')))
  for (const { frame } of layouts) {
    assert.deepEqual(new Set([...frame.cards, ...frame.wordBank].map(pair)),
      new Set(parseVocabulary(input).map(entry => JSON.stringify(entry))))
    assert.ok(frame.wordBank.some(entry => entry.target === 'aunque'))
  }
})

test('Year 7 school opinions preserve number and adjective agreement across the reason', () => {
  const layouts = layoutsFor(`
Me gusta = I like
Me gustan = I like
la música = music
el dibujo = art
las ciencias = science
porque = because
es = it is
son = they are
divertida = fun
divertido = fun
difíciles = difficult
`)
  const paths = layouts.find(item => item.id === 'paths').frame
  assert.deepEqual(new Set(sentences(paths)), new Set(['Me gusta la música.', 'Me gusta el dibujo.', 'Me gustan las ciencias.']))
  const result = sentences(layouts.find(item => item.id === 'stretch').frame)
  assert.ok(result.includes('Me gusta la música porque es divertida.'))
  assert.ok(result.includes('Me gustan las ciencias porque son difíciles.'))
  assert.ok(result.every(text => [
    'Me gusta la música porque es divertida.', 'Me gustan las ciencias porque son difíciles.', 'Me gusta el dibujo porque es divertido.',
  ].includes(text)))
})

test('Year 8 comparisons keep más or menos with que and tan with como', () => {
  const [{ frame, id }] = layoutsFor(`
Bailar y cantar = to dance and sing
leer libros = to read books
practicar deportes = to play sport
es = is
más = more
menos = less
tan = as
divertido = fun
que = than
como = as
`)
  assert.equal(id, 'stretch')
  assert.equal(frame.rows, 2)
  assert.ok(sentences(frame).some(text => text.includes(' tan divertido como ')))
  assert.ok(sentences(frame).some(text => text.includes(' más divertido que ')))
  assert.ok(sentences(frame).every(text => / (?:tan divertido como|(?:más|menos) divertido que) (?:leer libros|practicar deportes)\.$/.test(text)))
})

test('Year 11 routes match conditional or subjunctive openers and reflexive person', () => {
  const layouts = layoutsFor(`
Si pudiera = If I could
Me gustaría = I would like
ir a España = to go to Spain
Espero que = I hope that
no vaya a llover = it is not going to rain
suelo = I usually
solemos = we usually
alojarme en un hotel = to stay in a hotel
alojarnos en un hotel = to stay in a hotel
`)
  const paths = layouts.find(item => item.id === 'paths').frame
  const result = sentences(paths)
  assert.ok(result.includes('Si pudiera, me gustaría ir a España.'))
  assert.ok(result.includes('Espero que no vaya a llover.'))
  assert.ok(result.includes('Solemos alojarnos en un hotel.'))
  assert.ok(result.every(line => !/solemos alojarme|suelo alojarnos|me gustaría alojarnos/i.test(line)))
})

test('A list with no complete route opens a blank frame with every phrase in its bank', () => {
  const [{ id, frame }] = layoutsFor('azul = blue\nporque = because\nel parque = the park')
  assert.equal(id, 'manual')
  assert.equal(frame.wordBank.length, 3)
  assert.deepEqual(gridTracks(frame), [[[]]])
})

test('English-first double equals builds the two relationship rows from the current paste format', () => {
  const input = `I would like to get married to==Me gustaría casarme con
My ideal partner would be==Mi pareja ideal sería
someone who makes me laugh==alguien que me hace reír
someone who can cook==alguien que sabe cocinar
seeing that I am very traditional==visto que soy muy tradicional`
  const parsed = parseVocabulary(input)
  assert.deepEqual(parsed[0], ['Me gustaría casarme con', 'I would like to get married to'])
  const layouts = suggestSpanishFrames(parsed)
  assert.deepEqual(layouts.map(item => item.id), ['quick', 'paths', 'stretch', 'full'])
  assert.deepEqual(new Set(sentences(layouts[1].frame)), new Set([
    'Me gustaría casarme con alguien que me hace reír.',
    'Me gustaría casarme con alguien que sabe cocinar.',
    'Mi pareja ideal sería alguien que me hace reír.',
    'Mi pareja ideal sería alguien que sabe cocinar.',
  ]))
  assert.ok(sentences(layouts[2].frame).every(text => text.endsWith('visto que soy muy tradicional.')))
})

test('The exact 65-phrase celebrity paste builds naming, description and comparison frames in either order', () => {
  const paste = `Pienso que==I think that
mi famosa favorita es==my favourite female celebrity is
Shakira==Shakira
es delgada==she is slim
y alegre==and cheerful
mi estrella preferida es==my favourite star is
Tiene==He / she has
el pelo==the hair
los ojos==the eyes
y lleva==and he / she wears
más==more
menos==less
tan==as / so
que==than
como==as
Diría que==I would say that
mi famoso preferido es==my favourite male celebrity is
[insert celebrity's name here]==insert celebrity's name here
es==he / she is
calvo/a==bald
pelirrojo/a==ginger haired
alto/a==tall
pequeño/a==short
joven==young
gordo/a==fat
moreno/a==dark skinned
y es==and he / she is
divertido/a==fun
listo/a==clever
tonto/a==silly
gracioso/a==funny
independiente==independent
deportivo/a==sporty
rubio==blonde
negro==black
moreno==brown
rojo==red
y==and
largo==long
corto==short
liso==straight
rizado==curly
verdes==green
azules==blue
marrones==brown
grises==grey
gafas==glasses
trenzas==braids
velo==headscarf
barba==beard
Admiro a==I admire
Sigo a==I follow
Soy admirador/a de==I am a fan of
porque==because
creativo/a==creative
nervioso/a==uptight
perezoso/a==lazy
contento/a==happy
rico/a==rich
famoso/a==famous
conocido/a==well known
talentoso/a==talented
guapo/a==good looking
feo/a==ugly
bonito/a==pretty`
  const expected = paste.split('\n').map(line => line.split('=='))
  const reversed = expected.map(([spanish, english]) => english + '==' + spanish).join('\n')
  const withLineMarkers = paste.split('\n').map(line => line + String.fromCharCode(92)).join('\n')
  for (const input of [paste, reversed, withLineMarkers]) {
    assert.deepEqual(parseVocabulary(input), expected)
    const [quick, paths, stretch] = suggestSpanishFrames(parseVocabulary(input))
    assert.deepEqual([quick.id, paths.id, stretch.id], ['quick', 'paths', 'stretch'])
    assert.ok(sentences(quick.frame).some(text => /mi famosa favorita es Shakira\./i.test(text)))
    const preview = frame => gridTracks(frame).map(track => track.flatMap(cell => cell.slice(0, 1)))
    const pathsFirst = preview(paths.frame).map(chunks => chunks.map(card => card.target).join(' '))
    assert.ok(pathsFirst.includes('Tiene el pelo rubio y largo'))
    assert.ok(pathsFirst.includes('Tiene los ojos verdes y lleva gafas'))
    assert.ok(pathsFirst.some(line => /^es delgada y alegre$/i.test(line)))
    assert.ok(paths.used >= 40)
    assert.equal(paths.used + paths.frame.wordBank.length, 65)
    const compared = preview(stretch.frame)
    assert.equal(compared.length, 2)
    assert.ok(compared.some(cards => cards.some(card => card.target === 'que') && cards.some(card => card.target === 'más')))
    assert.ok(compared.some(cards => cards.some(card => card.target === 'tan') && cards.some(card => card.target === 'como')))
    assert.ok(compared.every(cards => cards.some(card => card.target === 'creativa') && cards.at(-1).exampleTarget === 'otra celebridad'))
  }
})
