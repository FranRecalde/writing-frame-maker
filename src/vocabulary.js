// Each line holds parallel English, Spanish, French and German chunks.
const group = (role, text, title) => ({ role, title, pairs: text.trim().split('\n').map(line => line.split('|')) })

export const lessons = [
  { name: 'Free time', groups: [
    group('opinion-verb', `
I love|Me encanta|J’adore|Ich liebe es,
I like|Me gusta|J’aime|Ich mag es,
I prefer|Prefiero|Je préfère|Ich ziehe es vor,`),
    group('infinitive', `
playing football|jugar al fútbol|jouer au football|Fußball zu spielen
listening to music|escuchar música|écouter de la musique|Musik zu hören
watching films|ver películas|regarder des films|Filme zu schauen`),
    group('prep-phrase', `
with my friends|con mis amigos|avec mes amis|mit meinen Freunden
with my family|con mi familia|avec ma famille|mit meiner Familie
at home|en casa|à la maison|zu Hause`),
    group('reason-clause', `
because it is fun|porque es divertido|parce que c’est amusant|weil es Spaß macht
because it is relaxing|porque es relajante|parce que c’est relaxant|weil es entspannend ist
because it makes me happy|porque me hace feliz|parce que ça me rend heureux|weil es mich glücklich macht`),
    group('connective', `
and it helps me switch off|y me ayuda a desconectar|et ça m’aide à décompresser|und es hilft mir abzuschalten
and I do it often|y lo hago a menudo|et je le fais souvent|und ich mache es oft
and I always have a good time|y siempre me lo paso bien|et je m’amuse toujours|und ich habe immer Spaß`),
  ] },
  { name: 'Introductions', groups: [
    group('custom', `
Hello,|Hola,|Bonjour,|Hallo,
Good morning,|Buenos días,|Bonjour à tous,|Guten Morgen,
Good afternoon,|Buenas tardes,|Bon après-midi,|Guten Tag,`, ['Saludos', 'Salutations', 'Begrüßung']),
    group('subject-verb', `
I am from England|soy de Inglaterra|je viens d’Angleterre|ich komme aus England
I am from Spain|soy de España|je viens d’Espagne|ich komme aus Spanien
I am from France|soy de Francia|je viens de France|ich komme aus Frankreich`),
    group('connective', `
and I speak Spanish|y hablo español|et je parle espagnol|und ich spreche Spanisch
and I speak English|y hablo inglés|et je parle anglais|und ich spreche Englisch
and I study French|y estudio francés|et j’étudie le français|und ich lerne Französisch`),
  ] },
  { name: 'Past holidays', groups: [
    group('time-phrase', `
Last summer|El verano pasado|L’été dernier|Letzten Sommer
Last year|El año pasado|L’année dernière|Letztes Jahr
During the holidays|Durante las vacaciones|Pendant les vacances|In den Ferien`),
    group('subject-verb', `
I visited a museum|visité un museo|j’ai visité un musée|besuchte ich ein Museum
I went to the beach|fui a la playa|je suis allé à la plage|ging ich an den Strand
I ate in a restaurant|comí en un restaurante|j’ai mangé au restaurant|aß ich in einem Restaurant`),
    group('prep-phrase', `
with my friends|con mis amigos|avec mes amis|mit meinen Freunden
with my family|con mi familia|avec ma famille|mit meiner Familie
with my brother|con mi hermano|avec mon frère|mit meinem Bruder`),
    group('reason-clause', `
because I felt like going out|porque tenía ganas de salir|parce que j’avais envie de sortir|weil ich ausgehen wollte
because the weather was good|porque hacía buen tiempo|parce qu’il faisait beau|weil das Wetter schön war`),
    group('connective', `
and I had a great time|y lo pasé muy bien|et je me suis bien amusé|und ich hatte viel Spaß
and I took lots of photos|y saqué muchas fotos|et j’ai pris beaucoup de photos|und ich machte viele Fotos`),
  ] },
]
