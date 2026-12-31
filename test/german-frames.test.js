import assert from 'node:assert/strict'
import test from 'node:test'
import { buildAutomaticFrames } from '../src/automatic-frames.js'
import { generateSentences, sentence } from '../src/activities.js'
import { gridTracks } from '../src/model.js'

const build = lines => buildAutomaticFrames(lines.join('\n'), 'de').layouts
const examples = layouts => new Set(layouts.flatMap(({ frame }) => generateSentences(frame, 42, 250).map(item => item.target)))
const allTracks = layouts => layouts.flatMap(({ frame }) => gridTracks(frame))
const has = (row, text) => row.some(cell => cell.some(card => card.target === text))

test('the 30 free-time pairs form time, action and reason columns, even with Spanish selected', () => {
  const input = `Ich spiele Fußball = I play football
Ich spiele Videospiele = I play video games
Ich höre Musik = I listen to music
Ich lese Bücher = I read books
Ich sehe fern = I watch TV
Ich gehe schwimmen = I go swimming
Ich fahre Rad = I ride my bike
Ich tanze = I dance
Ich koche = I cook
Ich gehe ins Kino = I go to the cinema
Ich treffe meine Freunde = I meet up with my friends
Ich verbringe Zeit mit meiner Familie = I spend time with my family
am Wochenende = at the weekend
nach der Schule = after school
in den Ferien = during the holidays
am Samstag = on Saturday
jeden Tag = every day
einmal pro Woche = once a week
oft = often
manchmal = sometimes
selten = rarely
nie = never
Das macht Spaß = It’s fun
Das ist langweilig = It’s boring
Das ist entspannend = It’s relaxing
Das ist spannend = It’s exciting
weil es Spaß macht = because it’s fun
weil es zu teuer ist = because it’s too expensive
weil ich mich dabei entspannen kann = because it helps me relax
weil ich gern Zeit mit meinen Freunden verbringe = because I like spending time with my friends`

  for (const selected of ['es', 'de']) {
    const { detected, layouts } = buildAutomaticFrames(input, selected)
    assert.equal(detected, selected === 'es')
    const quick = layouts.find(({ id }) => id === 'quick').frame
    const stretch = layouts.find(({ id }) => id === 'stretch').frame
    assert.equal(quick.lang, 'de')
    assert.deepEqual(quick.columns.map(column => column.title), ['Time or place opener', 'Verb or action', 'Reason'])
    assert.deepEqual(stretch.columns.map(column => column.title), ['Time or place opener', 'Verb or action', 'Conjunction', 'Reason detail'])
    for (const frame of [quick, stretch]) {
      const [row] = gridTracks(frame)
      assert.deepEqual(row.map(cards => cards.length), frame === quick ? [10, 12, 4] : [10, 12, 1, 4])
      assert.equal(frame.wordBank.length, 4)
      const preview = sentence(row.map(cards => cards[0]), frame.lang)
      assert.equal(preview.target, 'Am Wochenende spiele ich Fußball, weil es Spaß macht.')
      assert.equal(preview.english, 'At the weekend I play football because it’s fun.')
      const withSeparableVerb = sentence(row.map((cards, col) => cards[col === 1 ? 4 : cards.length - 1]), frame.lang)
      assert.equal(withSeparableVerb.target, 'Nie sehe ich fern, weil ich gern Zeit mit meinen Freunden verbringe.')
    }
  }
})

