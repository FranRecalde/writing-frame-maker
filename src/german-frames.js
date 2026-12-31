import { withFullFrame } from './full-frame.js'
import { germanFullSlots, germanStructureRows } from './german-structures.js'
import { makeCard, slug } from './model.js'
import { addGermanExtendedTracks } from './german-extended-tracks.js'

const key = value => slug(value).replaceAll('ß', 'ss').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
const slots = {
  time: ['Time or place opener', 'time-phrase'],
  timeDetail: ['Lesson period', 'time-phrase'],
  subject: ['Person or subject', 'noun-phrase'],
  verb: ['Verb or action', 'subject-verb'],
  detail: ['Time or preference', 'time-phrase'],
  context: ['Who with, how or where', 'prep-phrase'],
  destination: ['Place or destination', 'prep-phrase'],
  quantity: ['Quantity or article', 'intensifier'],
  object: ['Person, place or thing', 'noun-phrase'],
  action: ['Activity or final verb', 'infinitive'],
  attitude: ['Strength of opinion', 'intensifier'],
  reason: ['Reason', 'reason-clause'],
  followupReason: ['Supporting reason', 'reason-clause'],
  link: ['Reason or link', 'connective'],
  conjunction: ['Conjunction', 'connective'],
  reasonDetail: ['Reason detail', 'reason-clause'],
  quality: ['Description', 'adjective'],
  ending: ['Final verb or phrase', 'custom'],
}
const as = (slot, entries) => ({ slot, entries })
const schoolSubject = /^(?:deutsch|englisch|mathe(?:matik)?|kunst|naturwissenschaften|informatik|erdkunde|geografie|geographie|geschichte|sport|musik|religion|franzosisch|spanisch|biologie|chemie|physik|technik)$/
const frequency = /^(?:gern|sehr gern|nicht gern|uberhaupt nicht gern|lieber|am liebsten|oft|manchmal|immer|nie|jeden tag|(?:ein|zwei|drei)mal pro woche|am wochenende)$/
const time = /^(?:heute|morgen|gestern|nachmittags|nach der schule|in den (?:sommer|schul)ferien|am (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende)|im (?:sommer|winter)|in der (?:ersten|zweiten|dritten|vierten|funften|sechsten) stunde)$/
const play = /^(?:badminton|federball|basketball|fussball|wasserball|eishockey|handball|tischtennis|tennis|volleyball|gitarre|klavier|flote|am computer|x[- ]?box(?: oder wii)?|wii|videospiele|karten)(?:[ /-].*)?$/
const pet = /\b(?:hund|hunde|goldfisch|goldfische|hamster|katze|katzen|maus|mause|schlange|schlangen|kaninchen|pferd|pferde|meerschweinchen)\b/
const relative = /\b(?:vater|mutter|opa|oma|onkel|tante|eltern|grosseltern|cousin[esn]*|cousine[n]?|nichte[n]?|neffe[n]?|(?:stief|halb|zwillings)?(?:bruder|schwester[n]?|geschwister))\b/
const familySubject = /^(?:mein|meine|dein|deine|sein|seine|ihr|ihre|unser|unsere) /
const have = /^(?:ich habe|du hast|(?:er|sie|es|man) hat|wir haben|ihr habt|sie haben)$/
const be = /^(?:ich bin|du bist|(?:er|sie|es|man) ist|wir sind|ihr seid|sie sind)$/
const description = /^(?:cool|gemein|kraftig|schlau|schnell|superintelligent|superlustig|suss|gross|klein|mittelgross|sportlich|unsportlich|streng|fair|nett|modern|alt|gut|schlecht|lustig|interessant|nutzlich|faszinierend|einfach|schwierig|toll|irre|wichtig|doof|nutzlos|langweilig|anstrengend|praktisch|supercool|nervig|fantastisch)$/
const closeVerb = /(?:^| )(?:ist|sind|war|waren|finde|findet|finden|macht|hat|habe|kann|konnen|geht|gehe|spielt|spiele|sehe|sieht|trage|tragt|mag|mogen|liebe|liebt|lerne|lernt|arbeite|arbeitet|wohne|wohnt|fahre|fahrt|esse|isst|trinke|trinkt|besuche|besucht|muss|darf|will|soll|wird|werden|gibt|brauche|braucht|tue|tut)$/
const infinitive = /(?:^| )(?:spielen|trinken|essen|sein|fahren|machen|gehen|laufen|lesen|benutzen|kauen|mobben|rauchen|springen|fliegen|singen|sprechen|schwimmen|reiten|tanzen|shoppen|einkaufen|schlafen|segeln|klettern|wandern|baden|tauchen|windsurfen|rodeln|kaufen|bleiben|besuchen|tragen|horen|sehen|lernen|helfen|arbeiten|schreiben|fernsehen|fruhstucken|reisen|aufraumen|aufstehen|mitbringen|spazieren)(?: gehen)?$/
const affirmativeObject = /^(?:einen|eine|ein|zwei|drei|vier|viele) /
const negatedObject = /^(?:keinen|keine|kein) /
const shopItem = /\b(?:kuli|schlusselanhanger|aufkleber|tasse|postkarte|kappe|souvenir|freundschaftsband|(?:fussball)?trikot|geschenk|andenken)\b/
const townItem = /\b(?:bahnhof|marktplatz|park|wasserpark|radweg|kirche|imbissstube|kegelbahn|eisbahn|kunstgalerie|kino|schwimmbad|schloss|stadtzentrum|theater|museum|supermarkt|schule|sporthalle|bibliothek|restaurant|cafe|geschaft|turnhalle)\b/
const schoolPlace = /^(?:in der schule|im klassenzimmer|im korridor|auf dem schulhof|im schulhof|in der kantine|in der turnhalle|in der bibliothek)$/
const mainLink = /^(?:denn|aber|und) /
const subLink = /^(?:weil|obwohl|da) /

