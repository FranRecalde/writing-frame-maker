import { infer, makeCard, slug } from './model.js'
import { celebrityRows } from './spanish-celebrity.js'
import { spanishFrameSlots as slots } from './languages.js'
import { coveringRows, fullProposal } from './full-frame.js'
import { isComplete, kindOf, structureRows } from './spanish-structures.js'


const textKey = value => slug(value).trim().replace(/[.!?…]+$/, '').replace(/[’‘]/g, "'")
const cause = /^(?:porque|ya que|dado que|puesto que|visto que)(?: |$)/
const contrast = /^(?:pero|aunque|sin embargo)(?: |$)/
const infinitive = /^(?:ir|[\p{L}]+[aei]r)(?:me|te|se|nos|os)?(?: |$)/u
const negated = /^(?:no|nunca|jamas|tampoco|ni)(?: |$)/
const subject = /^(?:i|you|he|she|it|we|they)(?: |\x27)/
const basicVerb = /^(?:yo |tu |el |ella |nosotros |ellos )?(?:no )?(?:voy|vas|va|vamos|van|vivo|vives|vive|vivimos|juego|juegas|juega|jugamos|leo|lees|lee|leemos|estudio|estudiamos|hago|hacemos|practico|bailo|nado|soy|es|son|estoy|esta|estan|tengo|tiene|hay|hace|fui|fuimos|fue|viaje|viajamos|iba|ibamos|era|eran|hacia|habia|vi|vimos|comi|comimos|bebi|bebimos|hice|hicimos|compre|visite|visito|cenamos|pase|pasamos|llevo|lleva|llevan|vive|vivia|estudiare|trabajare|viajare)(?: |$)/
const timeOpener = /^(?:hoy|ayer|anoche|manana|antes|despues|primero|luego|normalmente|siempre|nunca|casi siempre|jamas|a veces|a menudo|de vez en cuando|todos los dias|cada|durante|cuando|en el futuro|en el pasado|en mi tiempo libre|por la manana|por la tarde|por la noche|el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo|fin de semana|ano|mes|verano)|los (?:lunes|martes|miercoles|jueves|viernes|sabados|domingos|fines de semana)|la semana|recientemente)(?: |$)/
const timeHasAction = /^(?:hoy|ayer|anoche|manana|antes|despues|primero|luego|normalmente|siempre|nunca|casi siempre|jamas|a veces|a menudo|de vez en cuando|todos los dias|en el futuro|en el pasado|en mi tiempo libre|por la manana|por la tarde|por la noche|el ano pasado|el fin de semana pasado|el fin de semana que viene|la semana pasada|recientemente)\s+(.*)$/
const adjectiveGloss = /^(?:(?:very|quite|really|a bit|too|rather|fairly|so) )?(?:fun|important|sociable|dull|funny|active|healthy|incredible|awesome|great|cheerful|clever|shy|lazy|calm|entertaining|interesting|easy|difficult|boring|good|bad|big|small|relaxing|happy|tired|new|old|modern|creative|beautiful|long|short|nice|quick|slow|kind|expensive|cheap|green|red|blue|useful|useless|exciting|popular|exhausting|healthy|dangerous|comfortable|historic|clean|dirty|quiet|calm|white|black|brown|grey|gray)$/

