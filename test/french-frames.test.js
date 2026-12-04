import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateSentences, sentence } from '../src/activities.js'
import { suggestFrenchFrames } from '../src/french-frames.js'
import { gridTracks, parseVocabulary } from '../src/model.js'

const build = lines => suggestFrenchFrames(parseVocabulary(lines.join('\n'), 'fr'), 'fr')
const tracks = layout => gridTracks(layout.frame).map(row => row.filter(cell => cell.length))
const has = (row, text) => row.some(cell => cell.some(card => card.target === text))
const rows = layouts => layouts.flatMap(tracks)

test('cinema keeps past and future actions and comments in their own tracks', () => {
  const layouts = build([
    'J’aime==I like', 'les films fantastiques==fantasy films', 'parce que c’est==because it is',
    'assez==quite', 'passionnant==exciting', 'Hier soir==Last night', 'J’ai regardé==I watched',
    'un film fantastique==a fantasy film', 'et c’était==and it was', 'Demain==Tomorrow',
    'On va regarder==We are going to watch', 'et ce sera==and it will be',
  ])
  assert.deepEqual(layouts.map(layout => layout.id), ['quick', 'paths', 'stretch'])
  const extended = tracks(layouts.find(layout => layout.id === 'stretch'))
  assert.ok(extended.some(row => has(row, 'Hier soir') && has(row, 'et c’était')))
  assert.ok(extended.some(row => has(row, 'Demain') && has(row, 'et ce sera')))
  assert.ok(extended.every(row => !(has(row, 'Hier soir') && has(row, 'et ce sera'))))
})

test('personality and comparison rows maintain gender and number agreement', () => {
  const layouts = build([
    'À mon avis = In my opinion', 'mon frère = my brother', 'ma sœur = my sister',
    'mes parents = my parents', 'mes cousines = my female cousins', 'est = is', 'sont = are',
    'gentil = kind', 'gentille = kind', 'gentils = kind', 'gentilles = kind',
    'aimable = friendly', 'très = very', 'plus = more', 'aussi = as', 'que = than',
  ])
  const descriptions = tracks(layouts.find(layout => layout.id === 'paths'))
  for (const [person, verb, quality] of [
    ['mon frère', 'est', 'gentil'], ['ma sœur', 'est', 'gentille'],
    ['mes parents', 'sont', 'gentils'], ['mes cousines', 'sont', 'gentilles'],
  ]) {
    const row = descriptions.find(row => has(row, person))
    assert.ok(row && has(row, verb) && has(row, quality), person)
    assert.equal(row.flat().filter(card => /^gentil/.test(card.target)).length, 1)
  }
  const advanced = layouts.find(layout => layout.id === 'stretch')
  assert.ok(advanced && tracks(advanced).every(row => has(row, 'que') && (has(row, 'plus') !== has(row, 'aussi'))))
  for (const row of tracks(advanced)) {
    const example = sentence(row.map(cell => cell[0]), 'fr')
    assert.match(example.english, has(row, 'aussi') ? / as .+ as / : / more .+ than /)
  }
})

test('environment rows preserve de and d’ and join the original chunks in French', () => {
  const layouts = build([
    'Pour aider la planète, = To help the planet,', 'Je pense qu’ = I think that',
    'Il est = It is', 'C’est = It is', 'vraiment = really', 'important = important',
    'de = to', 'd’ = to', 'recycler le plastique = to recycle plastic',
    'opter pour le covoiturage = to choose car-sharing',
  ])
  const stretch = layouts.find(layout => layout.id === 'stretch')
  assert.ok(stretch)
  assert.ok(tracks(stretch).some(row => has(row, 'de') && has(row, 'recycler le plastique') && !has(row, 'd’')))
  assert.ok(tracks(stretch).some(row => has(row, 'd’') && has(row, 'opter pour le covoiturage') && !has(row, 'de')))
  const sentences = generateSentences(stretch.frame, 12, 8)
  assert.ok(sentences.some(item => item.target.includes('qu’il est')))
  assert.ok(sentences.some(item => item.target.includes('d’opter')))
  assert.ok(sentences.every(item => !/\bto to\b/i.test(item.english)))
})

