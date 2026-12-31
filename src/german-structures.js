// General German sentence patterns. Phrases are split into subject, verb and the rest, so the verb can move:
// second after an opening phrase (Morgen gehe ich) and last after weil, dass or wenn (weil ich gehe).
import { cell, entryIds, later, rowBuilder, without } from './full-frame.js'
import { adjectiveEnding, adjectiveGloss, bareVerbGloss, bodyPart, functionWord, jobGloss, occupations, place, subjectGloss } from './spanish-structures.js'

export const germanFullSlots = {
  time: ['Time or place opener', 'time-phrase'], opinion: ['Opinion starter', 'opinion-verb'], subject: ['Person or subject', 'noun-phrase'],
  verb: ['Verb or action', 'subject-verb'], object: ['Person, place or thing', 'noun-phrase'], article: ['Article', 'custom'],
  quality: ['Description', 'adjective'], degree: ['Strength of opinion', 'intensifier'], detail: ['Who with, how or where', 'prep-phrase'],
  final: ['Activity or final verb', 'infinitive'], tail: ['Final verb', 'custom'], link: ['Link', 'connective'],
  reason: ['Reason', 'reason-clause'], reasonPart: ['Reason detail', 'custom'], purpose: ['Purpose', 'connective'], extra: ['Further detail', 'custom'],
}

const pronoun = /^(?:er\/sie|sie\/er|ich|du|er|sie|es|man|wir|ihr|das)$/
const modal = /^(?:kann|kannst|konnen|konnt|konnte|konnten|konntest|muss|musst|mussen|musste|mussten|musste|will|willst|wollen|wollte|wollten|mochte|mochtest|mochten|darf|darfst|durfen|durfte|durften|soll|sollst|sollen|sollte|sollten|werde|wirst|wird|werden|wurde|wurden|wurdest)$/
const beVerb = /^(?:bin|bist|ist|sind|seid|war|waren|warst|ware|waren)$/
const haveVerb = /^(?:habe|hast|hat|haben|habt|hatte|hatten)$/
// Prepositions, articles and other small words that keep a small letter and are never verbs.
const smallWord = /^(?:mich|mir|dich|dir|sich|uns|euch|ihn|ihm|ihr|ihnen|den|die|das|dem|der|des|ein|eine|einen|einem|einer|kein|keine|keinen|keinem|keiner|mein|meine|meinen|meinem|meiner|dein|deine|sein|seine|seinen|seinem|seiner|ihre|ihren|ihrem|ihrer|unser|unsere|unserem|unserer|nicht|gern|gerne|lieber|oft|immer|nie|sehr|zu|zur|zum|im|in|ins|am|an|ans|auf|aus|bei|beim|mit|nach|von|vom|vor|fur|uber|um|ohne|gegen|durch|seit|neben|hinter|unter|zwischen|gegenuber|viel|viele|mehr|weniger|gut|auch|es|man|heute|morgen|gestern|manchmal|schon|noch|nur|so|als|wie|bald|zwei|drei|vier|funf|acht|jeden|jede|jedes|dort|hier|da|zusammen|allein|nichts|etwas|alles|leute|andere|anderen|anderer)$/
const preposition = /^(?:mit|ohne|in|im|ins|auf|an|am|ans|bei|beim|nach|zu|zum|zur|neben|gegenuber|hinter|vor|unter|zwischen|aus|von|vom|seit|fur|um|uber|durch|zusammen|allein|draussen|drinnen|dort|hier|online|zuhause)(?: |$)/
const smallPreposition = /^(?:mit|ohne|in|auf|an|bei|nach|zu|neben|gegenuber|gegenuber von|hinter|vor|unter|aus|von|fur|in der nahe von|weit (?:weg )?von|links von|rechts von|zwischen)$/
const dativeAfter = /(?:^| )(?:mit|bei|neben|gegenuber|hinter|vor|aus|von|zu|nach|unter)$/
const determiner = /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|kein|keine|keinen|mein|meine|meinen|meinem|meiner|dein|deine|sein|seine|seinen|seinem|seiner|ihr|ihre|ihren|ihrem|ihrer|unser|unsere|viel|viele|mehr|weniger|zu viel|zu viele|wenig|wenige|zwei|drei|vier|funf|sechs|einige|dieser|diese|dieses) \S/
const timeStart = /^(?:heute|morgen|gestern|vorgestern|fruher|heutzutage|jetzt|nun|spater|danach|dann|zuerst|zuletzt|schliesslich|normalerweise|manchmal|oft|immer|nie|selten|meistens|ab und zu|taglich|jeden|jede|jedes|letzte|letzten|letztes|nachste|nachsten|nachstes|vor \S+ (?:jahr|jahren|tagen|wochen|monat|monaten)|in (?:der|den) (?:zukunft|ferien|sommerferien|schulferien|pause|woche|vergangenheit|mittagspause|nacht)|in \S+ jahren|am (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|morgen|nachmittag|abend|vormittag|anfang|ersten tag|letzten tag)|im (?:sommer|winter|fruhling|herbst|januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember|urlaub)|nach der schule|vor der schule|nach (?:dem|der|den) \S+$|wahrend|um \S+ uhr|(?:einmal|zweimal|dreimal) |zum (?:fruhstuck|mittagessen|abendessen|geburtstag)|zu (?:weihnachten|ostern|silvester)|abends|morgens|nachmittags|montags|samstags|sonntags)/
const viewpoint = /^(?:meiner meinung nach|meiner ansicht nach|meines erachtens|auf dem (?:foto|bild)|im (?:vordergrund|hintergrund)|einerseits|andererseits|ausserdem|leider|zum gluck|deshalb|deswegen|trotzdem|jedoch|personlich|im allgemeinen)$/
const subordinator = /^(?:weil|da|dass|obwohl|damit|wenn|ob)$/
const closesWithSubordinator = /, dass$|(?:^| )dass$/
const degreeAlone = /^(?:sehr|ziemlich|ein bisschen|total|wirklich|echt|zu|besonders|gar nicht|nicht|uberhaupt nicht|so|ganz|recht|extrem|super|wahnsinnig|nie|immer)$/
const adjectiveList = /^(?:ungerecht|gerecht|laut|leise|streng|sauber|schmutzig|sicher|sonnig|windig|wolkig|neblig|warm|kalt|heiss|toll|super|spannend|langweilig|lustig|schrecklich|furchtbar|prima|klasse|spitze|anstrengend|ermudend|nutzlich|nutzlos|wichtig|interessant|faszinierend|schwierig|schwer|einfach|leicht|teuer|billig|nervig|nett|frech|schuchtern|faul|fleissig|begabt|grosszugig|lecker|gefahrlich|ungesund|gesund)$/
const participle = /(?:^| )(?:\S*ge\S+(?:t|en)|(?:be|ver|er|ent|zer|unter|uber)\S+(?:t|en)|\S+iert)$/
const notParticiple = /(?:^| )(?:gehen|geben|geniessen|gewinnen|gefallen|begeistert|\S*gesamt|besten|bekannt|beruhmt|begabt|beliebt|verboten|gern|berge?n|\S+sagen|besuchen|bekommen|benutzen|verbringen|vermeiden|verdienen|verkaufen|verstehen|erleben|erklaren|beantworten|bedienen|bleiben|bringen|unterrichten|uberraschen|\S*gegen)$/
const motion = /(?:gefahren|gegangen|geflogen|geblieben|gewesen|gereist|gelaufen|gerannt|gewandert|geschwommen|gekommen|gestiegen|geworden|aufgestanden|aufgewacht|gefallen|gestorben|geritten|passiert|gesegelt|geklettert|umgezogen)$/
const complete = /^(?:laufe|lauft|schwimme|schwimmt|schwimmen|tanze|tanzt|tanzen|koche|kocht|kochen|lese|liest|lesen|schlafe|schlaft|singe|singt|singen|lache|lacht|lachen|arbeite|arbeitet|arbeiten|jogge|joggt|rauche|raucht|rauchen|reise|reist|reisen|wandere|zeichne|male|malt|segle|reite|reitet|faulenze|bete|regnet|schneit|laufen|spielt|spielen|schlafen|joggen|sitzt|steht|weint|esse nicht|chatte|surfe|trainiere|entspanne|fruhstucke|fruhstuckt|fruhstucken|heirate|jobbe)$/
const separablePrefix = /^(fern|an|auf|aus|ein|mit|vor|zuruck|weg|ab|teil|statt|kennen|zu|herunter|runter|hoch|nach|um|weiter)(?=(?:seh|ruf|steh|geh|kauf|nehm|bring|bereit|komm|werf|hang|mach|lad|schau|raum|wasch|hor|lern|find|arbeit|ziehe?|fahr|gib|geb|wach|probier|halt|trock|leg|pack|sitz|lauf|lass)\S*n$)/
const drink = /\b(?:hot chocolate|smoothies?|squash|water|juice|milk|coffee|tea|lemonade|drinks?|wine|beer|alcohol|coke|soda)\b/
const personGloss = /^(?:my|your|his|her|our|the) (?:\S+ )?(?:mother|father|mum|dad|parents|brother|sister|brothers|sisters|stepfather|stepmother|uncle|aunt|cousins?|grandfather|grandmother|grandparents|friends?|girlfriend|boyfriend|family|teachers?|neighbours?|children|partner|people)$/