function tense(es, en) {
  if (/^(?:solia(?:mos|n)?|iba(?:mos|n)?|era(?:mos|n)?|habia|estaba(?:mos|n)?|hacia(?:mos|n)?|tenia(?:mos|n)?|(?:me |nos )?(?:gustaba|encantaba|interesaba)(?:n)?)(?: |$)/.test(es) ||
    /\b(?:used to|would often|would usually)\b/.test(en)) return 'past-habit'
  if (/^(?:voy a|vas a|va a|vamos a|van a|tengo la intencion de)(?: |$)/.test(es) ||
    /^(?:i|you|he|she|we|they) (?:will|(?:am|is|are) going to|intend to)\b/.test(en)) return 'future'
  if (/^(?:me gustaria|preferiria|quisiera|podria)(?: |$)/.test(es) || /\bwould\b/.test(en)) return 'conditional'
  if (/^(?:fui|fuimos|fueron|fue|viaje|viajamos|vi|vimos|comi|comimos|bebi|bebimos|hice|hicimos|compre|visite|pase|pasamos|me quede|nos quedamos)(?: |$)/.test(es) ||
    /\b(?:went|travelled|traveled|ate|drank|did|had|saw|visited|bought|stayed|played|watched|spent|studied|read yesterday|was|were)\b/.test(en)) return 'past'
  return 'present'
}

function classifyTime(es, en) {
  const action = timeHasAction.exec(es)?.[1]
  if (action && basicVerb.test(action)) return null
  if (!timeOpener.test(es) && !/^(?:next|last|every|on|at|during|after|in|when|before) (?:the |my )?(?:year|month|week|weekend|holidays|school|summer|winter|morning|afternoon|evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday|i was)\b/.test(en)) return null
  if (subject.test(en) || /^(?:i|we|he|she|they) /.test(en.split(',').at(-1).trim()) ||
    /^(?:normally|usually|always|never|sometimes|yesterday|tomorrow) (?:i|we|he|she|they)\b/.test(en)) return null
  if (/^(?:en el futuro|manana|el ano que viene|cuando sea\b)|\b(?:que viene|proximo|proxima)\b/.test(es) || /^next\b/.test(en)) return 'future'
  if (/^(?:antes|en el pasado|cuando era\b)/.test(es) || /\bused to\b/.test(en)) return 'past-habit'
  if (/^(?:ayer|anoche|recientemente)|\bpasad[oa]\b/.test(es) || /^last\b/.test(en)) return 'past'
  if (/^(?:hoy|durante las vacaciones|primero|luego|despues)$/.test(es)) return 'any'
  return 'habit'
}