test('media technology keeps viewing and app usage separate and adds purpose before time', () => {
  const layouts = build([
    'J’utilise = I use', 'Je ne regarde pas = I do not watch', 'Facebook = Facebook',
    'Spotify = Spotify', 'la télévision = the television', 'pour = in order to',
    'écouter de la musique = to listen to music', 'après l’école = after school', 'beaucoup = a lot',
  ])
  const use = rows(layouts).find(row => has(row, 'J’utilise') && has(row, 'Spotify'))
  const watch = rows(layouts).find(row => has(row, 'Je ne regarde pas') && has(row, 'la télévision'))
  assert.ok(use && !has(use, 'la télévision'))
  assert.ok(watch && !has(watch, 'Facebook'))
  assert.ok(rows(layouts).some(row => has(row, 'pour') && has(row, 'après l’école') &&
    row.findIndex(cell => cell.some(card => card.target === 'pour')) < row.findIndex(cell => cell.some(card => card.target === 'après l’école'))))
})

test('GCSE free-time verbs only get compatible sport and instrument complements', () => {
  const layouts = build([
    'J’adore = I love', 'jouer = to play', 'faire = to do', 'au tennis = tennis',
    'de la guitare = guitar', 'de la natation = swimming', 'parce que = because', 'c’est amusant = it is fun',
  ])
  assert.ok(rows(layouts).some(row => has(row, 'jouer') && has(row, 'de la guitare') && !has(row, 'de la natation')))
  assert.ok(rows(layouts).some(row => has(row, 'faire') && has(row, 'de la natation') && !has(row, 'de la guitare')))
})

test('Halloween uses a past conditional opener with its matching verb', () => {
  const layouts = build([
    'Si j’avais eu le temps = If I had had the time', 'J’aurais aimé = I would have liked',
    'rester chez moi = to stay at home', 'Je vais = I am going to', 'L’an dernier = Last year',
    'Je suis resté chez moi = I stayed at home', 'Demain = Tomorrow',
    'et ça aurait été = and it would have been', 'effrayant = frightening',
  ])
  const condition = rows(layouts).filter(row => has(row, 'Si j’avais eu le temps'))
  assert.ok(condition.length)
  assert.ok(condition.every(row => has(row, 'J’aurais aimé') && !has(row, 'Je vais')))
})

test('festival suggestions use celebrations and retain unrelated phrases in the Word bank', () => {
  const layouts = build([
    'Ma fête préférée, c’est = My favourite festival is', 'Noël = Christmas', 'Pâques = Easter',
    'Les Français fêtent = The French celebrate', 'le mardi gras = Mardi Gras',
    'L’année prochaine = Next year', 'On va = We are going to', 'aller en vacances = to go on holiday',
    'ornithorynque = platypus',
  ])
  const examples = rows(layouts).map(row => sentence(row.map(cell => cell[0]), 'fr').target)
  assert.ok(examples.some(text => text.includes('Ma fête préférée, c’est Noël')))
  assert.ok(examples.some(text => /on va/i.test(text)))
  assert.ok(layouts.every(layout => layout.frame.wordBank.some(entry => entry.target === 'ornithorynque')))
  assert.equal(build(['ornithorynque = platypus'])[0].id, 'manual')
})

test('the KS3 family frame separates names, ages, and living arrangements', () => {
  const layouts = build([
    'Je m’appelle Sam = My name is Sam', 'Je m’appelle Léa = My name is Léa',
    'J’ai douze ans = I am twelve', 'J’ai quatorze ans = I am fourteen',
    'et j’habite avec = and I live with', 'ma mère = my mum', 'mes grands-parents = my grandparents',
    'dans un petit appartement = in a small flat', 'à Londres = in London', 'et = and',
  ])
  const examples = rows(layouts).map(row => sentence(row.map(cell => cell[0]), 'fr').target)
  assert.ok(examples.some(text => /Je m’appelle Sam et j’ai douze ans/.test(text)))
  assert.ok(examples.some(text => /J’ai douze ans et j’habite avec ma mère/.test(text)))
})