const plain = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ß', 'ss')
const tidy = text => text.trim().replace(/[.!…]+$/, '').trim()
const small = text => text.replace(/^\p{Lu}/u, letter => letter.toLowerCase())
const isLower = word => /^\p{Ll}/u.test(word)

// "ich habe Tennis gespielt" and "habe ich Tennis gespielt" are the same statement in two orders.
export function clauseParts(target) {
  const list = tidy(target).split(/\s+/)
  const [first = '', second = ''] = list.map(plain)
  const verbLike = word => word && !smallWord.test(plain(word)) && isLower(word) && /(?:e|t|st|en|n|te|ten|ss|ill|ag|ann|arf|oll|ar|in|eiss)$/.test(plain(word))
  if (pronoun.test(first) && first !== 'das' && list.length > 1 && verbLike(list[1])) return { subject: small(list[0]), verb: list[1], rest: list.slice(2).join(' ') }
  if (first === 'das' && /^(?:ist|war|macht|ware|hat|finde)$/.test(second)) return { subject: 'das', verb: list[1], rest: list.slice(2).join(' ') }
  if (pronoun.test(second) && second !== 'das' && !smallWord.test(first) && !subordinator.test(first) && /(?:e|t|st|n|ss|ill|ag|ann|arf|oll|ar|in)$/.test(first) && !/^(?:und|aber|denn|wenn|dann|als|jetzt|heute|nicht)$/.test(first)) {
    return { subject: small(list[1]), verb: small(list[0]), rest: list.slice(2).join(' ') }
  }
  return null
}
const order = {
  normal: ({ subject, verb, rest }) => [subject, verb, rest].filter(Boolean).join(' '),
  inverted: ({ subject, verb, rest }) => [verb, subject, rest].filter(Boolean).join(' '),
  final: ({ subject, verb, rest }) => [subject, rest, verb].filter(Boolean).join(' '),
}

// Inserts zu before the last verb: im Ausland arbeiten → im Ausland zu arbeiten, fernsehen → fernzusehen.
export function withZu(target) {
  const list = tidy(target).split(' ')
  const last = list.pop()
  const prefix = separablePrefix.exec(plain(last))?.[1]
  return [...list, prefix ? last.slice(0, prefix.length) + 'zu' + last.slice(prefix.length) : 'zu ' + last].join(' ')
}

// Strong endings after ein and kein: einen schwarzen Hund, eine schwarze Katze, ein schwarzes Pferd.
export function inflect(adjective, article) {
  const word = tidy(adjective)
  const ending = { einen: 'en', eine: 'e', ein: 'es', keinen: 'en', keine: 'e', kein: 'es', meinen: 'en', meine: 'e', mein: 'es', plural: 'e' }[plain(article)]
  if (!ending || /^(?:lila|rosa|orange|beige|super|prima|klasse)$/i.test(word)) return word
  const known = /^(.*[^e])e([nrsm]?)$/.exec(word)
  if (known && /^(?:schwarz|weiss|braun|blau|grun|rot|gelb|grau|gross|klein|alt|neu|jung|lang|kurz|blond|lockig|glatt|schon|modern|gut|lieb|suss|hellblau|dunkelbraun|dunkl|teur|hoh)$/.test(plain(known[1]))) return known[1] + ending
  return word.replace(/^dunkel$/, 'dunkl').replace(/^teuer$/, 'teur').replace(/^hoch$/, 'hoh').replace(/e$/, '') + ending
}

const dative = target => {
  const words = target.trim().split(/\s+/)
  const changed = { der: 'dem', das: 'dem', die: 'der', ein: 'einem', eine: 'einer', einen: 'einem', mein: 'meinem', meine: 'meiner', meinen: 'meinem', sein: 'seinem', seine: 'seiner', ihr: 'ihrem', ihre: 'ihrer', unser: 'unserem', unsere: 'unserer' }[words[0].toLowerCase()]
  return changed ? [changed, ...words.slice(1)].join(' ') : target
}
const pluralGloss = /(?:[^s]s|children|people|parents)$/