export function classify(target, english, index) {
  const es = textKey(target)
  const en = textKey(english)
  const type = tense(es, en)
  const causeHead = cause.exec(es)?.[0].trim()
  const contrastHead = contrast.exec(es)?.[0].trim()
  const rest = (causeHead || contrastHead) ? es.slice((causeHead || contrastHead).length).trim() : ''
  const starter = /^(?:no )?(?:(?:me|te|le|nos|les) (?:gusta(?:n|ba|ban|ria|rian)?|encanta(?:n|ba|ban|ria|rian)?|interesa(?:n|ba|ban)?|apasiona(?:n)?|chifla(?:n)?)|odio|prefiero|prefiere|preferiria|no aguanto|aguanto|me mola|quisiera|quiero|queremos|quiere|puedo|podemos|puede|debo|debemos|debe|tengo que|tenemos que|tiene que|hay que|se puede|deberia|deberias|deberian|suelo|solemos|suele|suelen|solia|soliamos|solian|voy a|vamos a|va a|van a|acabo de|acabamos de|dejo de|dejare de|tengo la intencion de|tenemos la intencion de|me gustaria|siempre he sonado con)$/.test(es)
  const likes = /^(?:no )?(?:me|te|le|nos|les) (?:gusta|encanta|interesa|apasiona|chifla)/.test(es) && starter
  const preferenceWithNouns = starter && /^(?:no )?(?:prefier[eo]|preferiria|odio|aguanto)$/.test(es)
  const condition = /^si (?:pudiera|pudiese|tuviera|tuviese|fuera|fuese|hubiera|hubiese|viviera|viviese)\b/.test(es)
  const hope = /^(?:espero que|ojala que)$/.test(es)
  const opinionClause = /^(?:creo que|pienso que|diria que|opino que|me parece que|tengo que admitir que|no se puede negar que)$/.test(es)
  const partnerLead = /^mi (?:pareja|marido|mujer|novio|novia)\b.*\bideal seria$/.test(es)
  const marryLead = /^(?:me gustaria|me encantaria|quisiera|quiero) casarme con$/.test(es)
  const personDescription = /^alguien que \S/.test(es) && /^someone who \S/.test(en)
  const pain = /^(?:me|te|le|nos|les) duele(?:n)?$/.test(es)
  const progressive = /^(?:estoy|estas|esta|estamos|estan|estaba|estabamos|estaban)$/.test(es)
  const gerund = /^\p{L}+(?:ando|iendo|yendo)(?:me|te|se|nos|os)?(?: |$)/u.test(es) || /^yendo(?: |$)/.test(es)
  const subjunctive = /^(?:no )?(?:vaya(?:mos|n)?|haga(?:mos|n)?|pueda(?:mos|n)?|sea(?:mos|n)?|tenga(?:mos|n)?|llueva|nieve)\s+\S/.test(es) ||
    /^(?:no )?(?:llueva|nieve)$/.test(es)
  const pluralLikes = likes && /n$/.test(es)
  const bareVerb = /^(?:no )?(?:tengo|tenemos|tiene|tienen|tenia|hay|habia|estudio|estudiamos|estudie|estudiaba|vivo en|vivimos en|vivia en|viviamos en|soy de|fui a|fuimos a|viaje en|viajamos en|me aloje en|nos alojamos en|me quede en|comi|comimos|como|comemos|bebi|bebimos|bebo|bebemos)$/.test(es)
  const copula = /^(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian)$/.test(es) && en !== 'as'
  const time = causeHead || contrastHead || starter || bareVerb ? null : classifyTime(es, en)
  const finite = !starter && !bareVerb && !time && !copula && !causeHead && !contrastHead && !condition && !hope && !subjunctive &&
    !opinionClause && !partnerLead && !marryLead && !pain && !progressive && !gerund && !/(?: |^)(?:que|de|a|en|con|para|y|o)$/.test(es) &&
    !/^(?:soy|hace|tiene|llevo|lleva|llevan)$/.test(es) && (
    basicVerb.test(es) && en !== 'as' || subject.test(en) && !infinitive.test(es) ||
    /^\p{L}+(?:é|ó|amos|imos)(?:\s|$)/iu.test(target) && /^(?:i|we|he|she|they)\b/.test(en)
  )
  const nounArticle = /^(el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus)(?: |$)/.exec(es)?.[1]
  const adjective = !finite && !time && (/^[\p{L}-]+(?: [\p{L}-]+){0,2}$/u.test(es) && adjectiveGloss.test(en) ||
    infer(target, 'es', english) === 'adjective')
  const noun = !finite && !time && !adjective && !starter && !bareVerb && !causeHead && !contrastHead &&
    !partnerLead && !marryLead && !opinionClause && !hope && !progressive && !gerund &&
    (nounArticle && !/^(?:el|la|los|las) (?:ano|mes|semana|fin de semana)\b/.test(es) || /^(?:a|an|the|my|your|some) \S/.test(en))
  const gender = /^(?:la|las|una|unas)$/.test(nounArticle) ? 'f' : /^(?:el|los|un|unos)$/.test(nounArticle) ? 'm' : ''
  const number = /^(?:los|las|unos|unas|mis|tus|sus)$/.test(nounArticle) ? 'p' : nounArticle ? 's' : ''
  const person = /^(?:no )?(?:solemos|vamos|queremos|podemos|debemos|tenemos|acabamos|soliamos|nos)\b/.test(es) ? 'nos'
    : /^(?:no )?(?:te|vas|deberias)\b/.test(es) ? 'te'
      : /^(?:no )?(?:suele|suelen|quiere|puede|debe|tiene|va|van|solian|le|les|deberia|deberian|hay|se)\b/.test(es) ? 'se' : 'me'

  return { id: index, target, english, es, en, type, time, finite, starter, likes, pluralLikes, preferenceWithNouns,
    bareVerb, copula, noun, gender, number, condition, hope, subjunctive, opinionClause, partnerLead, marryLead, personDescription,
    pain, progressive, gerund,
    adjective, causeHead, contrastHead, rest, person, action: !finite && !time && !noun && !adjective && !causeHead && !contrastHead &&
      infinitive.test(es) && !/^(?:mar|mujer|lugar|taller|familiar|cualquier|mejor|super|ayer|popular|regular|particular|solar|escolar|azucar|hogar|bar|flor)$/.test(es),
    location: /^(?:en|a|al|cerca de|lejos de|del|de la|de los|desde)(?: |$)/.test(es),
    reflexive: /^\p{L}+[aei]r(me|te|se|nos|os)(?: |$)/u.exec(es)?.[1],
  }
}