test('classroom questions separate borrowing from opening and match possessives', () => {
  const layouts = build([
    'Est-ce que je peux = Can I', 'emprunter = borrow', 'un crayon = a pencil',
    'ouvrir = open', 'la porte = the door', 's’il vous plaît = please',
    'J’ai oublié = I have forgotten', 'mon (m) = my', 'ma (f) = my',
    'crayon (m) = pencil', 'règle (f) = ruler',
  ])
  const candidates = rows(layouts)
  const borrow = candidates.find(row => has(row, 'emprunter'))
  const open = candidates.find(row => has(row, 'ouvrir'))
  assert.ok(borrow && has(borrow, 'un crayon') && !has(borrow, 'la porte'))
  assert.ok(open && has(open, 'la porte') && !has(open, 'un crayon'))
  assert.match(sentence(borrow.map(cell => cell[0]), 'fr').target, /\?$/)
  assert.ok(candidates.some(row => has(row, 'mon') && has(row, 'crayon') && !has(row, 'règle')))
  assert.ok(candidates.some(row => has(row, 'ma') && has(row, 'règle') && !has(row, 'crayon')))
})

test('clothing colours follow noun agreement in French and precede the noun in English', () => {
  const layouts = build([
    'Quand je vais à l’école = When I go to school', 'Je porte = I wear', 'un uniforme = a uniform',
    'une jupe = a skirt', 'des baskets (F-PL) = trainers',
    'bleu = blue', 'bleue = blue', 'bleues = blue', 'rouge = red', 'rouges = red',
    'et = and', 'je pense que = I think that', 'c’est = it is', 'confortable = comfortable',
  ])
  const candidates = rows(layouts)
  for (const [item, colour] of [['un uniforme', 'bleu'], ['une jupe', 'bleue'], ['des baskets', 'bleues']]) {
    const row = candidates.find(row => has(row, item) && has(row, colour))
    assert.ok(row, item)
    assert.equal(row.flat().filter(card => /^bleu/.test(card.target)).length, 1)
  }
  assert.ok(candidates.some(row => has(row, 'c’est') && has(row, 'je pense que') && has(row, 'confortable')))
  const skirt = candidates.find(row => has(row, 'une jupe') && has(row, 'bleue'))
  assert.match(sentence(skirt.map(cell => cell[0]), 'fr').english, /a blue skirt/)
})

test('higher family descriptions keep the relative, pronoun and adjective in agreement', () => {
  const layouts = build([
    'Il est vrai que = It is true that', 'Je m’entends bien avec = I get on well with',
    'mon frère = my brother', 'ma sœur = my sister', 'mes sœurs = my sisters',
    'même si = even if', 'il est = he is', 'elle est = she is', 'elles sont = they are',
    'gentil(s)/gentille(s) = kind', 'très = very',
  ])
  const complex = tracks(layouts.find(layout => layout.id === 'stretch'))
  for (const [relative, pronoun, adjective] of [
    ['mon frère', 'il est', 'gentil'], ['ma sœur', 'elle est', 'gentille'], ['mes sœurs', 'elles sont', 'gentilles'],
  ]) {
    const row = complex.find(row => has(row, relative))
    assert.ok(row && has(row, pronoun) && has(row, adjective), relative)
    assert.equal(row.flat().filter(card => /^gentil/.test(card.target)).length, 1)
  }
  const brother = complex.find(row => has(row, 'mon frère'))
  assert.match(sentence(brother.map(cell => cell[0]), 'fr').target, /même s’il est/)
})