export function kindOfGerman(entry) {
  const { target, de, en } = entry
  const say = (kind, extra) => ({ kind, ...extra })
  const text = tidy(target)
  const last = de.split(' ').at(-1)
  if (/^(?:und|oder|aber)$/.test(de)) return say('link')
  if (/^(?:aber|und) (?:jetzt|heute|fruher|morgen|spater|dann|in der zukunft)$/.test(de)) return say('linkOpener')
  if (/^denn$/.test(de)) return say('mainCause')
  if (/^(?:weil|da|obwohl)$/.test(de)) return say('cause')
  if (/^denn /.test(de)) {
    const parts = clauseParts(text.replace(/^\S+\s+/, ''))
    return say(parts && beVerb.test(plain(parts.verb)) && !parts.rest ? 'causeBe' : 'causeWhole')
  }
  if (/^(?:weil|da|obwohl) /.test(de)) {
    const words = de.split(' ')
    if (words.length === 2 && pronoun.test(words[1]) || /^(?:weil|da) (?:ich|er|sie|es|wir|man) (?:gern|gerne|so gern|nicht gern)$/.test(de)) return say('causeSubject', { subject: words[1], glad: /gern/.test(de) })
    return say('causeWhole')
  }
  if (/^um$/.test(de)) return say('purposeHead')
  if (/^um .*(?:\bzu \S+n|\S+zu\S+n)$/.test(de)) return say('purpose')
  if (/^(?:und|aber|oder) /.test(de)) {
    const parts = clauseParts(text.replace(/^\S+\s+/, ''))
    if (!parts) return say('other')
    const verb = plain(parts.verb)
    if (!parts.rest && beVerb.test(verb) || /^(?:finde|findet|fand)$/.test(verb) && /^(?:es|das)$/.test(plain(parts.rest))) return say('linkBe')
    if (!parts.rest && modal.test(verb)) return say('linkModal')
    return say(parts.rest && !/^(?:gern|nicht|auch)$/.test(plain(parts.rest)) || complete.test(verb) ? 'linkClause' : 'linkVerb')
  }
  if (/^als$/.test(de)) return say(/^(?:than|as)$/.test(en) ? 'than' : 'other')
  if (/^bitte$/.test(de)) return say('please')
  if (/^das$/.test(de) && /^(?:that|this)$/.test(en)) return say('noun', { article: '', number: 's' })
  if (/^wie$/.test(de) && /^as$/.test(en)) return say('than')
  if (/^(?:jemand|jemanden|einen mann|eine frau), (?:der|die|der\/die|den)$/.test(de)) return say('someone')
  if (/^(?:jemand|jemanden), (?:der|die|der\/die) \S/.test(de)) return say('someoneWho')
  if (viewpoint.test(de)) return say('opener')
  if (/^(?:als ich|als wir|wenn) \S+ .*\S+$/.test(de) || /^wenn (?:ich|es|wir) \S+$/.test(de)) return say('opener', { comma: true, past: /^als/.test(de), later: /^wenn .*(?:ware|hatte|konnte|wurde)$/.test(de), present: /(?:regnet|schneit|ist|scheint|habe)$/.test(de) })
  if (/^mein geburtstag$/.test(de)) return say('birthday')
  if (/^(?:ist am|ist im)$/.test(de)) return say('dateBe')
  if (/^(?:januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember)$/.test(de)) return say('month')
  if (/^\S+(?:ten|sten)$/.test(de) && /^(?:\d+(?:st|nd|rd|th)|first|second|third|\S+th)$/.test(en)) return say('ordinal')
  if (closesWithSubordinator.test(de)) return say(/^ist, dass$|^ist dass$/.test(de) ? 'isThat' : 'that')
  if (/^(?:ein|der|die) (?:grosser |grosster |grosste )?(?:vorteil|nachteil)(?: von| des| der)?$/.test(de)) return say('aspect')
  if (/^(?:ist |)die idee,?$/.test(de)) return say('idea', { verbFirst: /^ist/.test(de) })
  if (/^was .*(?:ist|sind)$/.test(de)) return say('topicBe')
  if (/^mein(?:e)? .*(?:ware|wird sein)$/.test(de) && /ideal|traum|perfekt/.test(de)) return say('idealBe')
  if (/^es ist \S+,?$/.test(de) && /^it is (?:important|essential|necessary|good|possible|difficult|easy|better|forbidden|fun|healthy|crucial|vital|dangerous|wrong|worth)/.test(en) && /,$/.test(target.trim()) || /^(?:ich habe (?:vor|lust|die absicht)|ich hoffe|ich versuche|ich plane|ich habe keine lust|es macht spass,|ich finde es \S+,)$/.test(de + (/,$/.test(target.trim()) ? ',' : '')) || /^(?:ich habe (?:vor|lust)|ich hoffe|ich versuche|ich plane|ich habe keine lust),$/.test(de.replace(/,$/, '') + ',')) return say('zuVerb', clauseParts(text.replace(/,$/, '')))
  if (/^es gibt(?: \S*)?$|^gibt es(?: nicht)?$|^es gab$|^gab es$/.test(de) && !/ (?:ein|eine|einen|kein|keine|keinen) /.test(de + ' ')) return say('verb', { ...clauseParts(text), exists: true })
  if (degreeAlone.test(de)) return say('degree')
  const copula = /^(?:nicht )?(?:ist|sind|war|waren|ware)$/
  if (copula.test(de)) return say('be', { number: /^(?:sind|waren)$/.test(de) && !/would/.test(en) ? 'p' : 's' })
  if (/^(?:ich|er|sie|es|wir|man|das|er\/sie)$/.test(de)) return say('pronoun', { number: /^(?:they|we)/.test(en) ? 'p' : 's' })

  if (/^\S+en sie(?: |$)/.test(de) && /^(?:go|turn|take|cross|walk|carry|continue)\b/.test(en)) return de.includes(' sie ') ? say('other') : say('command')
  const parts = clauseParts(text)
  if (parts) {
    const verb = plain(parts.verb)
    const rest = plain(parts.rest)
    const soft = /^(?:|gern|gerne|sehr gern|nicht gern|nicht|nie|oft|auch|immer|lieber|am liebsten)$/.test(rest)
    if (modal.test(verb) && soft) return say('modal', parts)
    if (beVerb.test(verb) && soft) return say('subjectBe', parts)
    if (haveVerb.test(verb) && soft) return say('verb', { ...parts, have: true })
    if (soft && complete.test(verb) || timeStart.test(de) && false) return say('clause', parts)
    if (soft) return say('verb', { ...parts, food: /^(?:esse|isst|essen|ass)$/.test(verb) ? 'food' : /^(?:trinke|trinkt|trinken|trank)$/.test(verb) ? 'drink' : '' })
    if (/^(?:steh|wach|raum|mach|pass|fang|ruf|zieh|geb|hor|komm|seh|nehm)/.test(verb) && /(?:^| )(?:auf|an|aus|ein|mit|fern|teil)$/.test(rest)) return say('clause', parts)
    if (/^(?:finde|findet|finden|fand)$/.test(verb) && /^(?:das|es)$/.test(rest)) return say('subjectBe', parts)
    if (/(?:^| )(?:mit|in|auf|an|von|uber|als|nach|fur|bei|neben)$/.test(rest)) return say('prepVerb', { ...parts, withDative: /(?:mit|von|nach|bei)$/.test(rest), job: / als$|^als$/.test(' ' + rest), final: false })
    return say('clause', parts)
  }
  if (/^(?:mag|mogen|liebt|lieben|hasst|hassen|hat|haben|hatte|hatten|tragt|tragen)$/.test(de) && !/^(?:to|i)\b/.test(en)) return say('thirdVerb', { number: /en$/.test(de) ? 'p' : 's', past: /^hatte/.test(de) })
  const finalVerb = isLower(text.split(' ').at(-1)) && !smallWord.test(last)
  if (timeStart.test(de) && !/^(?:in the|at the|the) /.test(en) || timeStart.test(de) && !subjectGloss.test(en)) return say('opener', { past: /^(?:letzt|gestern|vorgestern|fruher|vor \S+ \S+)/.test(de) && !/^vor der/.test(de), present: /^(?:heutzutage|jetzt|normalerweise|meistens|jeden|jede|jedes)/.test(de), later: /^(?:morgen|nachst|in der zukunft|in \S+ jahren|spater)/.test(de) })
  if (/^(?:\S+ )?(?:heissen|heisst) \S/.test(de)) return say('predicate')
  const named = /^(mein|meine|der|die|das|unser|unsere|sein|seine|ihr|ihre) .+ (ist|sind|war|waren|heisst)$/.exec(de)
  if (named && finalVerb && (/liebling/.test(de) || /(?:is|are|was|were|called)$/.test(en))) return say('nounBe', { number: /^(?:sind|waren)$/.test(named[2]) ? 'p' : 's', favourite: /liebling/.test(de), parts: { subject: small(text.split(' ').slice(0, -1).join(' ')), verb: text.split(' ').at(-1), rest: '' } })
  // A clause that already ends with its verb belongs after dass, weil or jemand, der.
  if (finalVerb && de.includes(' ') && !(/en$/.test(last) && !subjectGloss.test(en) && !/^(?:the|my|people|some|many)\b/.test(en)) && (subjectGloss.test(en) || /^(?:the|my|people|there|too|some|many)\b.*\b(?:is|are|has|have|was|were|can)\b/.test(en) || bareVerbGloss.test(en) || /^(?:\p{L}+s|can) (?:me|to|with|my|at|a|the)\b/u.test(en)) && !preposition.test(de) && !determiner.test(de.replace(/^(?:die|das|der|viele|zu viel|zu viele) /, '')) && /(?:t|e|en|ann|ill|uss|ag|ist|sind|hat)$/.test(last)) {
    const first = plain(text.split(' ')[0])
    return isLower(text) && !smallWord.test(first) && !pronoun.test(first) ? say('predicate') : say('finalClause')
  }
  if (finalVerb && (bareVerbGloss.test(en) || /ing\b/.test(en) || /^(?:\p{L}+s)\b/u.test(en)) && !smallWord.test(plain(text.split(' ')[0])) && isLower(text) && /^(?:\S+t|\S+en|mag|kann|will)(?= |$)/.test(de) && !adjectiveGloss.test(en)) return say('predicate')
  if (/^(?:mag|liest|spielt|macht|trinkt|isst|mogen|spielen|lesen|machen|trinken|essen|hat|tragt|liebt|hasst|findet) \p{Lu}?\S/u.test(de) && (bareVerbGloss.test(en) || /ing\b/.test(en) || /^\p{L}+s\b/u.test(en))) return say('predicate')
  if (smallPreposition.test(de)) return say('preposition')
  if (/^(?:von|der|des) \S/.test(de) && /^of /.test(en) || /^von \S/.test(de)) return say('ofNoun')
  if ((/ zu \S+n$/.test(' ' + de) || separableZu.test(last)) && !determiner.test(de.replace(/^(?:die|das|den|einen|eine|ein|mein\S*) /, ''))) return say('zuInfinitive')
  if (participle.test(de) && !notParticiple.test(de) && !/^to /.test(en) && !determiner.test(de.replace(/ \S+$/, '') + ' ') && isLower(text.split(' ').at(-1)) && !adjectiveGloss.test(en)) return say('participle', { moves: motion.test(de) })
  if (occupations.test(en) && /^\p{Lu}/u.test(text)) return say('job')
  if (isLower(text) && !determiner.test(de) && !preposition.test(de + ' ') && (adjectiveGloss.test(en) || adjectiveList.test(de) || adjectiveEnding.test(en)) && !/^to /.test(en) && !/ /.test(de.replace(/^(?:sehr|zu|ziemlich|so|super|nicht) /, '').replace(/ (?:und|aber) \S+$/, ''))) {
    return say('adjective', { comparative: /er$/.test(de) && /(?:^more |er$|^less )/.test(en) })
  }
  // Infinitives finish with a small-letter verb; nouns made from verbs keep their capital letter.
  if (isLower(text.split(' ').at(-1)) && /(?:en|ern|eln|sein|tun)$/.test(last) && !smallWord.test(last) && !subjectGloss.test(en) && !(determiner.test(de) && !de.includes(' ')) && !adjectiveGloss.test(en)) return say('infinitive')
  if (preposition.test(de) && !/^zu viele? /.test(de)) return say('detail', { going: /^(?:nach|in die|ins|zum|zur|in den) /.test(de), withWhom: /^(?:mit|allein|zusammen|ohne)/.test(de) })
  if (functionWord.test(en)) return say('other')
  if (place.test(en) && !determiner.test(de)) return say('name')
  if (determiner.test(de)) {
    const article = plain(text.split(' ')[0])
    const number = pluralGloss.test(en) && !/^(?:einen|einem|einer|ein|eine|kein|das|dem)$/.test(article) || /^(?:viele|zwei|drei|vier|funf|sechs|einige)/.test(article) ? 'p' : 's'
    return say(personGloss.test(en) ? 'person' : 'noun', { article, number, body: bodyPart.test(en) })
  }
  if (jobGloss.test(en) && /^\p{Lu}\S+$/u.test(text) && !/^an? (?:lot|bit)/.test(en)) return say('job')
  if (/^\p{Lu}/u.test(text)) return say(target === entry.english ? 'name' : 'noun', { article: '', number: pluralGloss.test(en) ? 'p' : 's', body: bodyPart.test(en) })
  if (/ (?:\p{Lu}\S+)$/u.test(text) && isLower(text)) return say('noun', { article: '', number: pluralGloss.test(en) ? 'p' : 's', described: true })
  return say('other')
}
const separableZu = /^(?:fern|an|auf|aus|ein|mit|vor|zuruck|weg|ab|teil|statt|kennen|herunter|runter|hoch)zu\S+n$/
// A gap in the middle, as in "weil es ... ist", means the words after it close the clause.
const gap = /^(.*?\S)\s*(?:\.{2,}|…|_{2,}|\[\s*\])\s*(\p{L}[^.…_]*)$/u