test('family suggestions keep pet pronouns, features and dates in compatible tracks', () => {
  const layouts = build([
    'Ich habe == I have', 'einen Hund = a dog', 'eine Katze = a cat', 'ein Kaninchen = a rabbit',
    'Er heißt Bob = He is called Bob', 'Sie heißt Mitzi = She is called Mitzi', 'Es heißt Nudel = It is called Nudel',
    'schwarze Haare = black hair', 'blaue Augen = blue eyes', 'am = on the', 'ersten = 1st',
    'Januar = January', 'Geburtstag = birthday',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Ich habe einen Hund. Er heißt Bob.'))
  assert.ok(result.has('Ich habe eine Katze. Sie heißt Mitzi.'))
  assert.ok(result.has('Ich habe ein Kaninchen. Es heißt Nudel.'))
  assert.ok(!result.has('Ich habe eine Katze. Er heißt Bob.'))
  assert.ok(result.has('Ich habe am ersten Januar Geburtstag.'))
  assert.ok(layouts.every(({ frame }) => frame.columns.length >= 3 && frame.columns.length <= 5))
})

test('sport keeps each hobby with its verb and keeps question word order', () => {
  const layouts = build([
    'Ich spiele = I play', 'Spielst du? = Do you play?', 'Fußball = football',
    'Gitarre = guitar', 'nicht gern = do not enjoy', 'Ich fahre = I ride', 'Rad = bike',
    'Ich mache = I do', 'Judo = judo', 'Ich gehe = I go', 'oft = often', 'ins Kino = to the cinema',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Ich spiele nicht gern Fußball.'))
  assert.ok(result.has('Spielst du oft Gitarre?'))
  assert.ok(result.has('Ich fahre oft Rad.'))
  assert.ok(result.has('Ich mache oft Judo.'))
  assert.ok(result.has('Ich gehe oft ins Kino.'))
  assert.ok(![...result].some(line => /fahre .*Fußball|spiele .*Rad/.test(line)))
})

test('school clauses use verb-second timetable order and verb-final reasons', () => {
  const layouts = build([
    'Ich mag = I like', 'Mathe = Maths', 'Deutsch = German', 'weil es = because it',
    'weil ich es = because I', 'interessant = interesting', 'ist = is', 'finde = find',
    'Am Montag = On Monday', 'in der ersten Stunde = in the first period', 'Ich habe = I have',
    'In der Schule = In school', 'Man darf nicht = You are not allowed to',
    'laufen = run', 'keine Handys benutzen = not use mobiles', 'Kaugummi kauen = chew gum',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Ich mag Mathe, weil es interessant ist.'))
  assert.ok(result.has('Ich mag Mathe, weil ich es interessant finde.'))
  assert.ok(![...result].some(line => /weil es .*finde|weil ich es .*ist/.test(line)))
  assert.ok(result.has('Am Montag in der ersten Stunde habe ich Deutsch.'))
  assert.ok(result.has('In der Schule darf man nicht laufen.'))
  assert.ok(![...result].some(line => line.includes('nicht keine')))
})

test('travel distinguishes buying, ordering, town facilities and holiday plans', () => {
  const layouts = build([
    'Es gibt = There is', 'einen Bahnhof = a train station', 'keine Kirche = no church',
    'Ich möchte = I would like', 'einen Kuli = a pen', 'kaufen = to buy', 'ein = a', 'eine = a',
    'Cola = cola', 'Eis = ice cream', 'bitte = please', 'Ich werde = I will',
    'in den Sommerferien = in the summer holidays', 'segeln = sail', 'Souvenirs kaufen = buy souvenirs', 'und = and',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Es gibt einen Bahnhof.'))
  assert.ok(result.has('Es gibt keine Kirche.'))
  assert.ok(result.has('Ich möchte einen Kuli kaufen.'))
  assert.ok(result.has('Ich möchte eine Cola bitte.'))
  assert.ok(result.has('Ich möchte ein Eis bitte.'))
  assert.ok(result.has('Ich werde in den Sommerferien segeln und Souvenirs kaufen.'))
  assert.ok(![...result].some(line => /ein Cola|eine Eis|Es gibt einen Kuli/.test(line)))
  assert.ok(allTracks(layouts).every(row => row.length <= 5))
})

test('unclear German chunks stay available in a three-column Word bank frame', () => {
  const [layout] = build(['vielleicht = perhaps', 'irgendwo = somewhere'])
  assert.equal(layout.id, 'manual')
  assert.equal(layout.frame.columns.length, 3)
  assert.equal(layout.frame.wordBank.length, 2)
  assert.ok(!allTracks([layout]).some(row => has(row, 'vielleicht')))
})

test('holiday perfect follows a time opener and keeps sein and haben with their participles', () => {
  const layouts = build([
    'Letztes Jahr = Last year', 'Ich bin = I went', 'Wir sind = We',
    'Ich habe = I', 'Wir haben = We', 'nach Spanien = to Spain', 'mit dem Zug = by train',
    'gefahren = went', 'Eis = ice cream', 'gegessen = eaten',
    'in einem Hotel = in a hotel', 'übernachtet = stayed',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Letztes Jahr bin ich mit dem Zug nach Spanien gefahren.'))
  assert.ok(result.has('Ich habe Eis gegessen.'))
  assert.ok(result.has('Ich habe in einem Hotel übernachtet.'))
  assert.ok(![...result].some(text => /\b(?:habe|haben) .*gefahren|\b(?:bin|sind) .*gegessen/.test(text)))
  const bilingual = layouts.flatMap(({ frame }) => generateSentences(frame, 42, 150))
  assert.ok(bilingual.some(item => item.english === 'Last year I travelled by train to Spain.'))
})

test('split role-model auxiliaries are paired with the subject and the right participle', () => {
  const result = examples(build([
    'Ich = I', 'Er = He', 'habe = have', 'hat = has', 'bin = am', 'ist = is',
    'nach Afrika = to Africa', 'gefahren = travelled', 'viele Preise = many prizes', 'gewonnen = won',
  ]))
  assert.ok(result.has('Er hat viele Preise gewonnen.'))
  assert.ok(result.has('Ich bin nach Afrika gefahren.'))
  assert.ok(![...result].some(text => /ich hat|er bin|hat .*gefahren|bin .*gewonnen/i.test(text)))
})

test('media preferences and film judgements keep the grammatical verb at the end', () => {
  const layouts = build([
    'Ich sehe = I watch', 'Ich höre = I listen to', 'tierisch gern = avidly', 'Horrorfilme = horror films',
    'Jazzmusik = jazz music', 'weil sie = because it', 'melodisch = melodic', 'ist = is',
    'Ich habe = I', 'den Film = the film', 'total = totally', 'gruselig = creepy', 'gefunden = found',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Ich sehe tierisch gern Horrorfilme.'))
  assert.ok(result.has('Ich höre tierisch gern Jazzmusik, weil sie melodisch ist.'))
  assert.ok(result.has('Ich habe den Film total gruselig gefunden.'))
  const bilingual = layouts.flatMap(({ frame }) => generateSentences(frame, 42, 100))
  assert.ok(bilingual.some(item => item.english === 'I found the film totally creepy.'))
})

test('career hopes distinguish modal infinitives from infinitives with zu', () => {
  const result = examples(build([
    'Wenn ich die Schule verlasse = When I leave school', 'werde ich = I will',
    'einen Job finden = find a job', 'weil ich Geld verdienen möchte = because I want to earn money',
    'Ich möchte = I would like', 'Arzt = a doctor', 'werden = to become',
    'Ich habe vor = I plan', 'zu werden = to become', 'mit Kindern = with children',
    'arbeiten = to work', 'zu arbeiten = to work',
  ]))
  assert.ok(result.has('Wenn ich die Schule verlasse, werde ich einen Job finden, weil ich Geld verdienen möchte.'))
  assert.ok(result.has('Ich möchte Arzt werden.'))
  assert.ok(result.has('Ich habe vor, mit Kindern zu arbeiten.'))
  assert.ok(![...result].some(text => /möchte Arzt zu werden|habe vor, mit Kindern arbeiten/.test(text)))
})

test('the legacy packs add family relationships and separable daily-routine verbs', () => {
  const result = examples(build([
    'Ich verstehe mich gut mit = I get on well with', 'meiner Schwester = my sister',
    'Ich stehe = I get up', 'um sieben Uhr = at seven o’clock', 'auf = up',
    'Ich ziehe mich = I get dressed', 'an = on',
  ]))
  assert.ok(result.has('Ich verstehe mich gut mit meiner Schwester.'))
  assert.ok(result.has('Ich stehe um sieben Uhr auf.'))
  assert.ok(result.has('Ich ziehe mich um sieben Uhr an.'))
})

test('festival and birthday tracks match dates and keep the final infinitive with its activity', () => {
  const result = examples(build([
    'Zu Weihnachten = At Christmas', 'Gehen wir = We go', 'normalerweise = usually', 'in die Kirche = to church',
    'In Deutschland = In Germany', 'feiert man = people celebrate', 'im Februar = in February', 'im Oktober = in October',
    'Karneval = Carnival', 'Oktoberfest = Oktoberfest', 'bei dem es Umzüge in den Straßen gibt = when there are street parades',
    'Mein Lieblingsfest ist = My favourite festival is', 'Ostern, = Easter', 'weil das Essen immer lecker ist. = because the food is always delicious',
    'Zu meinem nächsten Geburtstag = On my next birthday', 'werde ich = I will', 'einkaufen = shopping',
    'eine Grillparty = a barbecue party', 'gehen = go', 'machen = have',
  ]))
  assert.ok(result.has('Zu Weihnachten gehen wir normalerweise in die Kirche.'))
  assert.ok(result.has('In Deutschland feiert man im Februar Karneval, bei dem es Umzüge in den Straßen gibt.'))
  assert.ok(result.has('In Deutschland feiert man im Oktober Oktoberfest.'))
  assert.ok(result.has('Mein Lieblingsfest ist Ostern, weil das Essen immer lecker ist.'))
  assert.ok(result.has('Zu meinem nächsten Geburtstag werde ich einkaufen gehen.'))
  assert.ok(result.has('Zu meinem nächsten Geburtstag werde ich eine Grillparty machen.'))
  assert.ok(![...result].some(line => /Februar Oktoberfest|Oktober Karneval|einkaufen machen|Grillparty gehen/.test(line)))
})

test('technology reasons keep compatible claims and dative phrases after von', () => {
  const layouts = build([
    'Ich benutze = I use', 'jeden Tag = every day', 'soziale Medien = social media',
    'sozialen Medien = social media', 'und ich denke, = and I think',
    'Ein Vorteil von = An advantage of', 'Ein Nachteil von = A disadvantage of', 'ist, = is',
    'dass es nützlich ist, = that it is useful', 'dass es gefährlich ist, = that it is dangerous',
    'weil man mit Freunden in Kontakt bleiben kann = because you can stay in touch with friends',
    'weil die Daten nicht sicher sind = because the data is not secure',
  ])
  const result = examples(layouts)
  assert.ok(result.has('Ein Vorteil von sozialen Medien ist, dass es nützlich ist, weil man mit Freunden in Kontakt bleiben kann.'))
  assert.ok(result.has('Ein Nachteil von sozialen Medien ist, dass es gefährlich ist, weil die Daten nicht sicher sind.'))
  assert.ok(result.has('Ich benutze jeden Tag soziale Medien und ich denke, dass es nützlich ist, weil man mit Freunden in Kontakt bleiben kann.'))
  assert.ok(![...result].some(line => /Vorteil von soziale Medien|Vorteil .*gefährlich|Nachteil .*nützlich/.test(line)))
  assert.ok(layouts.every(({ frame }) => frame.columns.length >= 3 && frame.columns.length <= 5))
})

test('technology distinguishes online safety negation and past and future activities', () => {
  const result = examples(build([
    'Man muss = You must', 'immer = always', 'ein sicheres Passwort haben = have a secure password',
    'Man soll = You should', 'keine = no', 'privaten Fotos hochladen = upload private photos',
    'Morgen, (wenn ich die Zeit habe), werde ich = Tomorrow, if I have time, I will',
    'neue Fotos hochladen, = upload new photos', 'weil es großen Spaß macht = because it is lots of fun',
    'Gestern habe ich = Yesterday I', 'neue Fotos hochgeladen, = uploaded new photos',
    'und es war sehr entspannend = and it was very relaxing',
  ]))
  assert.ok(result.has('Man muss immer ein sicheres Passwort haben.'))
  assert.ok(result.has('Man soll keine privaten Fotos hochladen.'))
  assert.ok(result.has('Morgen, (wenn ich die Zeit habe), werde ich neue Fotos hochladen, weil es großen Spaß macht.'))
  assert.ok(result.has('Gestern habe ich neue Fotos hochgeladen und es war sehr entspannend.'))
  assert.ok(![...result].some(line => /muss keine|keine ein sicheres|werde ich .*hochgeladen|Gestern habe ich .*hochladen/.test(line)))
})
