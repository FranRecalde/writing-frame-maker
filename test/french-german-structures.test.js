import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAutomaticFrames } from '../src/automatic-frames.js'
import { generateSentences, sentence } from '../src/activities.js'
import { gridTracks } from '../src/model.js'
import { inflect, withZu } from '../src/german-structures.js'

function suggest(lang, rows) {
  const { layouts } = buildAutomaticFrames(rows.join('\n'), lang)
  const best = [...layouts].sort((a, b) => b.used - a.used)[0]
  const found = new Set(gridTracks(best.frame).flatMap((_, row) => generateSentences({ ...best.frame, rows: 1,
    cards: best.frame.cards.filter(card => card.row === row).map(card => ({ ...card, row: 0 })) }, 5, 60).map(item => item.target)))
  return { used: best.used, found, all: [...found].join('\n') }
}

test('French puts size and age before the noun, colour after, and makes both agree', () => {
  const { found, used } = suggest('fr', ['J’ai = I have', 'un lapin = a rabbit', 'une souris = a mouse', 'petit = small', 'petite = small', 'blanc = white', 'blanche = white'])
  assert.equal(used, 7)
  assert.ok(found.has('J’ai un petit lapin.'))
  assert.ok(found.has('J’ai une souris blanche.'))
  assert.ok(![...found].some(text => /lapin blanche|souris blanc\b/.test(text)))
})

test('French contracts de and à with le and les, and uses de after a negative', () => {
  const join = (...parts) => sentence(parts.map(target => ({ target, english: '' })), 'fr').target
  assert.match(join('La banque est à côté de', 'le parc'), /à côté du parc/)
  assert.match(join('Je parle à', 'les voisins'), /Je parle aux voisins/)
  assert.match(join('La banque est à côté de', 'la gare'), /à côté de la gare/)
  assert.match(join('Il n’y a pas', 'une patinoire'), /pas de patinoire/)
  assert.match(join('Il n’y a pas', 'une église'), /pas d’église/)
  assert.match(join('Il n’y a pas', 'une', 'grande', 'patinoire'), /pas de grande patinoire/)
})

test('French conditionals, pain and time phrases keep to matching verbs', () => {
  const dream = suggest('fr', ['Si je gagnais au loto = If I won the lottery', 'j’achèterais = I would buy', 'un château = a castle', 'une voiture rapide = a fast car', 'pour aider mes parents = to help my parents'])
  assert.ok(dream.found.has('Si je gagnais au loto, j’achèterais un château pour aider mes parents.'))
  const pain = suggest('fr', ['J’ai mal = I have a pain', 'au genou = in my knee', 'aux dents = in my teeth', 'et je dois = and I must', 'rester au lit = stay in bed'])
  assert.ok(pain.found.has('J’ai mal au genou et je dois rester au lit.'))
  const times = suggest('fr', ['Hier = Yesterday', 'Demain = Tomorrow', 'j’ai mangé une pizza = I ate a pizza', 'je mangerai une salade = I will eat a salad', 'avec ma tante = with my aunt'])
  assert.ok(![...times.found].some(text => /^Demain.*j’ai mangé|^Hier.*je mangerai/.test(text)))
})

test('German moves the verb after an opening phrase and to the end after weil', () => {
  const past = suggest('de', ['Letzten Sommer = Last summer', 'bin ich nach Italien geflogen = I flew to Italy', 'habe ich eine Kirche besichtigt = I visited a church', 'mit meinem Onkel = with my uncle', 'und es war = and it was', 'prima = great'])
  assert.ok(past.found.has('Letzten Sommer habe ich eine Kirche besichtigt und es war prima.'))
  const plans = suggest('de', ['In der Zukunft = In the future', 'möchte ich = I would like to', 'in Berlin wohnen = live in Berlin', 'weil ich ... will = because I want to', 'Deutsch lernen = learn German'])
  assert.ok(plans.found.has('In der Zukunft möchte ich in Berlin wohnen, weil ich Deutsch lernen will.'))
})

test('German adjectives take the ending their article needs', () => {
  assert.equal(inflect('schwarz', 'einen'), 'schwarzen')
  assert.equal(inflect('dunkel', 'eine'), 'dunkle')
  assert.equal(inflect('lila', 'ein'), 'lila')
  const pets = suggest('de', ['Ich habe = I have', 'einen Hamster = a hamster', 'eine Katze = a cat', 'braun = brown', 'grau = grey'])
  assert.ok(pets.found.has('Ich habe einen braunen Hamster.'))
  assert.ok(pets.found.has('Ich habe eine graue Katze.'))
  assert.ok(pets.found.has('Ich habe einen grauen Hamster.'))
  assert.ok(pets.found.has('Ich habe eine braune Katze.'))
})

test('German uses the dative after neben and mit, and keeps noun capitals', () => {
  const town = suggest('de', ['Der Markt = The market', 'Die Kirche = The church', 'ist = is', 'neben = next to', 'gegenüber = opposite', 'der Bahnhof = the station', 'die Schule = the school'])
  assert.ok(town.found.has('Die Kirche ist neben dem Bahnhof.'))
  assert.ok(town.found.has('Der Markt ist gegenüber der Schule.'))
})

test('German places zu before the verb, inside separable verbs', () => {
  assert.equal(withZu('im Ausland arbeiten'), 'im Ausland zu arbeiten')
  assert.equal(withZu('fernsehen'), 'fernzusehen')
})

test('German splits gapped phrases so the last word closes the sentence', () => {
  const { found, used } = suggest('de', ['Mir tut ... weh = My ... hurts', 'der Arm = arm', 'das Knie = knee', 'und ich muss = and I must', 'im Bett bleiben = stay in bed'])
  assert.equal(used, 5)
  assert.ok(found.has('Mir tut das Knie weh und ich muss im Bett bleiben.'))
})
