const subjects = [
  ['je', "j'"], ['tu'], ['il', 'elle', 'on'], ['nous', 'toi et moi', 'moi et toi'], ['vous'], ['ils', 'elles'],
]

const modalForms = {
  pouvoir: 'peux peux peut pouvons pouvez peuvent',
  devoir: 'dois dois doit devons devez doivent',
  vouloir: 'veux veux veut voulons voulez veulent',
  aller: 'vais vas va allons allez vont',
  envie: 'ai as a avons avez ont',
}
const presentForms = {
  jouer: 'joue joues joue jouons jouez jouent',
  parler: 'parle parles parle parlons parlez parlent',
  porter: 'porte portes porte portons portez portent',
  prendre: 'prends prends prend prenons prenez prennent',
  regarder: 'regarde regardes regarde regardons regardez regardent',
  acheter: 'achete achetes achete achetons achetez achetent',
  venir: 'viens viens vient venons venez viennent',
  sortir: 'sors sors sort sortons sortez sortent',
  lever: 'leve leves leve levons levez levent',
  appeler: "s'appelle - s'appelle - - s'appellent",
}
const formAt = (forms, person) => forms.split(' ')[person]
const reflexives = ['me', 'te', 'se', 'nous', 'vous', 'se']
const possessives = [/\b(?:ma|mon|mes) /, /\b(?:ta|ton|tes) /, /\b(?:sa|son|ses) /,
  /\b(?:notre|nos) /, /\b(?:votre|vos) /, /\b(?:leur|leurs) /]
