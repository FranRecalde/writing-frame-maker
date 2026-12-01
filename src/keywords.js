import { infer, slug } from './model.js'
import { baseLanguage } from './languages.js'

// English | Spanish | French | German
const bank = {
  'time-phrase': `
today|hoy|aujourd’hui|heute
yesterday|ayer|hier|gestern
tomorrow|mañana|demain|morgen
at weekends|los fines de semana|le week-end|am Wochenende
after school|después de clase|après l’école|nach der Schule
during the holidays|durante las vacaciones|pendant les vacances|in den Ferien
sometimes|a veces|parfois|manchmal
every day|todos los días|tous les jours|jeden Tag`,
  'opinion-verb': `
I like|me gusta|j’aime|ich mag es
I love|me encanta|j’adore|ich liebe es
I prefer|prefiero|je préfère|ich ziehe es vor
I hate|odio|je déteste|ich hasse es
I do not like|no me gusta|je n’aime pas|ich mag es nicht
I would like|me gustaría|j’aimerais|ich möchte
I want|quiero|je veux|ich will
I can|puedo|je peux|ich kann`,
  'subject-verb': `
I am|soy|je suis|ich bin
I have|tengo|j’ai|ich habe
I live|vivo|j’habite|ich wohne
I go|voy|je vais|ich gehe
we eat|comemos|nous mangeons|wir essen
they play|juegan|ils jouent|sie spielen
I arrive|llego|j’arrive|ich komme an
I study|estudio|j’étudie|ich lerne`,
  infinitive: `
to swim|nadar|nager|schwimmen
to read|leer|lire|lesen
to play football|jugar al fútbol|jouer au football|Fußball spielen
to listen to music|escuchar música|écouter de la musique|Musik hören
to cook|cocinar|cuisiner|kochen
to watch a film|ver una película|regarder un film|einen Film schauen
to go outside|salir|sortir|rausgehen
to travel|viajar|voyager|reisen`,
  'noun-phrase': `
a book|un libro|un livre|ein Buch
a dog|un perro|un chien|ein Hund
a museum|un museo|un musée|ein Museum
a film|una película|un film|ein Film
the school|la escuela|l’école|die Schule
a friend|un amigo|un ami|ein Freund
the beach|la playa|la plage|der Strand
the music|la música|la musique|die Musik`,
  adjective: `
fun|divertido|amusant|lustig
interesting|interesante|intéressant|interessant
easy|fácil|facile|einfach
difficult|difícil|difficile|schwierig
boring|aburrido|ennuyeux|langweilig
good|bueno|bon|gut
small|pequeño|petit|klein
relaxing|relajante|relaxant|entspannend`,
  'prep-phrase': `
with my friends|con mis amigos|avec mes amis|mit meinen Freunden
with my family|con mi familia|avec ma famille|mit meiner Familie
at home|en casa|à la maison|zu Hause
in town|en la ciudad|en ville|in der Stadt
in the park|en el parque|dans le parc|im Park
near school|cerca de la escuela|près de l’école|in der Nähe der Schule
with my brother|con mi hermano|avec mon frère|mit meinem Bruder
at the cinema|en el cine|au cinéma|im Kino`,
  'reason-clause': `
because it is fun|porque es divertido|parce que c’est amusant|weil es Spaß macht
because it is easy|porque es fácil|parce que c’est facile|weil es einfach ist
because I have time|porque tengo tiempo|parce que j’ai le temps|weil ich Zeit habe
because it is interesting|porque es interesante|parce que c’est intéressant|weil es interessant ist
because I learn a lot|porque aprendo mucho|parce que j’apprends beaucoup|weil ich viel lerne
because it is sunny|porque hace sol|parce qu’il fait beau|weil die Sonne scheint
because I like it|porque me gusta|parce que j’aime ça|weil ich es mag
because it helps me|porque me ayuda|parce que ça m’aide|weil es mir hilft`,
  connective: `
and I do it often|y lo hago a menudo|et je le fais souvent|und ich mache es oft
but I have little time|pero tengo poco tiempo|mais j’ai peu de temps|aber ich habe wenig Zeit
and it is fun|y es divertido|et c’est amusant|und es macht Spaß
and I learn a lot|y aprendo mucho|et j’apprends beaucoup|und ich lerne viel
but it is difficult|pero es difícil|mais c’est difficile|aber es ist schwierig
and I do it again|y lo vuelvo a hacer|et je le refais|und ich mache es wieder
and I am happy|y estoy feliz|et je suis content|und ich bin glücklich
but it is expensive|pero es caro|mais c’est cher|aber es ist teuer`,
  negation: `
not|no|ne… pas|nicht
never|nunca|ne… jamais|nie
nothing|nada|ne… rien|nichts
no one|nadie|ne… personne|niemand
no longer|ya no|ne… plus|nicht mehr
neither|tampoco|non plus|auch nicht
not at all|para nada|pas du tout|überhaupt nicht
none|ninguno|aucun|keiner`,
  intensifier: `
very|muy|très|sehr
rather|bastante|assez|ziemlich
quite|bastante|plutôt|recht
really|realmente|vraiment|wirklich
extremely|sumamente|extrêmement|äußerst
too|demasiado|trop|zu
a bit|un poco|un peu|ein bisschen
so|tan|si|so`,
  custom: `
hello|hola|bonjour|hallo
good morning|buenos días|bonjour|guten Morgen
thanks|gracias|merci|danke
please|por favor|s’il vous plaît|bitte
see you later|hasta luego|à plus tard|bis später
yes|sí|oui|ja
excuse me|perdón|excusez-moi|Entschuldigung
goodbye|adiós|au revoir|auf Wiedersehen`,
}

export function suggestions(lang, role) {
  const index = ['es', 'fr', 'de'].indexOf(baseLanguage(lang)) + 1
  if (!index || !bank[role]) return []
  return bank[role].trim().split('\n').map(line => {
    const fields = line.split('|')
    return { target: fields[index], english: fields[0] }
  })
}

export const pairKey = ({ target, english }) => slug(target.trim()) + '\n' + slug(english.trim())
export const matchesPair = (pair, query) => slug(pair.target + ' ' + pair.english).includes(slug(query.trim()))

export function keywordsFromList(frame, inputPairs, own, col, row) {
  const role = frame.columns[col].role
  const candidates = [...frame.cards.map(card => ({ ...card, role: frame.columns[card.col]?.role })),
    ...own, ...inputPairs.map(([target, english]) => ({ target, english }))]
  return [...new Map(candidates
    .filter(pair => pair.target.trim() && pair.english.trim() &&
      (pair.role === role || (!pair.role && infer(pair.target, frame.lang, pair.english) === role)))
    .map(pair => [pairKey(pair), { target: pair.target, english: pair.english }])).values()]
    .map(pair => ({ ...pair, added: frame.cards.some(card => card.col === col && card.row === row && pairKey(card) === pairKey(pair)) }))
}