export function germanStructureRows(source) {
  const low = (entry, extra) => ({ ...entry, ...extra, card: { ...entry.card, ...extra?.card } })
  const base = source.map((entry, id) => {
    const split = gap.exec(entry.target.trim())
    const target = split ? split[1] : tidy(entry.target).replace(/\s*(?:\.{2,}|…)$/, '')
    const de = plain(target).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
    const item = { id, target, english: entry.english, de, en: entry.en.replace(/\s*\.{2,}\s*/g, ' ').trim() }
    return { ...item, ...kindOfGerman({ ...item, target: split ? target : entry.target.replace(/\s*(?:\.{2,}|…)$/, '') }), ...(split ? { tail: tidy(split[2]) } : {}) }
  })
  // "benutzen = use" is an infinitive after a modal verb, but the main verb after "meine Freunde".
  const wantsInfinitive = base.some(entry => ['modal', 'zuVerb', 'purposeHead', 'verbGap', 'linkModal'].includes(entry.kind) || entry.tail)
  const entries = base.map(entry => {
    if (!entry.tail && /^\S+en$/.test(entry.de) && !/^to /.test(entry.en)) {
      if (wantsInfinitive && entry.kind === 'predicate') return { ...entry, kind: 'infinitive' }
      if (!wantsInfinitive && ['infinitive', 'predicate'].includes(entry.kind) && !complete.test(entry.de) && !/ing$/.test(entry.en)) return { ...entry, kind: 'thirdVerb', number: 'p' }
    }
    if (!entry.tail) return entry
    const tail = plain(entry.tail)
    if (/^(?:weil|da|obwohl) /.test(entry.de)) return { ...entry, kind: 'causeGap' }
    if (/^(?:mir|dir|ihm|ihr) tu(?:t|n)$/.test(entry.de)) return { ...entry, kind: 'pain', number: /tun$/.test(entry.de) ? 'p' : 's' }
    if (beVerb.test(tail) && /^(?:mein|meine|der|die|das|er|sie|ich) ?/.test(entry.de)) return { ...entry, kind: 'finalSubject', number: tail === 'sind' ? 'p' : 's' }
    if (/^(?:werden|arbeiten)$/.test(tail)) return { ...entry, kind: 'jobGap', ...clauseParts(entry.target) }
    if (entry.kind === 'modal' || entry.kind === 'verb') return { ...entry, kind: 'verbGap', ...clauseParts(entry.target) }
    return { ...entry, kind: 'other' }
  })
  const closing = (entry, tail) => cell('tail', [{ ...entry, verb: undefined, target: tail, card: { englishOmit: true } }])
  const of = (...kinds) => entries.filter(entry => kinds.includes(entry.kind))
  const openerList = of('opener')
  const adjectives = of('adjective')
  const nouns = of('noun', 'person')
  const names = of('name')
  const jobs = of('job')
  const infinitives = of('infinitive')
  const details = of('detail')
  const clauses = of('clause')
  const degrees = of('degree')
  const thats = of('that')
  const link = of('link').find(entry => entry.de !== 'aber')
  const causes = of('cause', 'mainCause', 'causeGap', 'causeBe', 'causeSubject', 'causeWhole', 'linkBe', 'linkVerb', 'linkModal', 'purposeHead').sort((a, b) => a.id - b.id)
  const primary = list => {
    const early = causes.length ? list.filter(entry => entry.id < causes[0].id) : list
    return early.length ? early : list
  }
  const arrange = (list, how) => list.map(entry => {
    if (!entry.verb || !order[how]) return entry
    const target = order[how](entry)
    // Keep the teacher's own capital letter when the order has not changed.
    return { ...entry, target: target.toLowerCase() === entry.target.toLowerCase() ? entry.target : target }
  })
  const lowerStart = entry => ({ ...entry, card: { ...entry.card, lowercaseWhenJoined: smallStart(entry) } })
  const comma = entry => ({ ...entry, card: { ...entry.card, commaBeforeTarget: true } })

  const pastVerb = entry => /^(?:war|waren|hatte|hatten|ging|gingen|konnte|konnten|musste|mussten|wollte|wollten|durfte|spielte|machte|gab|fuhr|ass|trank|fand|wohnte|besuchte|sah|las|kaufte|arbeitete|flog|blieb|trug|horte)$/.test(plain(entry.verb ?? ''))
  const tenseOf = entry => {
    const verb = plain(entry.verb ?? '')
    if (entry.english && /\bwould\b|\bcould\b/.test(entry.en) && !/able/.test(entry.en) || /^(?:wurde|wurden|ware|mochte|mochten)$/.test(verb) && !/wurde/.test(verb)) return 'conditional'
    if (/^(?:wurde|wurden)$/.test(verb)) return 'conditional'
    if (pastVerb(entry) || (haveVerb.test(verb) || beVerb.test(verb)) && participle.test(plain(entry.rest ?? '')) && !notParticiple.test(plain(entry.rest ?? '')) || /\b(?:had|was|were|went)\b/.test(entry.en)) return 'past'
    if (/^(?:werde|wird|werden|wirst)$/.test(verb)) return 'future'
    return 'present'
  }
  const timed = opener => opener.past ? ['past'] : opener.later ? (opener.comma ? ['conditional'] : ['future', 'conditional', 'modal']) : opener.present ? ['present', 'future', 'modal'] : null

  function openings(used, { tense, fixed }) {
    const free = without(openerList, used).filter(entry => !tense || !timed(entry) || timed(entry).includes(tense))
    const list = []
    if (fixed !== 'inverted') list.push([])
    if (fixed !== 'normal') {
      const goals = without(of('purpose'), used).filter(entry => entry.id < Math.min(...used))
      if (free.length) list.push([cell('time', free.map(entry => entry.comma ? { ...entry, card: { commaAfterTarget: true } } : entry))])
      if (goals.length) list.push([cell('purpose', goals.map(entry => ({ ...entry, card: { commaAfterTarget: true } })))])
      const where = details.filter(entry => entry.id < Math.min(...used) && !entry.withWhom && !entry.going)
      if (where.length) list.push([cell('time', without(where, used))])
    }
    return list.filter(parts => parts.every(part => part.entries.length))
  }

  // Main clauses keep their order after denn and und; after weil the verb goes to the end.
  function endings(used, { detail = true } = {}) {
    const free = list => without(list, used)
    const list = [[]]
    const some = (...parts) => { if (parts.every(part => part.entries.length)) list.push(parts) }
    const reasonsFrom = marker => free([...clauses, ...of('finalClause')]).filter(entry => entry.id > marker.id)
    for (const head of of('mainCause')) {
      some(cell('reason', [comma(head)]), cell('reasonPart', arrange(reasonsFrom(head).filter(entry => entry.verb), 'normal')))
    }
    const heads = of('cause')
    if (heads.length) {
      const known = reasonsFrom(heads[0])
      some(cell('reason', heads.map(comma)), cell('reasonPart', arrange(known, 'final')))
      const bes = free(of('subjectBe')).filter(entry => entry.id > heads[0].id)
      for (const be of bes) some(cell('reason', heads.map(comma)), cell('reason', [{ ...be, target: be.subject }]), cell('reasonPart', later(free(adjectives), be)), closing(be, be.verb))
    }
    for (const head of of('causeGap')) {
      const tail = plain(head.tail)
      const words = beVerb.test(tail) ? [...adjectives, ...(/ es$/.test(head.de) ? [] : jobs)] : modal.test(tail) ? infinitives : [...nouns, ...infinitives]
      const fitting = later(free(words), head)
      some(cell('reason', [comma(head)]), cell('reasonPart', fitting), closing(head, head.tail))
      if (degrees.length && beVerb.test(tail)) some(cell('reason', [comma(head)]), cell('degree', free(degrees)), cell('reasonPart', fitting), closing(head, head.tail))
    }
    for (const head of of('causeBe')) some(cell('reason', [comma(head)]), cell('reasonPart', later(free(adjectives), head)))
    for (const head of of('causeSubject')) {
      const closings = entries.filter(entry => entry.id > head.id && !used.includes(entry.id) && (entry.kind === 'finalClause' || entry.kind === 'infinitive' || entry.kind === 'predicate' || ['other', 'noun'].includes(entry.kind) && / \p{Ll}+e$/u.test(entry.target)))
      some(cell('reason', [comma(head)]), cell('reasonPart', closings))
    }
    some(cell('reason', of('causeWhole').map(comma)))
    some(cell('link', of('linkBe')), cell('extra', later(free(adjectives), of('linkBe')[0])))
    for (const head of of('linkVerb')) some(cell('link', [head]), cell('extra', later(free(nouns), head)))
    some(cell('link', of('linkModal')), cell('extra', later(free(infinitives), of('linkModal')[0])))
    some(cell('link', of('linkClause')))
    some(cell('extra', of('please')))
    some(cell('link', free(openerList).filter(entry => /^wenn/.test(entry.de) && entry.id > Math.max(...used)).map(comma)))
    if (of('purposeHead').length) {
      const goals = free([...infinitives, ...of('zuInfinitive')]).filter(entry => entry.id > of('purposeHead')[0].id)
      some(cell('purpose', of('purposeHead').map(comma)), cell('extra', goals.map(entry => entry.kind === 'infinitive' ? { ...entry, target: withZu(entry.target) } : entry)))
    }
    some(cell('purpose', free(of('purpose')).filter(entry => entry.id > Math.min(...used))))
    const where = free(details).filter(entry => detail === 'any' || !entry.going)
    if (detail && where.length === details.length && where.length) {
      for (const tail of [...list]) if (tail.length < 4) list.push([cell('detail', where), ...tail])
    }
    return list
  }
  const dated = openerList.some(timed)
  const builder = rowBuilder(openings, endings, { maximum: 6, tenseOf: dated ? entry => tenseOf(entry) === 'present' && ['modal', 'zuVerb'].includes(entry.kind) ? 'modal' : tenseOf(entry) : undefined })
  const { rows, add } = builder
  // Each statement is offered twice: subject first on its own, verb first after an opening phrase.
  const sentences = (label, core, options = {}) => {
    for (const fixed of options.only ? [options.only] : ['normal', 'inverted']) builder.sentences(label, core(fixed).map(part => part && { ...part, entries: arrange(part.entries, fixed) }), { ...options, fixed })
  }

  // 1. Modal, future or würde + infinitive at the end
  const modals = primary(of('modal'))
  const objects = primary(nouns)
  if (modals.length) {
    const actions = primary(infinitives)
    // "Man darf nicht" and "keine Handys benutzen" would be a double negative, so they go on separate rows.
    const negative = entry => /(?:^| )(?:nicht|nie)$/.test(plain(entry.rest ?? ''))
    for (const same of Map.groupBy(modals, negative).values()) {
      sentences('Verb + infinitive', () => [cell('verb', same), cell('final', actions.filter(entry => !negative(same[0]) || !/^(?:k?eine?n?) /.test(entry.de)))], { detail: false })
    }
    const where = details.filter(entry => entry.withWhom || !entry.going)
    if (where.length) sentences('Verb + infinitive', () => [cell('verb', modals), cell('detail', where), cell('final', actions)], { detail: false })
    if (link) sentences('Verb + two activities', () => [cell('verb', modals), cell('final', infinitives.filter(entry => entry.id < link.id)), cell('link', [link]), cell('extra', infinitives.filter(entry => entry.id > link.id))], { closed: true })
    const single = infinitives.filter(entry => !/ /.test(entry.de))
    if (objects.length && single.length) sentences('Verb + noun + infinitive', () => [cell('verb', modals), cell('object', objects), cell('final', single)], { detail: false })
    if (jobs.length) sentences('Wanting to be', () => [cell('verb', modals), cell('object', jobs), cell('final', infinitives.filter(entry => /^werden$/.test(entry.de)))], { detail: false })
  }
  if (!infinitives.length) sentences('Wanting a thing', () => [cell('verb', modals.filter(entry => /^(?:mochte|mochten|will|wollen)$/.test(plain(entry.verb)))), cell('object', objects)])
  sentences('Verb + zu + infinitive', () => [cell('verb', of('zuVerb').map(entry => ({ ...entry, target: entry.target.replace(/,$/, ''), card: { commaAfterTarget: true } }))),
    cell('final', [...of('zuInfinitive'), ...infinitives.map(entry => ({ ...entry, target: withZu(entry.target) }))])], { detail: false })
  for (const verb of of('jobGap')) sentences('Dream job', () => [cell('verb', [verb]), cell('object', jobs), closing(verb, verb.tail)], { detail: false })
  for (const verb of of('verbGap')) {
    const mayEnd = modal.test(plain(verb.verb ?? '')) || /(?:en|n|t)$/.test(plain(verb.tail))
    const things = [...objects, ...(objects.length && !/^(?:gegangen|gefahren|gewesen|gewohnt|geholfen|essen|gegessen)$/.test(plain(verb.tail)) ? [] : details)]
    if (mayEnd && things.length > 0 && details.length) sentences('Verb with a closing word', () => [cell('verb', [verb]), cell('object', objects), cell('detail', details), closing(verb, verb.tail)], { detail: false })
    if (mayEnd) sentences('Verb with a closing word', () => [cell('verb', [verb]), cell('object', things.filter(entry => /^(?:gegessen|essen)$/.test(plain(verb.tail)) ? !drink.test(entry.en) : /^(?:getrunken|trinken)$/.test(plain(verb.tail)) ? drink.test(entry.en) : true)), closing(verb, verb.tail)], { detail: false })
  }

  // 2. Perfect tense: haben or sein + participle
  const participles = of('participle')
  for (const moves of [true, false]) {
    const helpers = entries.filter(entry => entry.verb && !entry.rest && (moves ? entry.kind === 'subjectBe' && /^(?:bin|ist|sind|bist)$/.test(plain(entry.verb)) : entry.have))
    const done = participles.filter(entry => entry.moves === moves)
    sentences('Perfect tense', () => [cell('verb', helpers), cell('final', done)], { detail: false, tense: 'past' })
    if (details.length) sentences('Perfect tense', () => [cell('verb', helpers), cell('detail', details), cell('final', done)], { detail: false, tense: 'past' })
  }

  // 3. Verb + noun, with adjective endings
  const verbs = primary(of('verb'))
  for (const same of Map.groupBy(verbs, entry => [entry.food, entry.exists].join()).values()) {
    const [verb] = same
    const pool = objects.filter(entry => verb.food === 'drink' ? drink.test(entry.en) : verb.food === 'food' ? !drink.test(entry.en) && entry.kind !== 'person' : !/^(?:der|dem)$/.test(entry.article) || !entry.article)
    const nots = same.filter(entry => /nicht$/.test(plain(entry.rest ?? '')))
    const yes = same.filter(entry => !nots.includes(entry))
    sentences('Verb + noun', () => [cell('verb', yes), cell('object', pool)])
    // Es gibt keine Bibliothek, never "es gibt nicht eine Bibliothek".
    const denied = pool.filter(entry => /^(?:ein|eine|einen)$/.test(entry.article)).map(entry => ({ ...entry, target: 'k' + small(entry.target) }))
    // Ich mag Actionfilme nicht: nicht follows the noun.
    for (const head of nots.filter(entry => !entry.exists)) {
      const known = pool.filter(entry => !/^(?:ein|eine|einen|kein|keine|keinen)$/.test(entry.article))
      sentences('Not liking something', () => [cell('verb', [{ ...head, rest: '' }]), cell('object', known), closing(head, 'nicht')], { detail: false })
    }
    if (nots.length) sentences('What there is not', () => [cell('verb', nots.map(entry => ({ ...entry, rest: '' }))), cell('object', denied)])
    for (const [article, group] of Map.groupBy(pool.filter(entry => /^(?:einen|eine|ein|keinen|keine|kein)$/.test(entry.article)), entry => entry.article)) {
      const near = later(adjectives, group[0]).filter(entry => !/ /.test(entry.de) && !entry.comparative)
      const [first] = group
      const english = /^(an?|no|not an?)\s+/i
      const split = group.filter(entry => english.test(entry.english) || /^kein/.test(article))
      if (near.length && split.length) sentences('Verb + article + description + noun', () => [cell('verb', yes),
        cell('article', [{ ...first, ids: split.map(entry => entry.id), target: article === 'einen' || article === 'eine' || article === 'ein' ? article : first.target.split(' ')[0].toLowerCase(), english: /^kein/.test(article) ? 'no' : 'a' }]),
        cell('quality', near.map(entry => ({ ...entry, target: inflect(entry.target, article) }))),
        cell('object', split.map(entry => ({ ...entry, target: entry.target.split(' ').slice(1).join(' '), english: entry.english.replace(english, '') })))], { detail: false, family: 'description', variant: article })
    }
    const features = pool.filter(entry => !entry.article && !entry.described && /^(?:haare|augen)$/.test(entry.de))
    if (features.length) sentences('Hair and eyes', () => [cell('verb', yes), cell('quality', adjectives.map(entry => ({ ...entry, target: inflect(entry.target, 'plural') }))), cell('object', features)])
    const beside = of('preposition').filter(entry => entry.id > verb.id)
    if (beside.length) sentences('Where something is', () => [cell('verb', yes), cell('object', pool.filter(entry => entry.id < beside[0].id)), cell('detail', beside), cell('extra', nouns.filter(entry => entry.id > beside[0].id).map(entry => entry.number === 'p' ? entry : { ...entry, target: dative(entry.target) }))], { closed: true })
    if (link) sentences('Verb + two nouns', () => [cell('verb', yes), cell('object', pool.filter(entry => entry.id < link.id)), cell('link', [link]), cell('extra', pool.filter(entry => entry.id > link.id))], { closed: true })
  }
  for (const ending of endings(of('command').map(entry => entry.id), { detail: 'any' })) add('Instructions', [cell('verb', of('command')), cell('object', nouns), ...ending])

  // 4. Verb + preposition + noun or person
  for (const same of Map.groupBy(primary(of('prepVerb')), entry => [entry.job, entry.withDative].join()).values()) {
    const [verb] = same
    const things = verb.job ? jobs : primary(nouns)
    sentences(verb.job ? 'Working as' : verb.withDative ? 'Verb + person' : 'Living or going somewhere', () => [cell('verb', same), cell('object', things.map(entry => verb.withDative && entry.number !== 'p' ? { ...entry, target: dative(entry.target) } : entry))], { detail: 'any' })
  }

  // 5. Descriptions
  const describing = primary([...of('subjectBe'), ...of('nounBe').filter(entry => !/heisst$/.test(entry.de)).map(entry => ({ ...entry, ...entry.parts }))])
  if (describing.length) {
    const words = [...primary(adjectives), ...jobs]
    sentences('Describing', () => [cell('verb', describing), cell('quality', words)])
    if (degrees.length) sentences('Describing with a degree word', () => [cell('verb', describing), cell('degree', degrees), cell('quality', words)])
    if (link) sentences('Two descriptions', () => [cell('verb', describing), cell('quality', adjectives.filter(entry => entry.id < link.id)), cell('link', [link]), cell('extra', adjectives.filter(entry => entry.id > link.id))], { closed: true })
    sentences('Naming a favourite', () => [cell('verb', describing.filter(entry => entry.favourite)), cell('object', [...nouns, ...names])])
    sentences('Where someone is', () => [cell('verb', describing), cell('detail', details)], { detail: false })
  }
  for (const [number, copulas] of Map.groupBy(of('be'), entry => entry.number)) {
    const topics = [...nouns, ...names].filter(entry => (entry.number ?? 's') === number && entry.id < copulas[0].id)
    if (!topics.length) continue
    const fitting = later(adjectives, copulas[0])
    const lower = topics.map(lowerStart)
    const lead = without(openerList, []).filter(entry => !timed(entry))
    add('Subject + is + description', [cell('subject', topics), cell('verb', copulas), cell('quality', fitting)])
    if (degrees.length) add('Subject + is + description', [cell('subject', topics), cell('verb', copulas), cell('degree', degrees), cell('quality', fitting)])
    for (const ending of endings([...topics, ...copulas, ...fitting].flatMap(entryIds), { detail: false })) if (ending.length) add('Subject + is + description', [cell('subject', topics), cell('verb', copulas), cell('quality', fitting), ...ending])
    if (lead.length) add('Subject + is + description', [cell('time', lead), cell('verb', copulas.map(entry => ({ ...entry, card: { englishAfterObject: true } }))), cell('subject', lower), cell('quality', fitting)].filter(() => false))
    add('Comparing two things', [cell('subject', topics), cell('verb', copulas), cell('quality', fitting.filter(entry => entry.comparative)), cell('link', of('than')), cell('extra', lower)])
    const small = of('preposition').filter(entry => entry.id > copulas[0].id)
    if (small.length) add('Where something is', [cell('subject', topics), cell('verb', copulas), cell('detail', small), cell('object', nouns.filter(entry => entry.id > small[0].id).map(entry => entry.number === 'p' ? entry : { ...entry, target: dative(entry.target) }))], { priority: 5 })
    add('Where something is', [cell('subject', topics), cell('verb', copulas), cell('detail', details)])
  }

  // 6. Whole clauses, moved into place
  const main = primary(clauses)
  const ends = entry => /(?:\S+en|t)$/.test(plain(entry.rest).split(' ').at(-1)) && isLower(entry.rest.split(' ').at(-1)) || /(?:^| )(?:ein|aus|an|auf|fern|ab|mit|vor)$/.test(entry.rest)
  sentences('Complete action', () => [cell('verb', main)], { detail: false })
  if (details.length) {
    sentences('Complete action', () => [cell('verb', main.filter(entry => !ends(entry)))], { detail: 'any' })
    // Ich bin mit meiner Familie nach Spanien gefahren: details go before the closing verb.
    for (const same of Map.groupBy(main.filter(ends), entry => entry.verb + entry.subject).values()) {
      const helper = { ...same[0], ids: same.map(entry => entry.id), rest: '', card: { englishOmit: true } }
      sentences('Complete action', () => [cell('verb', [helper]), cell('detail', details.map(entry => ({ ...entry, card: { englishAfterVerb: true } }))), cell('final', same.map(entry => ({ ...entry, verb: undefined, target: entry.rest, card: { englishVerbFirst: true } })))], { detail: false, tense: tenseOf(same[0]) })
    }
  }
  if (link) {
    const [before, after] = [clauses.filter(entry => entry.id < link.id), clauses.filter(entry => entry.id > link.id)]
    sentences('Two actions', () => [cell('verb', before), cell('link', [link]), cell('extra', after.map(entry => ({ ...entry, target: order.normal(entry), verb: undefined })))], { closed: true })
  }
  for (const joiner of of('linkOpener')) {
    const now = entries.filter(entry => entry.id > joiner.id && entry.verb)
    sentences('Then and now', () => [cell('verb', clauses.filter(entry => entry.id < joiner.id)), cell('link', [comma(joiner)]), cell('extra', now.filter(entry => entry.kind === 'clause').map(entry => ({ ...entry, target: order.inverted(entry), verb: undefined })))], { closed: true })
  }
  // Someone + what they are doing: Er liest ein Buch / Auf dem Foto liest er ein Buch
  const predicates = of('predicate')
  const who = [...of('pronoun'), ...nouns.filter(entry => entry.id < (predicates[0]?.id ?? 0))]
  if (!of('someone').length && predicates.length && who.length) {
    for (const number of ['s', 'p']) {
      const people = who.filter(entry => entry.number === number)
      const fitting = predicates.filter(entry => (/^(?:\S+en|sind)(?: |$)/.test(entry.de) ? 'p' : 's') === number)
      add('Someone + action', [cell('subject', people), cell('verb', fitting)])
      const swapped = people.flatMap(person => fitting.map(entry => {
        const [verb, ...rest] = entry.target.split(' ')
        return { ids: [person.id, entry.id], target: [verb, person.kind === 'pronoun' ? small(person.target) : lowerStart(person).card.lowercaseWhenJoined ? small(person.target) : person.target, ...rest].join(' '), english: person.english + ' ' + entry.english }
      }))
      add('Action in progress', [cell('time', openerList.filter(entry => !timed(entry))), cell('verb', swapped)])
    }
  }
  for (const [number, thirds] of Map.groupBy(of('thirdVerb'), entry => entry.number)) {
    const whose = nouns.filter(entry => entry.number === number && entry.id > thirds[0].id)[0]
    if (whose) sentences('Verb + person + noun', () => [cell('verb', thirds), cell('subject', [whose]), cell('object', nouns.filter(entry => entry.id > whose.id))], { tense: thirds[0].past ? 'past' : 'present', only: 'inverted' })
    const core = [cell('subject', nouns.filter(entry => entry.number === number && entry.id < thirds[0].id)), cell('verb', thirds), cell('object', nouns.filter(entry => entry.id > thirds[0].id))]
    for (const ending of endings(core.flatMap(part => part.entries).flatMap(entryIds))) add('Person + verb + noun', [...core, ...ending])
  }

  // 7. dass-clauses, ideals and arguments
  if (thats.length) {
    const claims = [...of('finalClause'), ...clauses]
    const lead = thats.map(entry => ({ ...entry, target: /, ?dass$/i.test(entry.target) ? entry.target : entry.target.replace(/ dass$/i, ', dass') }))
    add('Opinion and statement', [cell('opinion', lead), cell('extra', arrange(claims, 'final'))])
    for (const subject of of('finalSubject')) {
      add('Opinion and description', [cell('opinion', lead), cell('subject', [subject]), cell('quality', adjectives), closing(subject, subject.tail)])
      if (degrees.length) add('Opinion and description', [cell('opinion', lead), cell('subject', [subject]), cell('degree', degrees), cell('quality', adjectives), closing(subject, subject.tail)])
    }
    for (const be of describing) {
      add('Opinion and description', [cell('opinion', lead), cell('subject', [{ ...be, target: be.subject }]), ...(degrees.length ? [cell('degree', degrees)] : []), cell('quality', adjectives), closing(be, be.verb)])
    }
  }
  for (const subject of of('finalSubject')) {
    if (thats.length) continue
    const parts = [cell('subject', [{ ...subject, target: subject.target + ' ' + subject.tail }])]
    add('Describing', [...parts, ...(degrees.length ? [cell('degree', degrees)] : []), cell('quality', adjectives)])
  }
  sentences('Ideal person', () => [cell('subject', of('idealBe')), cell('link', of('someone').map(comma)), cell('extra', arrange([...of('finalClause'), ...predicates, ...clauses], 'final'))], { closed: true })
  add('Ideal person', [cell('subject', of('idealBe')), cell('link', of('someone')), cell('extra', [...of('finalClause'), ...predicates])])
  add('Ideal person', [cell('subject', of('idealBe')), cell('link', of('someoneWho'))])
  add('Describing an ideal', [cell('subject', of('idealBe')), cell('quality', adjectives)])
  for (const aspect of [of('aspect')]) {
    const about = [...of('ofNoun'), ...(aspect.some(entry => / von$/.test(entry.de)) ? nouns.map(entry => entry.number === 'p' ? entry : { ...entry, target: dative(entry.target) }) : [])]
    add('Advantages and disadvantages', [cell('subject', aspect), ...(about.length ? [cell('object', about)] : []), cell('link', of('isThat')), cell('extra', arrange([...of('finalClause'), ...clauses], 'final'))], { priority: 5 })
  }
  for (const topic of [of('topicBe')]) if (topic.length) {
    add('What matters most', [cell('subject', topic), cell('object', primary(nouns))])
    for (const ending of endings([...topic, ...primary(nouns)].flatMap(entryIds), { detail: false })) add('What matters most', [cell('subject', topic), cell('object', primary(nouns)), ...ending])
  }
  for (const idea of of('idea')) {
    const actions = [...of('zuInfinitive'), ...infinitives.map(entry => ({ ...entry, target: withZu(entry.target) }))].map(entry => ({ ...entry, card: { commaBeforeTarget: true, commaAfterTarget: true } }))
    const lead = openerList.filter(entry => !timed(entry))
    // German puts "ist" before the idea; English says it after the activity.
    const moved = / is$/i.test(idea.english)
    if (idea.verbFirst) add('Giving a view of an idea', [cell('time', lead), cell('subject', [{ ...idea, target: idea.target.replace(/,$/, ''), english: idea.english.replace(/ is$/i, '') }]), cell('final', actions), cell('quality', adjectives.map(entry => moved ? { ...entry, english: 'is ' + entry.english } : entry))])
    else add('Giving a view of an idea', [cell('subject', [{ ...idea, target: idea.target.replace(/,$/, '') }]), cell('final', actions), cell('verb', of('be')), cell('quality', adjectives)])
  }

  // 8. Pain: Mir tut der Kopf weh. Dates: Mein Geburtstag ist am dritten Mai.
  for (const pain of of('pain')) {
    const parts = nouns.filter(entry => entry.body && entry.number === pain.number)
    const core = [cell('verb', [pain]), cell('object', parts), closing(pain, pain.tail)]
    add('Pain', core)
    for (const ending of endings([pain, ...parts].flatMap(entryIds), { detail: false })) add('Pain and what to do', [...core, ...ending])
  }
  add('Date', [cell('subject', of('birthday')), cell('verb', of('dateBe')), cell('degree', of('ordinal')), cell('object', of('month'))], { priority: 5 })
  return rows.filter(row => !unfinished.has(row.cells.at(-1).entries[0].kind) || row.cells.at(-1).slot === 'tail')
    .map(row => ({ ...row, cells: row.cells.map(part => ({ ...part, entries: part.entries.map(lowerStart) })) }))
}
const unfinished = new Set(['modal', 'verb', 'prepVerb', 'subjectBe', 'nounBe', 'that', 'cause', 'mainCause', 'preposition', 'purposeHead', 'opener'])

