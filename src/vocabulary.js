export const lessons = [
  {
    name: 'Free time', description: 'Present tense · MANGO', tense: 'Present', pattern: 'MANGO',
    groups: [
      ['My opinion', 'Opinions', [['Me encanta', 'I love', 'encantar'], ['Me gusta', 'I like', 'gustar'], ['Prefiero', 'I prefer', 'preferir']]],
      ['Activity or action', 'Actions', [['jugar al fútbol', 'playing football', 'fútbol'], ['escuchar música', 'listening to music', 'música'], ['ver películas', 'watching films', 'película']]],
      ['Who or where', 'Who or where', [['con mis amigos', 'with my friends', 'amigos'], ['con mi familia', 'with my family', 'familia'], ['en casa', 'at home', 'casa']]],
      ['Give reasons', 'Reasons', [['porque es divertido', 'because it is fun', 'divertido'], ['porque es relajante', 'because it is relaxing', 'relajar'], ['porque me hace feliz', 'because it makes me happy', 'feliz']]],
      ['Overall extension', 'Extensions', [['y me ayuda a desconectar', 'and it helps me switch off', 'descansar'], ['y lo hago a menudo', 'and I do it often', 'repetir'], ['y siempre me lo paso bien', 'and I always have a good time', 'alegría']]],
    ],
  },
  {
    name: 'Introductions', description: 'Present tense · Custom', tense: 'Present', pattern: 'Custom',
    groups: [
      ['Saludos', 'Custom', [['Hola,', 'Hello,', 'saludar'], ['Buenos días,', 'Good morning,', 'mañana'], ['Buenas tardes,', 'Good afternoon,', 'tarde']]],
      ['Origen', 'Custom', [['soy de Inglaterra', 'I am from England', 'Inglaterra'], ['soy de España', 'I am from Spain', 'España'], ['soy de Francia', 'I am from France', 'Francia']]],
      ['Idiomas', 'Extensions', [['y hablo español', 'and I speak Spanish', 'español'], ['y hablo inglés', 'and I speak English', 'inglés'], ['y estudio francés', 'and I study French', 'francés']]],
    ],
  },
  {
    name: 'Past holidays', description: 'Past tense · TANGO', tense: 'Past', pattern: 'TANGO',
    groups: [
      ['Time phrase', 'Time phrases', [['El verano pasado', 'Last summer', 'verano'], ['El año pasado', 'Last year', 'año'], ['Durante las vacaciones', 'During the holidays', 'vacaciones']]],
      ['Activity or action', 'Actions', [['visité un museo', 'I visited a museum', 'museo'], ['fui a la playa', 'I went to the beach', 'playa'], ['comí en un restaurante', 'I ate in a restaurant', 'restaurante']]],
      ['Who or where', 'Who or where', [['con mis amigos', 'with my friends', 'amigos'], ['con mi familia', 'with my family', 'familia'], ['con mi hermano', 'with my brother', 'hermano']]],
      ['Give reasons', 'Reasons', [['porque tenía ganas de salir', 'because I felt like going out', 'salir'], ['porque hacía buen tiempo', 'because the weather was good', 'sol']]],
      ['Overall extension', 'Extensions', [['y lo pasé muy bien', 'and I had a great time', 'alegría'], ['y saqué muchas fotos', 'and I took lots of photos', 'fotografía']]],
    ],
  },
]

const places = [['con mi familia', 'with my family'], ['con mis amigos', 'with my friends'], ['con mi mejor amigo', 'with my best friend'], ['en el centro', 'in the town centre'], ['en casa', 'at home'], ['cerca de mi casa', 'near my house']]
export const universal = {
  Present: {
    Opinions: [['Me gusta', 'I like'], ['Me encanta', 'I love'], ['Prefiero', 'I prefer'], ['No me gusta', 'I do not like'], ['Odio', 'I hate']],
    'Time phrases': [['Hoy', 'Today'], ['Normalmente', 'Normally'], ['A veces', 'Sometimes'], ['Los fines de semana', 'At weekends'], ['Después de clase', 'After school']],
    'Who or where': places,
    Reasons: [['porque es divertido', 'because it is fun'], ['porque es interesante', 'because it is interesting'], ['porque me relaja', 'because it relaxes me'], ['porque aprendo mucho', 'because I learn a lot']],
    Extensions: [['y lo hago a menudo', 'and I do it often'], ['y me ayuda a desconectar', 'and it helps me switch off'], ['aunque a veces es difícil', 'although it is sometimes difficult']],
  },
  Past: {
    Opinions: [['Me gustó', 'I liked'], ['Me encantó', 'I loved'], ['No me gustó', 'I did not like'], ['Lo pasé bien', 'I had a good time']],
    'Time phrases': [['Ayer', 'Yesterday'], ['El verano pasado', 'Last summer'], ['La semana pasada', 'Last week'], ['Durante las vacaciones', 'During the holidays'], ['Anoche', 'Last night']],
    'Who or where': places,
    Reasons: [['porque fue divertido', 'because it was fun'], ['porque hacía sol', 'because it was sunny'], ['porque tenía tiempo', 'because I had time'], ['porque quería descansar', 'because I wanted to rest']],
    Extensions: [['y lo pasé muy bien', 'and I had a great time'], ['y saqué muchas fotos', 'and I took lots of photos'], ['aunque estaba cansado', 'although I was tired']],
  },
  Future: {
    Opinions: [['Me gustará', 'I will like'], ['Me encantará', 'I will love'], ['Preferiré', 'I will prefer'], ['No me gustará', 'I will not like']],
    'Time phrases': [['Mañana', 'Tomorrow'], ['El próximo verano', 'Next summer'], ['La semana que viene', 'Next week'], ['Dentro de dos días', 'In two days'], ['Este fin de semana', 'This weekend']],
    'Who or where': places,
    Reasons: [['porque será divertido', 'because it will be fun'], ['porque hará buen tiempo', 'because the weather will be good'], ['porque tendré tiempo', 'because I will have time']],
    Extensions: [['y lo pasaré muy bien', 'and I will have a great time'], ['y sacaré muchas fotos', 'and I will take lots of photos'], ['aunque será difícil', 'although it will be difficult']],
  },
}