const activityVerb = /^(?:ich|du|er|sie|es|wir|ihr|man) (?:(?:(?:spiel|hor|les|seh|geh|fahr|treff|verbring|mach|besuch)(?:e|st|t|en)|liest|siehst|sieht|triffst|trifft) .+|(?:tanz|koch|jogg|schwimm|trainier)(?:e|st|t|en)(?: .+)?)$/
const timeForActivity = /^(?:in den ferien|jeden tag|(?:ein|zwei|drei)mal pro woche|oft|manchmal|immer|selten|nie)$/
const activityReasonEnd = / (?:verbringe|verbringst|verbringt|verbringen|mochte|mochtest|mochten|mochtet|bin|bist|seid|machst|machen)$/
const reasonLinks = { weil: /^(because)\s+(.+)$/i, da: /^(because|since)\s+(.+)$/i, obwohl: /^(although|even though)\s+(.+)$/i }
const stripStatementEnd = text => text.replace(/[.!]+$/, '')

function addTimeActionReasons(entries, add) {
  const openers = entries.filter(entry => time.test(entry.de) || timeForActivity.test(entry.de))
    .filter(entry => !/\bstunde$/.test(entry.de))
  const actions = entries.filter(entry => activityVerb.test(entry.de) && !/\?$/.test(entry.target))
    .map(entry => {
      // A time opener takes first position, so the finite verb comes before the subject.
      const [subject, verb, ...rest] = stripStatementEnd(entry.target).split(/\s+/)
      const pronoun = subject === 'Sie' && /^you\b/i.test(entry.english) ? subject : subject.toLowerCase()
      return { ...entry, target: [verb.toLowerCase(), pronoun, ...rest].join(' '), english: stripStatementEnd(entry.english) }
    })
  const reasons = entries.filter(entry => subLink.test(entry.de) && !/\?$/.test(entry.target) &&
    (closeVerb.test(entry.de) || activityReasonEnd.test(entry.de))).map(entry => ({
    ...entry, target: stripStatementEnd(entry.target).replace(/^[, ]+/, ''),
    english: stripStatementEnd(entry.english).replace(/^[, ]+/, ''),
  }))
  const core = [as('time', openers), as('verb', actions)]
  add('Time, action and reason', [...core, as('reason', reasons)])
  // Only split reasons with the same conjunction and English gloss on each row.
  // This keeps German verb-final clauses paired with their own conjunction.
  const groups = new Map()
  for (const reason of reasons) {
    const [connector, body] = reason.target.split(/\s+(.+)/, 2)
    const link = connector.toLowerCase()
    const translation = reasonLinks[link]?.exec(reason.english)
    if (!translation) continue
    const [, gloss, english] = translation
    const key = link + ':' + gloss.toLowerCase()
    const group = groups.get(key) ?? { link, gloss: gloss.toLowerCase(), details: [] }
    group.details.push({ ...reason, target: body, english })
    groups.set(key, group)
  }
  for (const { link, gloss, details } of groups.values()) {
    const conjunction = { ids: [], target: link, english: gloss, commaBeforeTarget: true }
    add('Time, action and reason', [...core, as('conjunction', [conjunction]), as('reasonDetail', details)], { stretch: true })
  }
}