const allowsTime = (time, type, negative) => (!negated.test(time.es) || !negative) &&
  (time.time === 'any' || time.time === type || time.time === 'habit' && ['present', 'past-habit'].includes(type) ||
    time.time === 'future' && type === 'conditional')
const numberOfCopula = phrase => /^(?:son|eran|fueron|seran|serian)(?: |$)/.test(phrase) ? 'p' : 's'

function agrees(adjective, { gender, number }) {
  const word = adjective.split(' ').at(-1)
  if (!number || (number === 'p') !== /s$/.test(word)) return false
  if (/as?$/.test(word)) return gender === 'f'
  if (/os?$/.test(word)) return gender === 'm'
  return true
}

function nounGroups(entries) {
  const groups = new Map()
  for (const entry of entries) {
    const key = entry.gender + entry.number
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(entry)
  }
  return [...groups.values()]
}

const cell = (slot, entries) => ({ slot, entries })
const activityAgreement = { number: 's', gender: 'm' }
const rowEntries = row => row.cells.flatMap(entry => entry.entries)
const rowKey = row => JSON.stringify(row.cells.map(({ slot, entries }) => [slot, entries.map(entry => entry.id)]))

function findRows(entries) {
  const rows = []
  const times = entries.filter(entry => entry.time)
  const actions = entries.filter(entry => entry.action)
  const nouns = entries.filter(entry => entry.noun)
  const conditions = entries.filter(entry => entry.condition)
  const add = (cells, priority, label, agreement = activityAgreement) => {
    if (cells.every(part => part.entries.length)) rows.push({ cells, priority, label, agreement })
  }

  // Group starters by what can follow them, keeping incompatible reflexives in separate rows.
  const starters = new Map()
  for (const entry of entries.filter(item => item.starter)) {
    if (!entry.pluralLikes) {
      const key = JSON.stringify([entry.type, entry.person, negated.test(entry.es)])
      if (!starters.has(key)) starters.set(key, [])
      starters.get(key).push(entry)
    }
  }
  for (const group of starters.values()) {
    const compatible = actions.filter(action => !action.reflexive || action.reflexive === group[0].person)
    const prefix = times.filter(time => allowsTime(time, group[0].type, negated.test(group[0].es)))
    add([cell('opinion', group), cell('activity', compatible)], 6, 'Opinion or intention')
    if (prefix.length) add([cell('time', prefix), cell('opinion', group), cell('activity', compatible)], 2, 'Opinion with a time phrase')
    if (group[0].type === 'conditional') {
      add([cell('condition', conditions), cell('opinion', group), cell('activity', compatible)], 7, 'Hypothetical situation')
    }
  }

  for (const group of nounGroups(nouns.filter(noun => noun.number))) {
    const { number } = group[0]
    const matching = entries.filter(entry => entry.preferenceWithNouns || entry.likes && entry.pluralLikes === (number === 'p'))
    add([cell('opinion', matching), cell('object', group)], 4, 'Opinion about something', group[0])
  }

  const drink = /\b(?:water|juice|milk|coffee|tea|lemonade|soft drinks?|drinks?|wine|beer)\b/
  const food = /\b(?:fruit|fish|food|salad|bread|rice|sandwich|cake|paella|apples?|chicken|crisps?|chips|eggs|ice cream|tapas|pizza|vegetables|sweets?|pasta)\b/
  const schoolSubject = /^(?:art|english|spanish|french|german|music|maths?|mathematics|history|geography|science[s]?|pe|re|religion|computing|technology|drama|economics|politics|business studies|media|design|law|biology|chemistry|physics)$/
  for (const entry of entries.filter(item => item.bareVerb)) {
    const { es } = entry
    const travelling = /(?: en| a| de)$/.test(es)
    const complement = entries.filter(item => travelling
      ? (/^viaj/.test(es) ? /^(?:tren|coche|avion|barco|autobus|autocar|bicicleta)$/.test(item.es) || /^(?:train|car|plane|boat|bus|coach|bike)$/.test(item.en)
        : !item.location && !(/(?: a| de)$/.test(es) && /^el /.test(item.es)) && (item.noun || /^(?:spain|greece|france|england|wales|scotland|italy|mexico|argentina|chile|costa rica|germany|portugal|london|madrid|barcelona|peru|home|abroad)$/.test(item.en))) && !item.time
      : /^(?:no )?estudi/.test(es) ? schoolSubject.test(item.en)
        : /^(?:no )?beb/.test(es) ? drink.test(item.en) && !item.finite
          : /^(?:no )?com/.test(es) ? food.test(item.en) && !item.finite
            : item.noun && !item.location && !item.time &&
              (!/^(?:no )?ha(?:y|bia)$/.test(es) || !/^(?:el|la|los|las|mi|mis|tu|tus|su|sus)\b/.test(item.es)))
    const slot = travelling ? 'detail' : 'object'
    const prefix = times.filter(time => allowsTime(time, entry.type, negated.test(es)))
    add([cell('verb', [entry]), cell(slot, complement)], 4, 'Verb and complement')
    if (prefix.length) add([cell('time', prefix), cell('verb', [entry]), cell(slot, complement)], 4, 'Action with a time phrase')
  }

  for (const type of ['present', 'past-habit', 'past', 'future', 'conditional']) {
    for (const negative of [false, true]) {
      const verbs = entries.filter(entry => entry.finite && entry.type === type && negated.test(entry.es) === negative &&
        !timeOpener.test(entry.es) && !/^(?:when|last|every|usually|never|sometimes|after|before|yesterday|tomorrow)\b/.test(entry.en))
      const prefix = times.filter(entry => allowsTime(entry, type, negative))
      add([cell('time', prefix), cell('verb', verbs)], 5, 'Time and action')
      if (type === 'conditional') add([cell('condition', conditions), cell('verb', verbs)], 7, 'Hypothetical situation')
    }
  }

  const people = entries.filter(entry => entry.personDescription)
  add([cell('opinion', entries.filter(entry => entry.marryLead)), cell('object', people)], 6, 'Partner preferences')
  add([cell('verb', entries.filter(entry => entry.partnerLead)), cell('object', people)], 6, 'Describing a partner')

  const bodyPart = /\b(?:head|throat|shoulder|ankle|neck|leg|face|mouth|skin|ear|tooth|teeth|eye|knee|arm|back|foot|feet|hand)s?\b/
  for (const group of nounGroups(nouns.filter(noun => noun.number && bodyPart.test(noun.en)))) {
    const starters = entries.filter(entry => entry.pain && (entry.es.endsWith('n') ? 'p' : 's') === group[0].number)
    add([cell('verb', starters), cell('object', group)], 4, 'Pain and body parts', group[0])
  }

  add([cell('opinion', entries.filter(entry => entry.hope)), cell('verb', entries.filter(entry => entry.subjunctive))], 5, 'Hope or wish')
  add([cell('opinion', entries.filter(entry => entry.opinionClause)), cell('verb', entries.filter(entry => entry.finite))], 4, 'Opinion and statement')
  for (const group of ['present', 'past-habit']) {
    const progressive = entries.filter(entry => entry.progressive && entry.type === group)
    const gerunds = entries.filter(entry => entry.gerund && !/do(?:me|te|se|nos|os)$/.test(entry.es.split(' ')[0]))
    add([cell('verb', progressive), cell('gerund', gerunds)], 4, 'Action in progress')
  }

  const sentences = entries.filter(entry => entry.finite || /^¡.+!$/.test(entry.target) ||
    /^(?:hola|adios|buenos dias|buenas tardes|buenas noches|muchas gracias|gracias|lo siento)$/.test(entry.es))
  add([cell('sentence', sentences)], 0, 'Complete sentences')
  return rows
}

