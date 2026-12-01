export const languages = { es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese' }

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
export function heading(role, lang) {
  const code = baseLanguage(lang)
  return roles[role][['es', 'fr', 'de'].indexOf(code) + 1] ??
    additional[code]?.[roleIds.indexOf(role)] ?? roles[role][0]
}

export const germanReason = 'After weil, put the conjugated verb at the end of the clause.'