test('birthday, age and physical features use distinct chunks', () => {
  const layouts = build([
    'Mon anniversaire = My birthday', 'est le = is the', 'premier = first', 'janvier = January',
    'J’ai = I have', 'un = one', 'deux = two', 'an = year', 'ans = years',
    'les cheveux = hair', 'bruns = brown', 'et = and', 'les yeux = eyes', 'bleus = blue',
  ])
  const candidates = rows(layouts)
  assert.ok(candidates.some(row => has(row, 'Mon anniversaire') && has(row, 'janvier') && !has(row, 'ans')))
  const hairAndEyes = candidates.find(row => has(row, 'bruns') && has(row, 'bleus'))
  assert.ok(hairAndEyes)
  assert.match(sentence(hairAndEyes.map(cell => cell[0]), 'fr').english, /brown hair and blue eyes/)
  for (const row of candidates.filter(row => has(row, 'an') || has(row, 'ans'))) {
    assert.equal(has(row, 'an'), has(row, 'un'))
    assert.equal(has(row, 'ans'), has(row, 'deux'))
  }
})

test('Unit 2 keeps technology time and verb chunks intact before purpose clauses', () => {
  const layouts = build([
    'Hier, j’ai utilisé = Yesterday I used', 'Demain, je vais utiliser = Tomorrow I will use',
    'mon portable = my phone', 'les réseaux sociaux = social media',
    'pour téléphoner à mes amis = to call my friends', 'pour partager des photos = to share photos',
    'on risque de = you risk', 'devenir accro = to become addicted',
  ])
  const candidates = rows(layouts)
  assert.ok(candidates.some(row => has(row, 'Hier, j’ai utilisé') && has(row, 'pour téléphoner à mes amis') &&
    !has(row, 'Demain, je vais utiliser')))
  assert.ok(candidates.some(row => has(row, 'Demain, je vais utiliser') && has(row, 'pour partager des photos')))
})

test('reported family comparisons match both the reporting verb and the embedded subject', () => {
  const candidates = rows(build([
    'mon frère = my brother', 'ma sœur = my sister', 'mes parents = my parents',
    'dit que = says that', 'disent que = say that', 'est = is', 'sont = are',
    'moins = less', 'gentil(s)/gentille(s) = kind', 'qu’elle = than her',
  ]))
  const reported = candidates.filter(row => has(row, 'qu’elle') && (has(row, 'dit que') || has(row, 'disent que')))
  assert.ok(reported.length >= 2)
  for (const row of reported) {
    const reporter = row[0]
    assert.ok(reporter.every(card => (card.target === 'mes parents') === has(row, 'disent que')))
    assert.equal(has(row, 'sont'), has(row, 'gentils'))
  }
})

test('split present verbs match their subject and their own type of complement', () => {
  const layouts = build([
    'Je = I', 'Tu = you','Nous = we', 'Ils = they', 'J’ = I',
    'joue = play', 'joues = play', 'jouons = play', 'jouent = play', 'au foot = football',
    'parle = speak', 'parlons = speak', 'espagnol = Spanish',
    'achète = buy', 'achetons = buy', 'un cadeau = a gift',
  ])
  const tracks = rows(layouts)
  const games = tracks.filter(row => has(row, 'au foot'))
  assert.ok(games.some(row => has(row, 'Tu') && has(row, 'joues')))
  assert.ok(games.some(row => has(row, 'Nous') && has(row, 'jouons')))
  assert.ok(games.every(row => !has(row, 'espagnol') && !has(row, 'un cadeau')))
  assert.ok(tracks.some(row => has(row, 'parle') && has(row, 'espagnol')))
  const buy = tracks.find(row => has(row, 'achète') && has(row, 'J’'))
  assert.ok(buy)
  assert.equal(sentence(buy.map(cell => cell[0]), 'fr').target, 'J’achète un cadeau.')
})