function extensions(row, entries) {
  const last = row.cells.at(-1)
  const joinable = last.entries.filter(entry => !/[.!?…]$/.test(entry.target))
  if (!joinable.length) return []
  row = { ...row, cells: [...row.cells.slice(0, -1), cell(last.slot, joinable)] }
  // Complete reasons can use a different tense from the main clause.
  const agreement = row.agreement
  const predicateFits = value => {
    const copula = /^(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian) (.+)$/.exec(value)
    return !copula || numberOfCopula(value) === agreement.number &&
      (/^(?:un|una|unos|unas|el|la|los|las) /.test(copula[1]) || agrees(copula[1], agreement))
  }
  const startsClause = value => basicVerb.test(value) ||
    /^(?:me|te|le|nos|les) (?:gusta|gusto|encanta|hace|ayuda|interesa|relaja|preocupa|importa|aburre)\b/.test(value) ||
    /^(?:lo|la|los|las) (?:necesito|necesita|encuentro|prefiero|pase|paso|hago|hacemos|merezco)\b/.test(value)
  const completeClause = entry => entry.finite || startsClause(entry.es) && /\S+ \S+/.test(entry.es) && !entry.bareVerb
  const suffix = (role, parts, label) => ({ ...row, label, cells: [...row.cells, ...parts], extension: role })
  const result = []
  const reason = entries.filter(entry => entry.causeHead && entry.rest && /\S+ \S+/.test(entry.rest) &&
    startsClause(entry.rest) && predicateFits(entry.rest))
  if (reason.length) result.push(suffix('reason', [cell('reason', reason)], 'With a reason'))

  const openCause = entries.filter(entry => entry.causeHead && !entry.rest)
  const firstRowIds = new Set(rowEntries(row).map(entry => entry.id))
  const reasonClause = entries.filter(entry => !firstRowIds.has(entry.id) && completeClause(entry) &&
    /^(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian|hay|hace|me|nos)\b/.test(entry.es) && predicateFits(entry.es))
  if (openCause.length && reasonClause.length) {
    result.push(suffix('reason', [cell('reason', openCause), cell('auxiliary', reasonClause)], 'With a reason'))
  }

  const descriptions = entries.filter(entry => entry.adjective && agrees(entry.es, agreement))
  if (descriptions.length) {
    const reasonOpenings = entries.filter(entry => entry.causeHead && /^(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian)$/.test(entry.rest) &&
      numberOfCopula(entry.rest) === agreement.number)
    if (reasonOpenings.length) result.push(suffix('reason', [cell('reason', reasonOpenings), cell('reasonQuality', descriptions)], 'With a reason'))
    const verbs = entries.filter(entry => entry.copula && numberOfCopula(entry.es) === agreement.number)
    if (openCause.length && verbs.length) {
      result.push(suffix('reason', [cell('reason', openCause), cell('auxiliary', verbs), cell('reasonQuality', descriptions)], 'With a reason'))
    }
  }

  const contrast = entries.filter(entry => entry.contrastHead && entry.rest && /\S+ \S+/.test(entry.rest) && startsClause(entry.rest) && predicateFits(entry.rest))
  if (contrast.length) result.push(suffix('contrast', [cell('contrast', contrast)], 'With a contrast'))
  const openContrast = entries.filter(entry => entry.contrastHead && !entry.rest)
  const contrastingClauses = entries.filter(entry => entry.finite && !firstRowIds.has(entry.id) &&
    !/^(?:es|son|era|eran)\b/.test(entry.es) &&
    !rowEntries(row).some(used => entry.es.endsWith(used.es) || used.es.endsWith(entry.es)))
  if (openContrast.length && contrastingClauses.length) {
    result.push(suffix('contrast', [cell('contrast', openContrast), cell('contrastClause', contrastingClauses)], 'With a contrast'))
  }
  return result
}