const objectArticle = /^(?:(?:un|une|des|du|le|la|les|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs|de) |l'|d')/
const destination = /^(?:a |au |aux |en |chez |dans )/
const departure = /^(?:de (?:la |chez )|de l'|du |des |d')/
const country = [
  ["d'", /^(?:allemagne|angleterre|ecosse|espagne|inde|irlande|italie|autriche|islande|iran|irak|israel|algerie|egypte|australie|ukraine|estonie|afrique du sud)$/],
  ['de', /^(?:belgique|france|chine|suisse|grece|russie|pologne|suede|norvege|finlande|turquie|tunisie|coree|cuba)$/],
  ['du', /^(?:canada|japon|maroc|portugal|bresil|mexique|senegal|royaume[- ]uni)$/],
  ['des', /^(?:etats[- ]unis|pays[- ]bas|philippines|emirats arabes unis)$/],
]
const media = /\b(?:films?|tele(?:vision)?|emissions?|documentaires?|videos?|series?|foot|matchs?|dessins? animes?|meteo|infos?|actualites|journal)\b/
const food = /\b(?:glace|salade|viande|chocolat(?! chaud)|poisson|poulet|bonbons?|legumes?|frites|pates|viennoiseries|fruits?|pain|riz|sandwich|gateau|fromage|crepes?|pizza|soupe|nourriture)\b/
const drink = /\b(?:eau|orangina|biere|limonade|cafe|chocolat chaud|jus|lait|the|vin|boissons?|soda|coca)\b/
const transport = /^(?:(?:le|un) (?:bus|train|taxi|metro|tram|car|vol|bateau)|l'avion)$/
const personNoun = /^(?:m(?:on|a|es)|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs|un|une) (?:meilleurs? |meilleures? )?(?:amis?|amies?|peres?|meres?|freres?|soeurs?|cousins?|cousines?|grands?-parents|grands?-(?:peres?|meres?)|oncles?|tantes?|parents?|garcons?|filles?)\b/
const clock = /^(?:midi|minuit|\p{L}+ heures?)(?:$| )/u
const futureTime = /^(?:demain|d'ici |ce (?:soir|week-?end)|cet apres-midi)|\bprochain(?:e)?s?\b/
const flexibleTime = /^(?:aujourd'hui|ce matin|ce soir|ce week-?end|cet apres-midi)$/
const weekday = /^(?:le (?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)|d'habitude|pendant|la semaine)\b/
const pastTime = /^(?:hier|avant-hier|il y a )|\b(?:dernier(?:e)?s?|passe(?:e)?s?)\b/

function personOf(fr) {
  const explicit = subjects.findIndex(forms => forms.includes(fr))
  if (explicit !== -1) return explicit
  if (!personNoun.test(fr)) return -1
  return /^(?:mes|tes|ses|nos|vos|leurs) /.test(fr) ? 5 : 2
}

export function frenchModal(fr) {
  const match = /^(je|j|tu|il|elle|on|nous|vous|ils|elles)(?: (ne) | (n')| |('))([a-z]+)(?: (pas|jamais|plus))?(?: (envie d(?:e|')))?$/.exec(fr)
  if (!match) return null
  const [, rawSubject, ne, elidedNe, elidedSubject, verb, negation, envie] = match
  if (Boolean(ne || elidedNe) !== Boolean(negation) || Boolean(elidedSubject) !== (rawSubject === 'j')) return null
  const subject = rawSubject === 'j' ? 'je' : rawSubject
  const person = personOf(subject)
  const family = Object.keys(modalForms).find(name => Boolean(envie) === (name === 'envie') && formAt(modalForms[name], person) === verb)
  return family ? { family, person, subject, negative: Boolean(negation) } : null
}

const futureEnglish = { je: 'I am', tu: 'you are', il: 'he is', elle: 'she is', on: 'one is',
  nous: 'we are', vous: 'you are', ils: 'they are', elles: 'they are' }

export function optionalFrenchFuture(entry, classify) {
  const match = /^(je|tu|il|elle|on|nous|vous|ils|elles) \((?:ne|n')\) (vais|vas|va|allons|allez|vont) \(pas\)$/.exec(entry.fr)
  if (!match) return null
  const [, subject, verb] = match
  const positive = subject + ' ' + verb
  const negative = subject + (/^[aeiou]/.test(verb) ? " n'" : ' ne ') + verb + ' pas'
  return [positive, negative].filter(value => frenchModal(value)).map((target, index) =>
    classify(target.replace("n'", 'n’'), futureEnglish[subject] + (index ? ' not' : '') + ' going to', entry.id))
}

const etreAux = /^(.*?)(?: (suis|es|est|sommes|etes|sont))$/
const avoirAux = /^(?:j'ai|tu as|il a|elle a|on a|nous avons|vous avez|ils ont|elles ont|moi et toi avons|toi et moi avons|je n'ai pas|tu n'as pas|il n'a pas|elle n'a pas|on n'a pas|nous n'avons pas|vous n'avez pas|ils n'ont pas|elles n'ont pas)$/
const etreParticiples = ['alle', 'arrive', 'entre', 'monte', 'descendu', 'mort', 'ne', 'parti', 'rentre', 'reste', 'retourne', 'sorti', 'tombe', 'venu', 'passe']
const avoirNeeds = {
  bu: [drink], mange: [food], pris: [drink, food, transport], connu: [personNoun, /^\p{Lu}[\p{L}-]+$/u],
  dit: [/^[«"“]/], ecrit: [/\b(?:lettre|e-?mail|message|carte)\b/], ete: [/^en |^malade$|^surpris$/],
  fait: [/\b(?:natation|sport|velo|promenade|menage|vaisselle|devoirs)\b/], lu: [/\b(?:livre|roman|e-?mail|journal|bandes dessinees?)\b/],
  mis: [/\b(?:uniforme|pantalon|veste|manteau)\b/], vu: [media, personNoun, /^\p{Lu}[\p{L}-]+$/u],
}

function matchesEtre(fr) {
  for (const root of etreParticiples) {
    const suffix = fr.slice(root.length)
    if (fr.startsWith(root) && ['', 'e', 's', 'es'].includes(suffix)) return { root, form: suffix }
  }
  return null
}

export function isFrenchVerbFragment(fr) {
  const aux = etreAux.exec(fr)
  return avoirAux.test(fr) || Boolean(aux && personOf(aux[1]) !== -1)
}

export function frenchParticipleVariants(entry, classify) {
  const parts = /^(\p{L}+)\(e\)\(s\)$/u.exec(entry.target.trim())
  if (!parts || !matchesEtre(entry.fr.replace(/\(e\)\(s\)$/, ''))) return null
  return ['', 'e', 's', 'es'].map(suffix => classify(parts[1] + suffix, entry.english, entry.id))
}

const pick = (slot, entries) => ({ slot, entries })

export function frenchVerbTracks(entries, addBasic, addAdvanced) {
  const all = pattern => entries.filter(entry => pattern.test(entry.fr))
  const allTimes = entries.filter(entry => entry.kind === 'time')
  const timeFor = (tense, modal = false) => allTimes.filter(entry => {
    if (tense === 'past') return pastTime.test(entry.fr) || entry.fr === 'ce matin'
    if (tense === 'future') return futureTime.test(entry.fr) || flexibleTime.test(entry.fr)
    return modal ? !pastTime.test(entry.fr) && (flexibleTime.test(entry.fr) || futureTime.test(entry.fr) || weekday.test(entry.fr)) :
      entry.tense === 'present' && !futureTime.test(entry.fr)
  })
  const hours = entries.filter(entry => clock.test(entry.fr) && /^(?:\d{1,2}\s*[:.]|\b(?:noon|midnight|one o'clock|[a-z]+ o'clock)\b)/.test(entry.en))
  const clockLead = all(/^(?:a|vers)$/)
  const clockParts = hours.length && clockLead.length ? [pick('clockLink', clockLead), pick('clockHour', hours)] : []
  const originPlaces = entries.filter(entry => departure.test(entry.fr) && (/^(?:of|from|out of|off) /.test(entry.en) ||
    /\b(?:ecole|cinema|college|hopital|usine|banque|fete|atelier|piscine)\b/.test(entry.fr)))
  const locations = entries.filter(entry => destination.test(entry.fr) && entry.kind === 'detail')
  const nameChoices = entries.filter(entry => /^\p{Lu}[\p{L}-]+$/u.test(entry.target) && (entry.fr === entry.en || /^name\b/.test(entry.en)))
    .filter(entry => !country.some(([, matcher]) => matcher.test(entry.fr)) && !/^(?:facebook|spotify|netflix|tiktok|noel|paques)$/.test(entry.fr))

  const complements = {
    jouer: entries.filter(entry => /^(?:au|aux) /.test(entry.fr) || /^a la playstation$|^(?:de |d'|du |des ).*(?:guitare|piano|violon|instrument)/.test(entry.fr)),
    parler: all(/^(?:allemand|anglais|arabe|chinois|espagnol|francais|grec|italien|hollandais|neerlandais|japonais|portugais|russe|gallois|catalan|polonais|turc)$/),
    porter: entries.filter(entry => objectArticle.test(entry.fr) && /\b(?:chapeau|jean|pantalon|pull|t-shirt|uniforme|casquette|robe|jupe|chemise|veste|baskets|short|chaussures|chaussettes)\b/.test(entry.fr)),
    prendre: entries.filter(entry => (objectArticle.test(entry.fr) && (food.test(entry.fr) || drink.test(entry.fr))) || transport.test(entry.fr)),
    regarder: entries.filter(entry => objectArticle.test(entry.fr) && media.test(entry.fr)),
    acheter: entries.filter(entry => objectArticle.test(entry.fr) && /\b(?:ballon|cadeau|jean|portable|tablette|sac|velo|casquette|robe|nourriture|baskets|bonbons|boissons|boucles|chaussures|jeux|vetements|livre|stylos|crayons|billet|pain)\b/.test(entry.fr)),
    appeler: nameChoices,
  }

  for (const [family, forms] of Object.entries(presentForms)) {
    for (const [person, subjectForms] of subjects.entries()) {
      const verbs = entries.filter(entry => entry.fr === formAt(forms, person) &&
        (family === 'appeler' ? person === 2 || person === 5 : true))
      const topic = entries.filter(entry => subjectForms.includes(entry.fr) ||
        ((person === 2 || person === 5) && personOf(entry.fr) === person && personNoun.test(entry.fr)))
        .filter(entry => family !== 'acheter' || entry.fr !== 'je')
        .filter(entry => family === 'acheter' || entry.fr !== "j'")
      if (!topic.length || !verbs.length) continue
      const head = [pick('time', timeFor('present')), pick('subject', topic)]
      if (family === 'lever') {
        const clitics = entries.filter(entry => reflexives[person] === entry.fr &&
          (entry.fr !== 'nous' && entry.fr !== 'vous' || /selves|^yourself$/.test(entry.en)))
        if (clitics.length) addBasic('Getting up', [...head, pick('reflexive', clitics), pick('verb', verbs), ...clockParts])
        continue
      }
      if (family === 'venir') {
        for (const [preposition, matcher] of country) {
          const linker = entries.filter(entry => entry.fr === preposition && /^\bfrom\b/.test(entry.en))
          const places = entries.filter(entry => matcher.test(entry.fr))
          if (linker.length && places.length) addBasic('Where I come from', [
            ...head, pick('verb', verbs), pick('originLink', linker), pick('country', places),
          ])
        }
        continue
      }
      if (family === 'sortir') {
        if (originPlaces.length || clockParts.length) addBasic('Leaving a place', [
          ...head, pick('verb', verbs), pick('detail', originPlaces), ...clockParts,
        ])
        continue
      }
      if (complements[family]?.length) addBasic({
        jouer: 'Playing games and instruments', parler: 'Speaking languages', porter: 'Wearing clothes',
        prendre: 'Having food, a drink or transport', regarder: 'Watching programmes',
        acheter: 'Buying things', appeler: 'Family names',
      }[family], [...head, pick('verb', verbs), pick('object', complements[family])])
    }
  }

  const goingOut = all(/^(?:je sors|tu sors|il sort|elle sort|on sort|nous sortons|vous sortez|ils sortent|elles sortent)$/)
  if (goingOut.length && (originPlaces.length || clockParts.length)) {
    const core = [pick('time', timeFor('present')), pick('verb', goingOut), pick('detail', originPlaces)]
    if (!clockParts.length) addBasic('Leaving a place', core)
    else {
      addBasic('Leaving a place and giving the time', [...core, ...clockParts])
      const minuteTerms = entries.filter(entry => /^(?:cinq|dix|quinze|vingt|vingt-cinq|trente-cinq|et quart|et demie)$/.test(entry.fr) &&
        (/^\d+$/.test(entry.en) || /quarter|half/.test(entry.en)))
      const minus = all(/^moins$/).filter(entry => /minus|to/.test(entry.en))
      const before = [...minuteTerms.filter(entry => /^(?:cinq|dix|vingt|vingt-cinq)$/.test(entry.fr)), ...all(/^le quart$/)]
      const whole = hours.filter(entry => /^(?:midi|minuit|\p{L}+(?:[- ]\p{L}+)* heures?)$/u.test(entry.fr))
      if (whole.length && minuteTerms.length) addAdvanced('Minutes after the hour', [
        ...core, pick('clockLink', clockLead), pick('clockHour', whole), pick('clockMinutes', minuteTerms),
      ])
      if (whole.length && minus.length && before.length) addAdvanced('Minutes before the hour', [
        ...core, pick('clockLink', clockLead), pick('clockHour', whole), pick('clockRelation', minus), pick('clockMinutes', before),
      ])
    }
  }

  const modals = entries.map(entry => ({ entry, grammar: frenchModal(entry.fr) })).filter(item => item.grammar)
  const activities = entries.filter(entry => entry.kind === 'infinitive' && !entry.need)
  // First match person-dependent reflexives and possessives, then share fully interchangeable activities.
  const personalActivity = entry => possessives.findIndex(pattern => pattern.test(entry.fr))
  const safeActivities = activities.filter(entry => personalActivity(entry) === -1 && !/^(?:me|te|se|nous|vous) |\b(?:m'|t'|s')/.test(entry.fr))
  for (const [family, negative] of Object.keys(modalForms).flatMap(family => [[family, false], [family, true]])) {
    const leads = modals.filter(item => item.grammar.family === family && item.grammar.negative === negative)
    if (!leads.length) continue
    const opener = pick('time', timeFor(family === 'aller' ? 'future' : 'present', true))
    const label = { pouvoir: 'Ability', devoir: 'Obligation', vouloir: 'Wishes', aller: 'Near future', envie: 'Feeling like doing something' }[family] +
      (negative ? ' with negation' : '')
    if (safeActivities.length) addBasic(label, [opener, pick('verb', leads.map(item => item.entry)), pick('infinitive', safeActivities)])
    for (const [person, group] of Map.groupBy(leads, item => item.grammar.person)) {
      const actions = activities.filter(entry => personalActivity(entry) === person ||
        new RegExp('^' + reflexives[person] + ' ').test(entry.fr) || person < 3 && entry.fr.startsWith(reflexives[person][0] + "'"))
      if (actions.length) addBasic(label + ' with matching pronouns', [
        opener, pick('verb', group.map(item => item.entry)), pick('infinitive', actions),
      ])
    }
  }

  const because = all(/^parce qu(?:e|')$|^mais$/)
  const canNot = modals.filter(item => item.grammar.family === 'pouvoir' && item.grammar.negative)
  const must = modals.filter(item => item.grammar.family === 'devoir' && !item.grammar.negative)
  const chores = /^(?:faire (?:la |les |m(?:on|es) |tes |ses |nos |vos |leurs )|ranger |arroser |debarrasser |mettre |passer l'aspirateur|promener |sortir la poubelle|tondre )/
  const plans = safeActivities.filter(entry => !chores.test(entry.fr))
  const jointPlans = plans.filter(entry => /^(?:aller|jouer|sortir|regarder|parler|faire) /.test(entry.fr) && !/\bavec\b/.test(entry.fr))
  const selfCompanions = { je: /^avec moi$/, tu: /^avec toi$/, il: /^avec lui$/, elle: /^avec elle$/,
    nous: /^avec (?:moi|nous)$/, vous: /^avec (?:toi|vous)$/, ils: /^avec eux$/, elles: /^avec elles$/ }
  if (jointPlans.length) for (const modal of modals.filter(item => item.grammar.family === 'pouvoir' && !item.grammar.negative)) {
    const companions = all(/^avec (?:moi|toi|lui|elle|nous|vous|eux|elles)$/)
      .filter(entry => !selfCompanions[modal.grammar.subject]?.test(entry.fr))
    if (companions.length) addAdvanced('Doing something with someone', [
      pick('time', timeFor('present', true)), pick('verb', [modal.entry]), pick('infinitive', jointPlans), pick('detail', companions),
    ])
  }
  if (because.length && plans.length) for (const lead of canNot) {
    const duties = must.filter(item => item.grammar.subject === lead.grammar.subject)
    const work = activities.filter(entry => chores.test(entry.fr) && [-1, lead.grammar.person].includes(personalActivity(entry)))
    if (duties.length && work.length) addAdvanced('Plans and obligations', [
      pick('time', timeFor('present', true)), pick('verb', [lead.entry]), pick('infinitive', plans), pick('link', because),
      pick('evaluation', duties.map(item => item.entry)), pick('followUp', work),
    ])
  }

  for (const negative of [false, true]) {
    const auxiliaries = entries.filter(entry => avoirAux.test(entry.fr) && / pas$/.test(entry.fr) === negative)
    if (!auxiliaries.length) continue
    for (const [participle, allowed] of Object.entries(avoirNeeds)) {
      const verbs = entries.filter(entry => entry.fr === participle)
      if (!verbs.length) continue
      const objects = entries.filter(entry => allowed.some(pattern => pattern.test(pattern.unicode ? entry.target : entry.fr)) &&
        !isFrenchVerbFragment(entry.fr) && (objectArticle.test(entry.fr) || !['bu', 'mange', 'pris'].includes(participle)))
        .filter(entry => negative ? !/^(?:un |une |du |des |de la |de l')/.test(entry.fr) : !/^de (?!la |l')|^d'/.test(entry.fr))
      if (objects.length) addBasic('Perfect tense with avoir' + (negative ? ' and negation' : ''), [
        pick('time', timeFor('past')), pick('verb', auxiliaries), pick('participle', verbs), pick('object', objects),
      ])
    }
  }

  const etreGroups = { '': [], e: [], s: [], es: [] }
  for (const entry of entries) {
    const aux = etreAux.exec(entry.fr)
    if (!aux) continue
    const person = personOf(aux[1])
    const expected = ['suis', 'es', 'est', 'sommes', 'etes', 'sont'][person]
    if (aux[2] !== expected) continue
    const feminine = aux[1] === 'elle' || aux[1] === 'elles' || /^ma |^mes soeurs\b/.test(aux[1]) || /\((?:f|fem)\)|\bgirls\b/.test(entry.en)
    const masculine = aux[1] === 'il' || aux[1] === 'ils' || /^mon |^mes freres\b/.test(aux[1]) || /\((?:m|masc)\)|\bboys\b/.test(entry.en)
    const plural = person >= 3
    if (!feminine) etreGroups[plural ? 's' : ''].push(entry)
    if (!masculine) etreGroups[plural ? 'es' : 'e'].push(entry)
  }
  for (const [form, auxiliaries] of Object.entries(etreGroups)) {
    if (!auxiliaries.length) continue
    const links = [
      [/^(?:alle|arrive|entre|monte|rentre|retourne)$/, locations],
      [/^(?:descendu|parti|sorti|passe)$/, originPlaces],
      [/^(?:mort|ne|reste|tombe)$/, []],
      [/^venu$/, locations.length ? locations : originPlaces],
    ]
    for (const [group, places] of links) {
      const participles = entries.filter(entry => {
        const verb = matchesEtre(entry.fr)
        return verb?.form === form && group.test(verb.root) && (verb.root !== 'ne' || /^né/i.test(entry.target))
      })
      if (participles.length) addBasic('Perfect tense with être (' + ({ '': 'masculine singular', e: 'feminine singular', s: 'masculine plural', es: 'feminine plural' })[form] + ')', [
        pick('time', timeFor('past')), pick('verb', auxiliaries), pick('participle', participles),
        pick('detail', places), ...(!places.length && !timeFor('past').length ? clockParts : []),
      ])
    }
  }
  if (locations.length) for (const [form, verbs] of Map.groupBy(
    all(/^(?:(?:je suis|tu es|il est|elle est|on est|nous sommes|vous etes|ils sont|elles sont)|(?:mon |ma |mes ).+ (?:est|sont)) alle(?:e|s|es)?$/),
    entry => entry.fr.split(' ').at(-1))) {
    addBasic('Where I went (' + form + ')', [pick('time', timeFor('past')), pick('verb', verbs), pick('detail', locations)])
  }
}