test('split venir keeps the four country prepositions with compatible countries', () => {
  const tracks = rows(build([
    'Je = I', 'viens = come', 'de = from', 'd’ = from', 'du = from', 'des = from',
    'Allemagne = Germany', 'France = France', 'Canada = Canada', 'États-Unis = United States',
  ]))
  for (const [preposition, country] of [['d’', 'Allemagne'], ['de', 'France'], ['du', 'Canada'], ['des', 'États-Unis']]) {
    const row = tracks.find(row => has(row, preposition) && has(row, country))
    assert.ok(row, country)
    assert.equal(row.at(-1).length, 1)
  }
  const germany = tracks.find(row => has(row, 'Allemagne'))
  assert.equal(sentence(germany.map(cell => cell[0]), 'fr').target, 'Je viens d’Allemagne.')
})

test('negative modal reasons keep the same person and compatible possessives', () => {
  const tracks = rows(build([
    'Ce matin = This morning', 'Demain = Tomorrow', 'Je ne peux pas = I cannot',
    'Tu ne peux pas = You cannot', 'Nous ne pouvons pas = We cannot',
    'aller à la piscine = go to the pool', 'parce que = because',
    'je dois = I must', 'tu dois = you must', 'nous devons = we must',
    'ranger ma chambre = tidy my room', 'ranger ta chambre = tidy your room', 'faire nos devoirs = do our homework',
  ]))
  const joined = tracks.filter(row => has(row, 'parce que'))
  assert.ok(joined.length >= 3)
  for (const [start, duty, activity] of [
    ['Je ne peux pas', 'je dois', 'ranger ma chambre'],
    ['Tu ne peux pas', 'tu dois', 'ranger ta chambre'],
    ['Nous ne pouvons pas', 'nous devons', 'faire nos devoirs'],
  ]) {
    const row = joined.find(row => has(row, start))
    assert.ok(row && has(row, duty) && has(row, activity), start)
    assert.equal(row.at(-1).length, 1)
  }
})

test('near-future notation becomes usable positive and negative chunks', () => {
  const tracks = rows(build([
    'Demain = Tomorrow', 'D’ici trois jours = In three days', 'Hier = Yesterday',
    'je (ne) vais (pas) = I am (not) going to', 'nous (n’) allons (pas) = We are going to',
    'Je dois = I have to', 'J’ai envie de = I feel like', 'écouter de la musique = listen to music',
    'sortir avec Julie = go out with Julie',
  ]))
  assert.ok(tracks.some(row => has(row, 'je vais') && has(row, 'D’ici trois jours') && !has(row, 'Hier')))
  assert.ok(tracks.some(row => has(row, 'nous n’allons pas') && !has(row, 'je vais')))
  assert.ok(tracks.some(row => has(row, 'J’ai envie de') && has(row, 'écouter de la musique')))
})

test('perfect tense with être expands agreement markers and keeps destination separate from origin', () => {
  const tracks = rows(build([
    'Hier = Yesterday', 'Elle est = She is', 'Ils sont = They (M) are', 'Elles sont = They (F) are',
    'allé(e)(s) = gone', 'parti(e)(s) = left', 'au collège = to school', 'de la fête = from the party',
    'J’ai = I have', 'mangé = eaten', 'de la glace = some ice cream',
  ]))
  for (const [aux, participle] of [['Elle est', 'allée'], ['Ils sont', 'allés'], ['Elles sont', 'allées']]) {
    const row = tracks.find(row => has(row, aux) && has(row, participle))
    assert.ok(row && has(row, 'au collège') && !has(row, 'de la fête') && !has(row, 'J’ai'), aux)
    assert.equal(row.at(-2).length, 1)
  }
  assert.ok(tracks.some(row => has(row, 'partie') && has(row, 'de la fête') && !has(row, 'au collège')))
})