function comparisons(entries) {
  const rows = []
  const candidates = entries.filter(entry => !/[.!?…]$/.test(entry.target))
  const pools = [candidates.filter(entry => entry.action), ...nounGroups(candidates.filter(entry => entry.noun && entry.number))]
  for (const pool of pools.filter(group => group.length >= 2)) {
    const [first, ...rest] = pool
    const agreement = first.action ? activityAgreement : first
    const verbs = entries.filter(entry => /^(?:es|son)$/.test(entry.es) && numberOfCopula(entry.es) === agreement.number)
    const adjectives = entries.filter(entry => entry.adjective && agrees(entry.es, agreement))
    for (const match of [{ degrees: ['mas', 'menos'], link: 'que' }, { degrees: ['tan'], link: 'como' }]) {
      const degree = entries.filter(entry => match.degrees.includes(entry.es))
      const link = entries.filter(entry => entry.es === match.link && entry.en === (match.link === 'que' ? 'than' : 'as'))
      if (verbs.length && adjectives.length && degree.length && link.length) {
        rows.push({ cells: [cell('topic', [first]), cell('verb', verbs), cell('degree', degree),
          cell('quality', adjectives), cell('link', link), cell('second', rest)],
        agreement, label: 'Comparison', priority: 6, extension: 'comparison' })
      }
    }
  }
  return rows
}