export function suggestGermanFrames(pairs, lang = 'de', langName) {
  const unique = new Map()
  for (const [target, english] of pairs) {
    const signature = JSON.stringify([target.trim().toLowerCase(), english.trim().toLowerCase()])
    if (unique.has(signature)) continue
    unique.set(signature, {
      ids: [unique.size], target, english,
      de: key(target).replace(/^[, ]+|[,.!?…]+$/g, '').trim(), en: key(english),
    })
  }
  const entries = [...unique.values()]
  const find = regex => entries.filter(entry => regex.test(entry.de))
  const rows = []
  const advanced = []
  const add = (label, parts, { stretch = false, question = false } = {}) => {
    if (parts.some(part => part.entries.length === 0)) return
    ;(stretch ? advanced : rows).push({ label, parts, question })
  }
  const maybe = (slot, values) => values.length ? [as(slot, values)] : []
  const times = find(time)
  const activities = entries.filter(entry => infinitive.test(entry.de) && !/^(?:ich|du|ihr|er|sie|es|wir|man|denn|weil|obwohl) /.test(entry.de))
  const adjectives = find(description)
  const degree = find(/^(?:sehr|ziemlich|ein bisschen|total|wirklich|nicht|gar nicht|uberhaupt nicht)$/)

  addTimeActionReasons(entries, add)

  const pets = entries.filter(entry => (affirmativeObject.test(entry.de) || negatedObject.test(entry.de)) && pet.test(entry.de))
  for (const [article, nouns] of Map.groupBy(pets, entry => entry.de.split(' ')[0])) {
    // Pet names in the source refer back with er, sie or es according to gender and number.
    const pronoun = ({ einen: /^er heisst /, eine: /^sie heisst /, ein: /^es heisst / })[article] ??
      (/^(?:zwei|drei|vier|viele)$/.test(article) ? /^sie heissen / : /$x/)
    const names = find(pronoun)
    const core = [as('verb', find(have)), as('object', nouns)]
    add('Pets', core)
    if (names.length) add('Pets and their names', [
      core[0], as('object', nouns.map(entry => ({ ...entry, target: entry.target.replace(/[,.]$/, '') + '.', english: entry.english.replace(/[,.]$/, '') + '.' }))),
      as('ending', names),
    ], { stretch: true })
  }
  add('Brothers and sisters', [as('verb', find(have)), as('object', entries.filter(entry =>
    (affirmativeObject.test(entry.de) || negatedObject.test(entry.de)) && relative.test(entry.de)))])
  add('An only child', [as('verb', find(be)), as('object', find(/^einzelkind$/))])
  const relatives = entries.filter(entry => familySubject.test(entry.de) && relative.test(entry.de))
  const pluralRelative = /\b(?:eltern|grosseltern|cousins|cousinen|geschwister)$/
  for (const [plural, people] of Map.groupBy(relatives, entry => pluralRelative.test(entry.de) ||
      /^(?:my|your|our|their) (?:brothers|sisters|parents|friends)\b/.test(entry.en))) {
    add('Family names and homes', [as('subject', people), as('verb', find(plural ? /^(?:heissen|wohnen in|sind) .+/ : /^(?:heisst|wohnt in|ist) .+/))])
  }
  add('Physical features', [as('verb', find(have)), as('object', find(/^\S+ (?:haare|augen)$/))])
  add('Physical features and colours', [as('verb', find(have)),
    as('quality', find(/^(?:blaue|grune|blonde|braune|rote|schwarze|graue|weisse|kurze|lange|lockige|glatte)$/)),
    as('ending', find(/^(?:haare|augen)$/))])
  add('Descriptions', [as('verb', find(be)), ...maybe('detail', degree), as('quality', adjectives)])
  const abilities = activities.filter(entry => /(?:^| )(?:springen|fliegen|lesen|spielen|sprechen|singen|fahren|schwimmen|tanzen)$/.test(entry.de))
  add('What someone can do', [as('verb', find(/^(?:ich kann|du kannst|(?:er|sie|es) kann|wir konnen|ihr konnt|sie konnen)$/)),
    ...maybe('detail', find(/^gut$|^sehr gut$/)), as('action', abilities)])
  add('Ages', [as('verb', find(be)), as('ending', find(/^(?:\S+ )?jahre alt$/).filter(entry => entry.de !== 'jahre alt'))])
  add('Ages', [as('verb', find(be)), as('quantity', entries.filter(entry => /^\d+$/.test(entry.en) && /^(?:\d+|[\p{L}-]+)$/u.test(entry.de))),
    as('ending', find(/^jahre alt$/))])
  const months = find(/^(?:januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember)$/)
  add('Birthday dates', [as('verb', find(have)), as('detail', find(/^am$/)),
    as('quantity', entries.filter(entry => /(?:ten|sten)$/.test(entry.de) && /^\d+(?:st|nd|rd|th)$/.test(entry.en))),
    as('object', months), as('ending', find(/^geburtstag$/))])

  const playVerbs = /^(?:(?:ich|du|er|sie|es|wir|ihr|man|[\p{L}-]+) (?:spiele|spielst|spielt|spielen))$/u
  const goVerbs = /^(?:(?:ich|du|er|sie|es|wir|ihr|man|[\p{L}-]+) (?:gehe|gehst|geht|gehen))$/u
  const preferences = find(/^(?:gern|sehr gern|nicht gern|uberhaupt nicht gern|lieber|am liebsten)$/)
  const habits = find(frequency).filter(entry => !preferences.includes(entry))
  const sports = [
    ['Playing sports or instruments', playVerbs, find(play), /^(?:spielst du|spielt ihr|spielen sie)$/],
    ['Riding or skiing', /^(?:(?:ich|du|er|sie|es|wir|ihr|man) (?:fahre|fahrst|fahrt|fahren))$/, find(/^(?:rad(?: *\/ *fahrrad)?|fahrrad|skateboard|ski|snowboard)$/), /^(?:fahrst du|fahrt ihr)$/],
    ['Doing sports', /^(?:(?:ich|du|er|sie|es|wir|ihr|man) (?:mache|machst|macht|machen))$/, find(/^(?:sport|judo|karate|gymnastik|yoga)$/), /^(?:machst du|macht ihr)$/],
    ['Going out', goVerbs, find(/^(?:in den park|ins kino|in die stadt|einkaufen(?: *\/ *shoppen)?|shoppen|schwimmen|reiten|tanzen|spazieren)$/), /^(?:gehst du|geht ihr)$/],
    ['Reading', /^(?:ich lese|du liest|er liest|sie liest|wir lesen|ihr lest|sie lesen)$/, find(/^(?:bucher|comics?|ein buch|zeitschriften)$/)],
    ['Watching TV or films', /^(?:ich sehe|du siehst|er sieht|sie sieht|wir sehen|ihr seht|sie sehen)$/, find(/^(?:fern|einen film|filme)$/)],
  ]
  const sportRows = []
  for (const [label, verbs, objects, questions] of sports) {
    const modifier = [...preferences, ...habits]
    const core = [as('verb', find(verbs)), ...maybe('detail', modifier), as('object', objects)]
    add(label, core)
    sportRows.push([label, core])
    if (questions) add(label + ' questions', [as('verb', find(questions).map(entry => ({
      ...entry, target: entry.target.replace(/\s*\?$/, ''),
      english: entry.english.replace(/\s*\?$/, ''),
    }))), ...maybe('detail', modifier), as('object', objects)], { question: true })
  }

  const schoolSubjects = find(schoolSubject)
  const opinions = find(/^(?:ich|du|er|sie|wir|ihr) (?:mag|magst|mogen|liebe|liebt|lieben|hasse|hasst|hassen)(?: auch)?$/)
  const opinionParts = [as('verb', opinions), as('object', schoolSubjects)]
  add('School subject opinions', opinionParts)
  const like = opinions.filter(entry => / mag(?:st)?(?: auch)?$| mogen$/.test(entry.de))
  add('Stronger school subject opinions', [as('verb', like), as('object', schoolSubjects), as('attitude', degree.filter(entry => /^(?:sehr|(?:gar |uberhaupt )?nicht)$/.test(entry.de)))])
  const completeReasons = entries.filter(entry => subLink.test(entry.de) && closeVerb.test(entry.de) ||
    mainLink.test(entry.de) && /\b(?:ich|du|er|sie|es|wir|ihr|man)\s+(?:ist|sind|finde|findet|macht|hat|mag|lerne|geht)\b/.test(entry.de))
  add('School subjects and reasons', [...opinionParts, as('reason', completeReasons)], { stretch: true })
  const hobbyReasons = completeReasons.filter(entry => /\b(?:spass|toll|gut|langweilig|spannend|nervig|anstrengend|interessant)\b/.test(entry.de))
  for (const [label, core] of sportRows) {
    add(label + ' with a reason', [...core, as('reason', hobbyReasons)], { stretch: true })
  }
  for (const [reasonHead, endings] of [
    [/^(?:weil|obwohl|da) es$/, /^ist$/],
    [/^(?:weil|obwohl|da) ich es$/, /^finde$/],
    [/^(?:weil|obwohl|da) sie$/, /^sind$/],
  ]) {
    const heads = find(reasonHead)
    // German keeps the finite verb at the end. Join the English gloss in English word order.
    const reasons = heads.flatMap(head => adjectives.flatMap(adjective => find(endings).map(end => ({
      ids: [...head.ids, ...adjective.ids, ...end.ids],
      de: head.de,
      target: [head.target.replace(/^[, ]+/, ''), adjective.target, end.target.replace(/\.$/, '')].join(' '),
      english: end.de === 'finde' ? head.english.replace(/\s+it$/i, '') + ' find it ' + adjective.english :
        [head.english, end.de === 'sind' ? 'are' : 'is', adjective.english].join(' '),
    }))))
    add('School subjects and reasons', [...opinionParts, as('reason', reasons)], { stretch: true })
  }
  const days = times.filter(entry => /^am /.test(entry.de))
  const periods = times.filter(entry => /^in der /.test(entry.de))
  const timetableVerbs = find(/^(?:habe ich|hast du|hat (?:er|sie)|haben wir|habt ihr|haben sie)$/)
    .map(entry => ({ ...entry, target: entry.target.replace(/\s*\?$/, ''), english: entry.english.replace(/\s*\?$/, '') }))
  const statementTimetable = [...timetableVerbs.filter(entry => !/^do |^does /.test(entry.en)),
    ...find(have).map(entry => ({
      ...entry, target: entry.target.replace(/^(\S+) (\S+)$/u, (_, subject, verb) => verb + ' ' +
        (/^Sie$/.test(subject) && /^you\b/.test(entry.en) ? subject : subject.toLowerCase())),
    }))]
  add('School timetable with verb second', [as('time', days.length ? days : periods),
    ...(days.length ? maybe('timeDetail', periods) : []), as('verb', statementTimetable), as('object', schoolSubjects)])
  add('School timetable questions', [as('time', find(/^wann$/)), as('verb', timetableVerbs
    .filter(entry => /^(?:do|does)\b/.test(entry.en))), as('object', schoolSubjects)], { question: true })
  const teachers = find(/^(?:der|die|mein|meine) (?:\S*lehrer(?:in)?|\S*lehrkraft)$/)
  add('Describing teachers', [as('subject', teachers), as('verb', find(/^ist$/)), ...maybe('detail', degree), as('quality', adjectives)])
  const schoolRules = [...find(/^(?:darf|muss|kann|soll) man(?: nicht)?$/), ...find(/^man (?:darf|muss|kann|soll)(?: nicht)?$/)
    .map(entry => ({ ...entry, target: entry.target.replace(/^man (\S+)/i, '$1 man') }))]
  const classroomActions = activities.filter(entry => /^(?:kaugummi|wasser|chips|(?:keine )?handys|leise|laut|ruhig) |^(?:laufen|lesen|mobben|rauchen|essen|trinken|arbeiten|schreiben|sprechen|rennen)$/.test(entry.de))
  add('School rules', [as('time', find(schoolPlace)), as('verb', schoolRules.filter(entry => !/ nicht$/.test(entry.de))), as('action', classroomActions)])
  add('School rules with negation', [as('time', find(schoolPlace)), as('verb', schoolRules.filter(entry => / nicht$/.test(entry.de))),
    as('action', classroomActions.filter(entry => !/^(?:kein\w*|nicht) /.test(entry.de)))])

  const existence = find(/^es gibt(?: auch)?$/)
  for (const [label, article] of [['What there is in town', affirmativeObject], ['What is missing in town', negatedObject]]) {
    add(label, [as('verb', existence), as('object', entries.filter(entry => article.test(entry.de) && townItem.test(entry.de)))])
  }
  const order = find(/^(?:ich|du|er|sie|wir|ihr) (?:mochte|mochtest|mochten|mochtet|hatte gern|hattest gern|hatten gern)$/)
  const purchases = entries.filter(entry => affirmativeObject.test(entry.de) && shopItem.test(entry.de))
  add('Shopping', [as('verb', order.filter(entry => !/ gern$/.test(entry.de))), as('object', purchases), as('action', find(/^kaufen$/))])
  add('Prices', [as('subject', entries.filter(entry => /^(?:der|die|das) /.test(entry.de) && shopItem.test(entry.de))),
    as('ending', find(/^kostet \S.*(?:euro[s]?|cent)$/))])
  for (const [quantity, food] of [
    [/^(?:einmal|zweimal|dreimal)$/, /^(?:bratwurst|hamburger|pizza|salat|pommes)$/],
    [/^ein$/, /^(?:eis|mineralwasser)$/],
    [/^eine$/, /^(?:cola|tasse tee)$/],
  ]) add('Ordering food', [as('verb', order), as('quantity', find(quantity)), as('object', find(food)), ...maybe('ending', find(/^bitte$/))])

  const future = find(/^(?:(?:ich|du|er|sie|es|wir|ihr|man) (?:werde|wirst|wird|werden|werdet|kann)|(?:werde|wirst|wird|werden|werdet|kann) (?:ich|du|er|sie|es|wir|ihr|man))$/)
  const [inverted, normal] = [future.filter(entry => /^(?:werd|wirst|wird|kann)/.test(entry.de)), future.filter(entry => /^(?:ich|du|er|sie|es|wir|ihr|man) /.test(entry.de))]
  const holidays = times.filter(entry => /ferien|sommer|morgen|woch/.test(entry.de))
  const plans = activities.filter(entry => !classroomActions.includes(entry))
  add('Holiday plans', [as('verb', normal), ...maybe('detail', holidays), as('action', plans)])
  add('Holiday plans with a time opener', [as('time', holidays), as('verb', inverted), as('action', plans)])
  const extras = plans.filter(entry => /^(?:souvenirs?\b|nach |zwei wochen\b|ein picknick\b|das schloss\b|meine oma\b)/.test(entry.de))
  if (extras.length) add('Two holiday plans', [
    as('verb', normal), ...maybe('detail', holidays), as('action', plans.filter(entry => !extras.includes(entry))),
    as('link', find(/^und$/)), as('ending', extras),
  ], { stretch: true })

  addGermanExtendedTracks(entries, add)
  if (!rows.length) add('Complete sentences', [as('verb', entries.filter(entry =>
    /[.!?]$/.test(entry.target) && /^(?:ich|du|er|sie|es|wir|ihr|man|heute|morgen|gestern|am) .+ \S+/.test(entry.de) ||
    /^(?:hallo|guten (?:tag|morgen|abend)|tschuss|danke)$/.test(entry.de)))])
  return germanProposals(rows, advanced, entries, lang, langName)
}