test('perfect tense with avoir matches participles to food, drinks and other objects', () => {
  const tracks = rows(build([
    'J’ai = I have', 'Nous avons = We have', 'Je n’ai pas = I have not',
    'bu = drunk', 'mangé = eaten', 'pris = taken', 'lu = read', 'du café = some coffee',
    'de la glace = some ice cream', 'mon livre = my book', 'le bus = the bus',
  ]))
  const drinks = tracks.find(row => has(row, 'bu'))
  assert.ok(drinks && has(drinks, 'du café') && !has(drinks, 'de la glace'))
  assert.ok(tracks.some(row => has(row, 'mangé') && has(row, 'de la glace') && !has(row, 'du café')))
  assert.ok(tracks.some(row => has(row, 'Je n’ai pas') && has(row, 'lu') && has(row, 'mon livre')))
  assert.ok(tracks.every(row => !has(row, 'Je n’ai pas') || !has(row, 'du café')))
})

test('reflexive routines and leaving times preserve the source chunk order', () => {
  const tracks = rows(build([
    'D’habitude = Usually', 'Je = I', 'Nous = we', 'me = myself', 'nous = ourselves', 'lève = get up',
    'levons = get up', 'Je sors = I go out', 'de l’école = from school',
    'à = at', 'six heures = 6:00', 'moins = minus', 'dix = 10', 'et quart = and quarter',
  ]))
  assert.ok(tracks.some(row => has(row, 'Je') && has(row, 'me') && has(row, 'lève') && has(row, 'six heures')))
  assert.ok(tracks.some(row => has(row, 'Nous') && has(row, 'levons') && !has(row, 'me')))
  const before = tracks.find(row => has(row, 'Je sors') && has(row, 'moins'))
  assert.ok(before && has(before, 'dix') && !has(before, 'et quart'))
  assert.match(sentence(before.map(cell => cell[0]), 'fr').target, /je sors de l’école à six heures moins dix/i)
})

test('watching, wearing and taking use distinct complement groups', () => {
  const tracks = rows(build([
    'Je = I', 'Nous = we', 'regarde = watch', 'regardons = watch', 'la météo = the weather forecast',
    'porte = wear', 'portons = wear', 'une casquette = a cap',
    'prends = have', 'prenons = have', 'du thé = some tea', 'le bus = the bus',
  ]))
  assert.ok(tracks.some(row => has(row, 'Nous') && has(row, 'regardons') && has(row, 'la météo') && !has(row, 'le bus')))
  assert.ok(tracks.some(row => has(row, 'Je') && has(row, 'porte') && has(row, 'une casquette') && !has(row, 'la météo')))
  assert.ok(tracks.some(row => has(row, 'Nous') && has(row, 'prenons') && has(row, 'le bus') && has(row, 'du thé')))
})

test('possessive family subjects get singular or plural naming verbs', () => {
  const tracks = rows(build([
    'Mon meilleur ami = my best friend', 'Mes grands-parents = my grandparents',
    's’appelle = is called', 's’appellent = are called', 'Marie = Marie', 'Philippe = Philippe',
  ]))
  assert.ok(tracks.some(row => has(row, 'Mon meilleur ami') && has(row, 's’appelle') && !has(row, 's’appellent')))
  assert.ok(tracks.some(row => has(row, 'Mes grands-parents') && has(row, 's’appellent') && !has(row, 's’appelle')))
})