// German nouns keep their capital letter; only small words and verbs are lowered inside a sentence.
const lowerWords = /^(?:er\/sie|sie\/er|ich|du|er|es|man|wir|ihr|der|die|das|den|dem|ein|eine|einen|einem|einer|mein|meine|meinen|meinem|meiner|kein|keine|keinen|sein|seine|unser|unsere|viele|viel|zwei|drei|vier|und|aber|denn|weil|da|obwohl|dass|wenn|als|um|mit|ohne|in|im|ins|auf|an|am|bei|nach|zu|zum|zur|neben|gegenuber|aus|von|vor|fur|seit|jemand|jemanden|was|heute|morgen|gestern|manchmal|oft|nie|immer|jeden|jede|letzte|letztes|letzten|nachste|nachstes|nachsten)$/
function smallStart(entry) {
  const first = entry.target.trim().split(/\s+/)[0]
  if (first === 'Sie' && /^you\b/i.test(entry.english)) return false
  const word = plain(first).replace(/,$/, '')
  if (lowerWords.test(word) || word === 'sie') return true
  if (entry.kind === 'clause' && !entry.verb) return false
  return ['modal', 'verb', 'clause', 'prepVerb', 'subjectBe', 'jobGap', 'verbGap', 'thirdVerb', 'predicate', 'be', 'pain', 'degree', 'adjective'].includes(entry.kind)
}
