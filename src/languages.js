export const languages = { es: 'Spanish', fr: 'French', de: 'German' }

export function validLanguage(code) {
  if (typeof code !== 'string' || code.length > 50) return false
  try { return Boolean(Intl.getCanonicalLocales(code).length) } catch { return false }
}

export const baseLanguage = (lang = 'es') => lang.toLowerCase().split('-')[0]
export const languageName = (lang = 'es', name) => name?.trim() || languages[baseLanguage(lang)] ||
  (validLanguage(lang) ? new Intl.DisplayNames(['en'], { type: 'language' }).of(lang) : 'Target language')

export const roles = {
  'time-phrase': ['Time phrase (adverbial)', 'Expresión temporal', 'Expression de temps', 'Zeitangabe'],
  'opinion-verb': ['Opinion verb + infinitive', 'Verbo de opinión', "Verbe d’opinion", 'Meinungsverb'],
  'subject-verb': ['Subject + conjugated verb', 'Sujeto + verbo', 'Sujet + verbe', 'Subjekt + Verb'],
  infinitive: ['Infinitive / verb phrase', 'Infinitivo', 'Infinitif', 'Infinitiv (für Modalverben am Satzende)'],
  'noun-phrase': ['Noun phrase (article + noun)', 'Sustantivo', 'Groupe nominal', 'Nomen'],
  adjective: ['Adjective (agreement)', 'Adjetivo', 'Adjectif', 'Adjektiv'],
  'prep-phrase': ['Prepositional phrase (who / where)', 'Con quién o dónde', 'Avec qui ou où', 'Mit wem oder wo'],
  'reason-clause': ['Subordinate clause: because + verb', 'porque…', 'parce que…', 'weil… (Verb am Ende)'],
  connective: ['Connective + extra clause', 'Conector', 'Connecteur', 'Konnektor'],
  negation: ['Negation', 'Negación', 'Négation', 'Verneinung'],
  intensifier: ['Intensifier', 'Intensificador', 'Intensificateur', 'Verstärker'],
  custom: ['Custom', 'Otras palabras', 'Autres mots', 'Weitere Wörter'],
}
const additional = {
  it: ['Espressione di tempo', 'Verbo di opinione', 'Soggetto + verbo', 'Infinito', 'Gruppo nominale', 'Aggettivo', 'Con chi o dove', 'perché…', 'Connettivo', 'Negazione', 'Intensificatore', 'Altre parole'],
  pt: ['Expressão de tempo', 'Verbo de opinião', 'Sujeito + verbo', 'Infinitivo', 'Grupo nominal', 'Adjetivo', 'Com quem ou onde', 'porque…', 'Conector', 'Negação', 'Intensificador', 'Outras palavras'],
}
export const roleIds = Object.keys(roles)
export const spanishFrameSlots = {
  condition: ['Condition', 'custom', 'Condición'],
  time: ['Time', 'time-phrase', 'Cuándo'],
  topic: ['Topic', 'noun-phrase', 'Tema'],
  opinion: ['Opinion or intention', 'opinion-verb', 'Opinión o intención'],
  profileLead: ['Celebrity introduction', 'subject-verb', 'Presentación de la celebridad'],
  name: ['Name', 'noun-phrase', 'Nombre'],
  comparisonReason: ['Reason for comparison', 'reason-clause', 'Motivo de la comparación'],
  verb: ['Verb or action', 'subject-verb', 'Verbo o acción'],
  activity: ['Infinitive activity', 'infinitive', 'Actividad en infinitivo'],
  gerund: ['Action in progress', 'custom', 'Actividad en gerundio'],
  object: ['Person, place or thing', 'noun-phrase', 'Persona, lugar o cosa'],
  detail: ['Who or where', 'prep-phrase', 'Con quién o dónde'],
  degree: ['Degree of comparison', 'intensifier', 'Grado de comparación'],
  quality: ['Description', 'adjective', 'Descripción'],
  joinDescription: ['Description link', 'connective', 'Enlace de descripción'],
  extraDescription: ['Further description', 'custom', 'Otra descripción'],
  link: ['Comparison link', 'connective', 'Enlace de comparación'],
  second: ['Second thing compared', 'custom', 'Segundo elemento'],
  reason: ['Reason', 'reason-clause', 'Motivo'],
  auxiliary: ['Reason verb', 'subject-verb', 'Verbo del motivo'],
  reasonQuality: ['Reason description', 'adjective', 'Descripción del motivo'],
  contrast: ['Contrast', 'connective', 'Contraste'],
  contrastClause: ['Contrasting clause', 'subject-verb', 'Frase de contraste'],
  opinionLead: ['Opinion', 'opinion-verb', 'Opinión'],
  article: ['Article', 'custom', 'Artículo'],
  reasonPart: ['Reason detail', 'custom', 'Detalle del motivo'],
  purpose: ['Purpose', 'connective', 'Finalidad'],
  purposePart: ['Purpose activity', 'infinitive', 'Actividad con para'],
  relative: ['Linking phrase', 'connective', 'Enlace'],
  relativePart: ['Extra detail', 'custom', 'Más detalles'],
  versus: ['Comparison link', 'connective', 'Enlace de comparación'],
  comment: ['Comment', 'custom', 'Comentario'],
  sentence: ['Complete sentences', 'custom', 'Frases completas'],
  manual: ['New column', 'custom', 'Nueva columna'],
}

const columnHeadings = {
  'time-phrase': 'Time',
  'opinion-verb': 'Opinion',
  'subject-verb': 'Subject and verb',
  infinitive: 'Infinitive',
  'noun-phrase': 'Noun phrase',
  adjective: 'Adjective',
  'prep-phrase': 'Who or where',
  'reason-clause': 'Reason',
  connective: 'Link',
  negation: 'Negation',
  intensifier: 'Intensifier',
  custom: 'Other phrases',
}

export const heading = role => columnHeadings[role]

function previousHeading(role, lang) {
  const code = baseLanguage(lang)
  return roles[role][['es', 'fr', 'de'].indexOf(code) + 1] ??
    additional[code]?.[roleIds.indexOf(role)] ?? roles[role][0]
}

const spanishTitleTranslations = new Map(Object.values(spanishFrameSlots).map(([title, , previous]) => [previous, title]))
const previousGreetings = ['Saludos', 'Salutations', 'Begrüßung']

export function englishColumnTitle(title, role, lang) {
  if (previousGreetings.includes(title)) return 'Greetings'
  return spanishTitleTranslations.get(title) ??
    (title === previousHeading(role, lang) ? heading(role) : title)
}

export const germanReason = 'After weil, put the conjugated verb at the end of the clause.'