test('music separates five tenses and keeps the matching time and evaluation in each track', () => {
  const layouts = build([
    'Tous les jours = Every day', 'J’écoute = I listen to', 'c’est = it is',
    'Hier = Yesterday', 'J’ai écouté = I listened to', 'Cela a été = it was',
    'Quand j’étais petit = When I was young', 'J’écoutais = I used to listen to', 'C’était = it was',
    'Demain = Tomorrow', 'J’écouterai = I will listen to', 'Ce sera = it will be',
    'Si j’avais plus de temps = If I had more time', 'J’écouterais = I would listen to', 'Ce serait = it would be',
    'la musique classique = classical music', 'le jazz = jazz', 'parce que = because', 'intéressant = interesting',
  ])
  const extended = tracks(layouts.find(layout => layout.id === 'stretch'))
  const expected = [
    ['Tous les jours', 'J’écoute', 'c’est'], ['Hier', 'J’ai écouté', 'Cela a été'],
    ['Quand j’étais petit', 'J’écoutais', 'C’était'], ['Demain', 'J’écouterai', 'Ce sera'],
    ['Si j’avais plus de temps', 'J’écouterais', 'Ce serait'],
  ]
  for (const [time, verb, comment] of expected) {
    const row = extended.find(row => has(row, verb))
    assert.ok(row && has(row, time) && has(row, comment), verb)
    assert.equal(row.flat().filter(card => expected.some(([, other]) => card.target === other)).length, 1)
  }
})

test('school keeps subject opinions distinct from school-day sequencing and uniforms', () => {
  const layouts = build([
    'J’aime beaucoup = I like a lot', 'les maths = maths', 'l’histoire = history',
    'car c’est = because it is', 'facile = easy', 'parce que = because', 'le/la prof est sympa = the teacher is nice',
    'D’abord = First', 'puis = then', 'Je quitte la maison = I leave home', 'Je mange à la cantine = I eat in the canteen',
    'On porte = We wear', 'un sweat = a sweatshirt',
  ])
  const result = rows(layouts)
  assert.ok(result.some(row => has(row, 'les maths') && has(row, 'car c’est') && !has(row, 'un sweat')))
  assert.ok(result.some(row => has(row, 'l’histoire') && has(row, 'parce que') && has(row, 'le prof est sympa')))
  const day = result.find(row => has(row, 'puis') && has(row, 'Je mange à la cantine'))
  assert.ok(day && has(day, 'Je quitte la maison'))
  assert.equal(sentence(day.map(cell => cell[0]), 'fr').target, 'D’abord je quitte la maison puis je mange à la cantine.')
  assert.ok(result.some(row => has(row, 'On porte') && has(row, 'un sweat') && !has(row, 'les maths')))
})

test('town descriptions keep articles affirmative and remove them after negative de', () => {
  const result = rows(build([
    'Il y a (aussi) = There is also a', 'Il n’y a pas de = There isn’t a', 'Cependant = However',
    'un stade = a stadium', 'une église = a church', 'des magasins = shops',
    'J’habite à ___________ = I live in', 'à Londres = in London',
    'À l’avenir, je voudrais habiter = In the future I would like to live', 'à la campagne = in the country',
    'parce que c’est = because it is', 'plus = more', 'calme = calm',
    'parce qu’il y a beaucoup à faire = because there is a lot to do',
  ]))
  assert.ok(result.some(row => has(row, 'Il y a') && has(row, 'un stade')))
  const absent = result.find(row => has(row, 'Il n’y a pas de') && has(row, 'église'))
  assert.ok(absent && has(absent, 'stade') && !has(absent, 'une église'))
  const church = absent.map(cell => cell.find(card => card.target === 'église') ?? cell[0])
  assert.match(sentence(church, 'fr').target, /il n’y a pas d’église/i)
  assert.match(sentence(church, 'fr').english, /there is no church/i)
  assert.ok(result.some(row => has(row, 'J’habite') && has(row, 'à Londres')))
  assert.ok(result.some(row => has(row, 'à la campagne') && has(row, 'plus') && has(row, 'calme')))
})

test('the Higher family conclusion can use more than one whole-clause choice', () => {
  const result = rows(build([
    'Quoi qu’il en soit, = Anyway,',
    'Nous avons les mêmes goûts = We have the same tastes',
    'Nous sommes très proches = We are very close',
  ]))
  assert.ok(result.some(row => has(row, 'Quoi qu’il en soit,') && has(row, 'Nous avons les mêmes goûts') &&
    has(row, 'Nous sommes très proches')))
})