const rowScore = row => rowEntries(row).length
const byPriority = (a, b) => b.priority - a.priority || rowScore(b) - rowScore(a)
const bySize = (a, b) => rowScore(b) - rowScore(a) || byPriority(a, b)

function proposal(id, rows, entries, lang, langName) {
  const used = new Set(rows.flatMap(row => rowEntries(row)).map(entry => entry.id))
  const occupied = new Set(rows.flatMap(row => row.cells.map(part => part.slot)))
  const keys = Object.keys(slots).filter(key => occupied.has(key))
  const columns = (keys.length ? keys : ['manual']).map(key => {
    const [title, role] = slots[key]
    return { title, role }
  })
  const cards = rows.flatMap((row, i) => row.cells.flatMap(part =>
    part.entries.map(entry => ({
      ...makeCard(entry.target, entry.english, keys.indexOf(part.slot), i),
      ...(part.slot === 'condition' ? { commaAfter: true } : {}),
      ...(entry.exampleTarget ? { exampleTarget: entry.exampleTarget } : {}),
      lowercaseWhenJoined: !['object', 'detail', 'topic', 'name', 'second'].includes(part.slot) ||
        entry.action || /^(?:el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus)\s/.test(entry.es),
    }))))
  const wordBank = entries.filter(entry => !used.has(entry.id)).map(({ target, english }) => ({ target, english }))
  return {
    id, labels: rows.map(row => row.label), used: used.size,
    frame: { name: 'My sentence builder', lang, langName, rows: Math.max(1, rows.length), columns, cards, wordBank },
  }
}