function germanProposals(rows, advanced, entries, lang, langName) {
  const usedIn = row => new Set(row.parts.flatMap(part => part.entries.flatMap(entry => entry.ids)))
  const choose = candidates => {
    const result = []
    const taken = new Set()
    for (const row of candidates) {
      const ids = [...usedIn(row)]
      if (ids.every(id => taken.has(id))) continue
      result.push(row)
      ids.forEach(id => taken.add(id))
      if (result.length === 8) break
    }
    return result
  }

  const proposal = (id, tracks) => {
    const used = new Set(tracks.flatMap(row => [...usedIn(row)]))
    const occupied = new Set(tracks.flatMap(row => row.parts.map(part => part.slot)))
    const keys = Object.keys(slots).filter(slot => occupied.has(slot))
    const columns = keys.map(slot => ({ title: slots[slot][0], role: slots[slot][1] }))
    const cards = tracks.flatMap((row, index) => row.parts.flatMap(part => part.entries.map(entry => ({
      ...makeCard(entry.target, entry.english, keys.indexOf(part.slot), index),
      // Lowercase a known sentence opener inside a clause, leaving nouns and formal Sie intact.
      lowercaseWhenJoined: /^(?:ich|wir|du|er|es|ihr|man|habe|hast|hat|haben|habt|werde|wirst|wird|werden|werdet|darf|muss|kann|soll|geht|gehe|gehen|fahre|fahrt|fahren|kaufe|kauft|kaufen|mache|macht|gibt|feiert|sind|ist|denn|weil|dass|wenn|obwohl|da|aber|und|einen|eine|ein|keinen|keine|kein|zwei|drei|vier|viele) /i.test(entry.target),
      commaAfter: entry.commaAfter,
      commaAfterTarget: entry.commaAfterTarget,
      commaBeforeTarget: entry.commaBeforeTarget,
      englishAfterVerb: entry.englishAfterVerb,
      englishVerbFirst: entry.englishVerbFirst,
      englishOmit: entry.englishOmit,
      question: row.question,
    }))))
    const wordBank = entries.filter(entry => !entry.ids.some(id => used.has(id))).map(({ target, english }) => ({ target, english }))
    return { id, used: used.size, labels: tracks.map(row => row.label), frame: {
      name: 'My sentence builder', lang, langName, rows: Math.max(1, tracks.length),
      columns: columns.length ? columns : [{ title: 'New column', role: 'custom' }], cards, wordBank,
    } }
  }

  const quick = rows.find(row => row.parts.length >= 3 && !row.question) ?? advanced[0] ?? rows[0]
  // The general patterns earn a place only when they use more of the list than the layouts below.
  const finish = found => {
    const numbered = entries.map((entry, id) => ({ ...entry, id }))
    const all = withFullFrame(found, germanStructureRows(numbered), numbered, germanFullSlots, lang, langName)
    return all.length ? all : [proposal('manual', [])]
  }
  if (!quick) return finish([])
  const layouts = [proposal('quick', [quick])]
  const paths = choose(quick === rows[0] ? rows : [quick, ...rows.filter(row => row !== quick)])
  if (paths.length > 1) layouts.push(proposal('paths', paths))
  if (advanced.length) layouts.push(proposal('stretch', choose(advanced)))
  return finish(layouts)
}
