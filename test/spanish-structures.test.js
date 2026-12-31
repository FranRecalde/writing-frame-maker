import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSentences } from '../src/activities.js'
import { parseVocabulary } from '../src/model.js'
import { suggestSpanishFrames } from '../src/spanish-frames.js'

// Every sentence the fullest layout can make, or as many as the generator returns.
function build(text) {
  const layout = suggestSpanishFrames(parseVocabulary(text)).sort((a, b) => b.used - a.used)[0]
  return { ...layout, lines: generateSentences(layout.frame, 11, 200).map(item => item.target) }
}
const has = (text, ...wanted) => {
  const { lines } = build(text)
  for (const line of wanted) assert.ok(lines.includes(line), line + ' missing from:\n' + lines.join('\n'))
  return lines
}

test('Dates and ages', () => {
  has('Mi cumpleaños = my birthday\nes el = is the\ndos = two\ntres = three\nde = of\nmayo = May\njunio = June', 'Mi cumpleaños es el dos de mayo.')
  has('Tengo = I have\nMi primo tiene = my cousin has\nsiete = seven\nocho = eight\naños = years', 'Tengo siete años.', 'Mi primo tiene ocho años.')
})

test('Articles, nouns and colours agree', () => {
  const lines = has('Tengo = I have\nun = a\nuna = a\npez = fish\ntortuga = tortoise\nblanco = white\nblanca = white', 'Tengo un pez blanco.', 'Tengo una tortuga blanca.')
  assert.ok(lines.every(line => !/una pez|un tortuga|tortuga blanco|pez blanca/.test(line)))
})

test('Hay with plural nouns and their descriptions', () => {
  const lines = has('En mi barrio hay = in my area there is\nuna plaza = a square\nunos mercados = some markets\nantigua = old\nantiguos = old', 'En mi barrio hay una plaza antigua.', 'En mi barrio hay unos mercados antiguos.')
  assert.ok(lines.every(line => !/plaza antiguos|mercados antigua/.test(line)))
})

test('Hair, eyes and accessories', () => {
  has('Tiene = he/she has\nel pelo = hair\nlos ojos = eyes\ncorto = short\nazules = blue\ny lleva = and wears\nbarba = a beard\ngafas = glasses', 'Tiene el pelo corto y lleva gafas.', 'Tiene los ojos azules y lleva barba.')
})

test('Pain and a remedy', () => {
  const lines = has('Me duele = my ... hurts\nMe duelen = my ... hurt\nla espalda = back\nlos pies = feet\ny = and\ntengo que = I have to\nbeber agua = drink water', 'Me duele la espalda y tengo que beber agua.', 'Me duelen los pies y tengo que beber agua.')
  assert.ok(lines.every(line => !/duele los|duelen la/.test(line)))
})

test('Actions in progress', () => {
  has('En la foto = in the photo\nestá = he/she is\nestán = they are\ncorriendo = running\ncantando = singing', 'En la foto está corriendo.', 'En la foto están cantando.')
})

test('Location', () => {
  has('La farmacia = the pharmacy\nEl hotel = the hotel\nestá = is\ncerca de = near\nlejos de = far from\nla estación = the station\nel puente = the bridge', 'La farmacia está cerca de la estación.', 'El hotel está lejos del puente.')
})

test('An idea and a view of it', () => {
  has('En mi opinión = in my opinion\nla idea de = the idea of\nestudiar en Francia = studying in France\nme parece = seems to me\nemocionante = exciting', 'En mi opinión la idea de estudiar en Francia me parece emocionante.')
})

test('Conditional sentences', () => {
  has('Si fuera rica = if I were rich\ncompraría = I would buy\nun barco = a boat\nuna granja = a farm\npara = in order to\nayudar a mi familia = help my family', 'Si fuera rica, compraría un barco para ayudar a mi familia.')
})

test('Impersonal verbs never take a noun as their subject', () => {
  const { lines } = build('la gente = people\nlos jóvenes = young people\nhay que = you have to\ndebería = should\ndeberían = should\nreciclar papel = recycle paper')
  assert.ok(lines.includes('La gente debería reciclar papel.'), lines.join('\n'))
  assert.ok(lines.every(line => !/(?:gente|jóvenes) hay que|gente deberían|jóvenes debería /.test(line)), lines.join('\n'))
})

test('No sentence stops on an unfinished phrase', () => {
  const { lines } = build('Normalmente = normally\ncomo = I eat\nbebo = I drink\nqueso = cheese\nleche = milk\nporque es = because it is\nsano = healthy')
  assert.ok(lines.length)
  assert.ok(lines.every(line => !/(?:como|bebo|porque es)\.$/i.test(line) && !/bebo queso|como leche/i.test(line)), lines.join('\n'))
})

test('Comparing two places', () => {
  has('Chile = Chile\nPerú = Peru\nes = is\nmás = more\nmenos = less\ncaro = expensive\nque = than', 'Chile es más caro que Perú.', 'Perú es menos caro que Chile.')
})