export function suggestSpanishFrames(pairs, lang = 'es', langName) {
  const entries = [...new Map(pairs.map(([target, english], i) =>
    [JSON.stringify([textKey(target), textKey(english)]), classify(target, english, i)])).values()]
  const celebrity = celebrityRows(entries)
  const rows = [...findRows(entries), ...celebrity.rows].sort(byPriority)
  const basic = rows.filter(row => row.priority > 0)
  const short = basic.find(row => row.cells.length <= 2)
  const quick = basic.find(row => row.cells.length >= 3 && row.cells.length <= 5) ??
    (short && extensions(short, entries).find(row => row.cells.length >= 3 && row.cells.length <= 5)) ??
    short ?? rows[0]
  const layouts = []
  if (quick) layouts.push(proposal('quick', [quick], entries, lang, langName))

  // A second row is worthwhile when it adds a useful construction or agreement variant.
  const paths = []
  const pathUsed = new Set()
  for (const row of basic) {
    const core = [...new Set(rowEntries(row).map(entry => entry.id))]
    const hasDifferentCore = row.cells.some(part => part.slot !== 'time' && part.entries.some(entry => !pathUsed.has(entry.id)))
    if (!hasDifferentCore || paths.length === 5) continue
    paths.push(row)
    core.forEach(id => pathUsed.add(id))
  }
  if (paths.length > 1) layouts.push(proposal('paths', paths, entries, lang, langName))

  const extended = [...celebrity.extended, ...comparisons(entries),
    ...rows.filter(row => row.label !== 'Complete sentences').flatMap(row => extensions(row, entries))]
  // Keep a known complete action available when a list contains only whole sentences and a reason.
  if (!basic.length && quick?.label === 'Complete sentences') {
    const statements = quick.cells[0].entries.filter(entry => entry.finite && !/[.!?…]$/.test(entry.target))
    if (statements.length) extended.push(...extensions({ ...quick, cells: [cell('verb', statements)] }, entries))
  }
  const extensionPriority = { comparison: 3, reason: 2, contrast: 1 }
  const sortedExtensions = [...new Map(extended.map(row => [rowKey(row), row])).values()]
    .sort((a, b) => extensionPriority[b.extension] - extensionPriority[a.extension] ||
      (a.extension === 'comparison' && b.extension === 'comparison' ? byPriority(a, b) : bySize(a, b)))
  const stretch = sortedExtensions[0]
  if (stretch) {
    const variant = row => [row.agreement.gender, row.agreement.number,
      row.cells.find(part => part.slot === 'link')?.entries[0]?.es].join('|')
    const variants = new Map()
    for (const row of sortedExtensions) {
      if (row.extension === stretch.extension && !variants.has(variant(row))) variants.set(variant(row), row)
    }
    layouts.push(proposal('stretch', [...variants.values()].slice(0, 4), entries, lang, langName))
  }
  // The general patterns earn a place only when they use more of the list than the layouts above.
  const general = structureRows(entries)
  // Earlier rows can end on a phrase such as "tengo"; the full frame leaves those endings out.
  const finished = [...rows.filter(row => row.priority > 0 && row.label !== 'Complete sentences'), ...extended].map(row => ({ ...row, cells: row.cells.map((part, i) =>
    i < row.cells.length - 1 ? part.slot === 'time' ? { ...part, entries: part.entries.filter(entry => !/Verb$/.test(kindOf(entry).kind)) } : part : { ...part, entries: part.entries.filter(entry => isComplete({ ...entry, phraseKind: kindOf(entry).kind })) }) }))
  const full = coveringRows([...general, ...finished].filter(row => (row.cells.length <= 5 || row.label === 'Comparing two things') && row.cells.every(part => part.entries.length)))
  const best = Math.max(0, ...layouts.map(layout => layout.used))
  if (full.length) {
    const layout = fullProposal(full, entries, slots, lang, langName)
    if (layout.used > best) {
      if (!basic.length && general.length) layouts[0] = { ...fullProposal(full.slice(0, 1), entries, slots, lang, langName), id: 'quick' }
      if (full.length > 1 || basic.length) layouts.push(layout)
    }
  }
  return layouts.length ? layouts : [proposal('manual', [], entries, lang, langName)]
}
