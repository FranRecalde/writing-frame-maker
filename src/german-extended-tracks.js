const part = (slot, entries) => ({ slot, entries })
const optional = (slot, entries) => entries.length ? [part(slot, entries)] : []
const pastTime = /^(?:gestern|letztes jahr|letzten sommer|vor .+ jahren?|in den (?:sommer|schul)ferien|am (?:ersten|letzten|nachsten) tag|am nachmittag)$/
const travelTime = /^(?:jedes jahr|jeden sommer|in den (?:sommer|schul|weihnachts)ferien|im sommer|normalerweise|manchmal|oft|immer|meistens|heute)$/
const companion = /^(?:allein(?:e)?|mit (?:mein\w*|unser\w*|seiner|ihren) (?:familie|mutter|vater|eltern|freunden?|freundinnen?|bruder|schwester)|mit dem (?:zug|auto|wagen|boot|flugzeug|schiff)|mit der fahre)$/
const destination = /^(?:nach (?!(?:der|dem|den|einer|einem) )[a-z][a-z -]+|in die (?:turkei|stadt|schweiz|usa|kirche)|in den (?:urlaub|park)|ins (?:kino|cafe|hotel)|zum (?:park|strand)|zu (?:einem festival|verwandten|partys)|auf urlaub|an den strand)$/
const accommodation = /^(?:(?:im|in ein(?:em|er)|in der|auf einem) (?:hotel|ferienhaus|ferienwohnung|wohnung|schloss|jugendherberge|campingplatz|zelt)|zu hause)$/
const abilityOrJob = /^(?:arzt(?:in)?|pilot(?:in)?|tierarzt(?:in)?|lehrer(?:in)?|sanger(?:in)?|fussballprofi|journalist(?:in)?|polizist(?:in)?|ingenieur(?:in)?|koch(?:in)?|bademeister(?:in)?|trainer(?:in)?|babysitter(?:in)?|hundeausfuhrer(?:in)?|zeitungsaustrager(?:in)?|krankenschwester|krankenpfleger(?:in)?)$/
const jobContext = /^(?:mit (?:kindern|tieren|menschen)|im (?:freien|ausland|krankenhaus|buro|hotel|restaurant)|in ein(?:er|em) (?:schule|buro|krankenhaus|cafe|restaurant|supermarkt|hotel|firma)|fur eine hilfsorganisation)$/
const nextTime = /^(?:nachstes jahr|nachsten sommer|danach|zuerst|spater|in der zukunft|nach der schule|wenn ich die schule verlasse)$/
const study = /^(?:(?:auf die (?:oberstufe|uni)|zur universitat) gehen|(?:mein )?abitur(?: in .+)? machen|weiterstudieren|einen (?:job|studienplatz) (?:finden|suchen)|um die welt reisen|eine ausbildung machen|weiter zur schule gehen|viel geld verdienen|viele lander sehen|viele reisen machen|im ausland (?:leben|arbeiten|studieren)|fur eine hilfsorganisation arbeiten)$/
const films = /\b(?:\w*filme?|cartoons?|dokumentationen?|gameshows?|musikvideos?|realityshows?|krimis?|nachrichten|serien?|sendungen?|komodien?|seifenopern?|sportsendungen?)$/
const music = /^(?:[\w-]+musik|klassische musik|hip[- ]hop|heavy metal|jazz|rock|rap|pop|r&b)$/
const comment = /^(?:entspannend|billig|bequem|unbequem|teuer|schrecklich|heiss|prima|schon|wunderbar|gruselig|kindisch|blod|brillant|langweilig|lustig|fantastisch|interessant|monoton|originell|melodisch|energiegeladen|dynamisch|nutzlich|anstrengend|einfach|faszinierend|spannend|toll|super|gut|schlecht)$/
const degree = /^(?:total|sehr|ganz|ziemlich|ein bisschen|wirklich|ausserst)$/
const prefs = /^(?:gern|sehr gern|tierisch gern|lieber|am liebsten|nicht gern|gar nicht gern|uberhaupt nicht gern|nie)$/
const normalAux = /^(ich|du|er|sie|es|wir|ihr|man|er\/sie) (habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)$/
const invertedAux = /^(habe|hast|hat|haben|habt|bin|bist|ist|sind|seid) (ich|du|er|sie|es|wir|ihr|man)$/
const being = /^(?:bin|bist|ist|sind|seid)$/
const englishPast = {
  gefahren: 'travelled', geflogen: 'flew', gegangen: 'went', gekommen: 'came', gesegelt: 'sailed', geblieben: 'stayed',
  gefallen: 'fell', heruntergefallen: 'fell down', gegessen: 'ate', gespielt: 'played', gechillt: 'relaxed',
  geschwommen: 'swam', 
}

function subjectGloss(subject, gloss) {
  if (subject === 'sie') return /^she\b/i.test(gloss) ? 'she' : /^you\b/i.test(gloss) ? 'you' : 'they'
  return { ich: 'I', du: 'you', er: 'he', es: 'it', wir: 'we', ihr: 'you', man: 'you', 'er/sie': 'he or she' }[subject]
}

function collectAuxiliaries(entries) {
  const normal = []
  const inverted = []
  const add = (entry, subject, verb, upsideDown) => {
    const gloss = subjectGloss(subject, entry.english)
    const pronoun = subject === 'sie' && /^you\b/i.test(gloss) ? 'Sie' : subject
    const card = { ...entry, english: gloss, family: being.test(verb) ? 'sein' : 'haben' }
    if (!upsideDown) normal.push(card)
    if (subject !== 'er/sie') inverted.push({ ...card, target: verb + ' ' + pronoun })
  }
  for (const entry of entries) {
    const normalMatch = normalAux.exec(entry.de)
    const inverseMatch = invertedAux.exec(entry.de)
    if (normalMatch) add(entry, normalMatch[1], normalMatch[2], false)
    if (inverseMatch) add(entry, inverseMatch[2], inverseMatch[1], true)
  }
  const subjects = entries.filter(entry => /^(?:ich|du|er|sie|er\/sie|es|wir|ihr)$/.test(entry.de))
  const forms = {
    ich: ['habe', 'bin'], du: ['hast', 'bist'], er: ['hat', 'ist'], 'er/sie': ['hat', 'ist'], es: ['hat', 'ist'],
    wir: ['haben', 'sind'], ihr: ['habt', 'seid'],
  }
  for (const subject of subjects) {
    let options = forms[subject.de]
    if (subject.de === 'sie') options = /^she\b/i.test(subject.english) ? ['hat', 'ist'] : ['haben', 'sind']
    for (const verb of entries.filter(entry => options.includes(entry.de))) {
      const subjectText = subject.de === 'sie' && /^you\b/i.test(subject.english) ? 'Sie' : subject.de
      add({ ...subject, target: subjectText + ' ' + verb.target, ids: [...subject.ids, ...verb.ids] }, subject.de, verb.de, false)
    }
  }
  return { normal, inverted }
}

export function addGermanExtendedTracks(entries, add) {
  const find = regex => entries.filter(entry => regex.test(entry.de))
  const adjectives = find(comment)
  const ratings = find(/^(?:und es war|denn es ist|denn es war)$/)
  const glossAfterVerb = values => values.map(entry => ({ ...entry, englishAfterVerb: true }))
  const completeReasons = find(/^(?:weil|obwohl|da) .+/).filter(entry =>
    / (?:ist|sind|war|waren|wird|kann|will|wurde|wurden|mochte|mochten|muss|darf|mache|macht|arbeiten|arbeite|arbeitet|verdient|studiere|studiert|habe|hat|treibe|reise|schreibe|lese|lerne|bekommt|bin|brauche|gibt|verbringt|liebe)$/.test(entry.de))
  const time = find(pastTime)
  const aux = collectAuxiliaries(entries)
  const transport = find(companion)
  const arrival = find(destination)
  const perfect = [
    [/^(?:gefahren|geflogen|gesegelt)$/, 'sein', [optional('context', transport), optional('destination', arrival)], 'Travel in the perfect tense'],
    [/^(?:gegangen|gekommen)$/, 'sein', [optional('destination', arrival)], 'Going places in the perfect tense'],
    [/^geblieben$/, 'sein', [optional('destination', find(accommodation))], 'Where I stayed'],
    [/^(?:gefallen|heruntergefallen)$/, 'sein', [optional('destination', find(/^(?:vom (?:rad|fahrrad)|von der \S+)$/))], 'Movement in the perfect tense'],
    [/^ubernachtet$/, 'haben', [optional('destination', find(accommodation))], 'Where I stayed overnight'],
    [/^gegessen$/, 'haben', [optional('object', find(/^(?:eis|pizza|pommes|salat|bratwurst|hamburger|viel|im restaurant|ein eis)$/))], 'Food in the perfect tense'],
    [/^gespielt$/, 'haben', [optional('object', find(/^(?:fussball|tennis|volleyball|klavier|gitarre|geige|sport|viel|in einer band)$/))], 'Playing in the perfect tense'],
    [/^(?:geschlafen|gechillt)$/, 'haben', [optional('destination', find(accommodation))], 'Resting in the perfect tense'],
    [/^(?:getanzt|gesungen|gechillt|geschlafen|trainiert)$/, 'haben', [optional('detail', find(/^viel$|^den ganzen tag$|^jeden tag$/))], 'Activities in the perfect tense'],
    [/^gesehen$/, 'haben', [optional('object', entries.filter(entry => films.test(entry.de) || /^(?:coole bands|viele lander|viele sehenswurdigkeiten|eine show|die sendung)$/.test(entry.de)))], 'What I saw'],
    [/^gekauft$/, 'haben', [optional('object', find(/^(?:souvenirs?|einen kuli|eine postkarte|ein trikot|schulsachen|neue kleidung)$/))], 'What I bought'],
    [/^gefunden$/, 'haben', [optional('object', find(/^(?:neue freunde|einen job|einen studienplatz)$/))], 'What I found'],
    [/^gewonnen$/, 'haben', [optional('object', find(/^(?:viele preise|einen preis|das spiel|das turnier)$/))], 'What I won'],
    [/^verdient$/, 'haben', [optional('object', find(/^(?:viel geld|\d+ euro)$/))], 'What I earned'],
    [/^gemacht$/, 'haben', [optional('object', find(/^(?:viele reisen|ein picknick|hausaufgaben|eine ausbildung|ein praktikum)$/))], 'What I did'],
    [/^gearbeitet$/, 'haben', [optional('context', find(jobContext))], 'Where I worked'],
    [/^gedauert$/, 'haben', [optional('detail', find(/^(?:\S+ )+(?:stunden?|minuten?)$/))], 'How long the journey took'],
  ]
  for (const [match, family, groups, label] of perfect) {
    const verbs = find(match).map(entry => ({
      ...entry, english: englishPast[entry.de] ?? ({
        gekauft: 'bought', gesehen: 'saw', gefunden: 'found', gewonnen: 'won', verdient: 'earned',
        gemacht: 'did', gearbeitet: 'worked', geschlafen: 'slept', getanzt: 'danced', gesungen: 'sang',
        trainiert: 'trained', gedauert: 'lasted', ubernachtet: 'stayed overnight',
      })[entry.de] ?? entry.english,
      englishVerbFirst: true,
    }))
    if (!verbs.length) continue
    const complements = groups.flat().map(group => part(group.slot, glossAfterVerb(group.entries)))
    if (!complements.length && /^(?:was|what)\b/i.test(label) && !verbs.some(entry => entry.de === 'gewonnen')) continue
    const timed = time.length ? aux.inverted : []
    const ordinary = aux.normal
    for (const [starts, choices] of [[[], ordinary], [[part('time', time)], timed]]) {
      const options = choices.filter(entry => entry.family === family)
      if (!options.length) continue
      const core = [...starts, part('verb', options), ...complements, part('action', verbs)]
      add(label, core)
      if (ratings.length && adjectives.length && core.length <= 4) add(label + ' with an opinion', [
        ...core, part('reason', ratings.map(entry => ({ ...entry, target: entry.target.replace(/^[, ]+/, '') }))),
        part('quality', adjectives),
      ], { stretch: true })
    }
  }

  const presentTravel = find(/^(?:ich fahre|wir fahren|ich reise|wir reisen)$/)
  if (arrival.length) add('Holiday habits and destinations', [
    part('verb', presentTravel), ...optional('detail', find(travelTime)), ...optional('context', transport),
    part('destination', arrival),
  ])
  add('Where I stay on holiday', [
    part('verb', find(/^(?:ich ubernachte|wir ubernachten|ich bleibe|wir bleiben)$/)),
    ...optional('detail', find(prefs)), part('destination', find(accommodation)),
  ])
  const presentAlternatives = [
    [find(/^(?:gehe ich|gehen wir)$/), find(/^(?:zum park|in die stadt|zum strand|ins kino|ins cafe)$/)],
    [find(/^(?:esse ich|essen wir)$/), find(/^(?:eis|pizza|pommes|im restaurant)$/)],
    [find(/^(?:schwimme ich|schwimmen wir)$/), find(/^(?:im meer|im see|im schwimmbad)$/)],
    [find(/^(?:spiele ich|spielen wir)$/), find(/^(?:fussball|tennis|volleyball)$/)],
  ]
  for (const [verbs, values] of presentAlternatives) add('Holiday habits with a time opener', [
    part('time', find(travelTime)), part('verb', verbs), part('object', values),
  ])
  add('Reasons for travelling', [
    part('verb', find(/^(?:ich reise gern|wir reisen gern)$/)),
    part('reason', find(/^um .+ zu \S+$/).map(entry => ({ ...entry, target: entry.target.replace(/^[, ]+/, '') }))),
  ], { stretch: true })

  const likes = find(prefs)
  const musicVerbs = find(/^(?:ich hore|du horst|er hort|sie hort|wir horen|ihr hort|sie horen)$/)
  const genres = find(music)
  add('Music preferences', [part('verb', musicVerbs), part('detail', likes), part('object', genres)])
  add('Music preferences', [part('verb', find(/^(?:ich hore|wir horen) (?:gern|lieber|am liebsten|nie|nicht gern|uberhaupt nicht gern)$/)), part('object', genres)])
  const mediaVerbs = find(/^(?:ich sehe|ich schaue|wir sehen|wir schauen|er sieht|sie sieht)$/)
  const media = entries.filter(entry => films.test(entry.de))
  add('Film and television preferences', [part('verb', mediaVerbs), part('detail', likes), part('object', media)])
  add('Films I want to see', [part('verb', find(/^(?:ich|er|sie|wir) (?:will|wollen|mochte|mochten)$/)),
    part('object', glossAfterVerb(media.filter(entry => /^(?:einen |eine |ein |mehr ).+/.test(entry.de)))),
    part('action', find(/^(?:sehen|anschauen)$/).map(entry => ({ ...entry, englishVerbFirst: true })))])
  const movieOpinion = aux.normal.filter(entry => entry.family === 'haben')
  const found = find(/^gefunden$/).map(entry => ({ ...entry, english: 'found', englishVerbFirst: true }))
  add('Opinions about a film', [part('verb', movieOpinion), part('object', glossAfterVerb(find(/^den film$|^die sendung$/))),
    ...optional('attitude', glossAfterVerb(find(degree))), part('quality', glossAfterVerb(adjectives)), part('ending', found)], { stretch: true })
  const feminineGenres = genres.filter(entry => /musik$/.test(entry.de))
  const musicReasons = find(/^(?:weil|da|obwohl) sie .+ ist$/)
  const musicHeads = find(/^(?:weil|da|obwohl) sie$/)
  const splitReasons = musicHeads.flatMap(head => adjectives.flatMap(adj => find(/^ist$/).map(verb => ({
    ...head, ids: [...head.ids, ...adj.ids, ...verb.ids], target: head.target + ' ' + adj.target + ' ' + verb.target.replace(/\.$/, ''),
    english: [head.english, 'is', adj.english].join(' '),
  }))))
  add('Music preferences with a reason', [part('verb', musicVerbs), part('detail', likes), part('object', feminineGenres),
    part('reason', [...musicReasons, ...splitReasons])], { stretch: true })

  const education = find(study)
  const plans = find(/^(?:werde ich|mochte ich|wurde ich(?: gern)?|werden wir|mochten wir)$/)
  const planTimes = find(nextTime).map(entry => ({ ...entry, commaAfter: /^wenn /.test(entry.de) }))
  const studyCore = [part('time', planTimes), part('verb', plans), part('action', education)]
  add('Education and career plans', studyCore)
  const careerReasons = completeReasons.filter(entry => /(?:job|geld|studier|arbeite|beruf|erfahr|selbststandig|freunde|lieblingsfach|lieblingsfacher|urlaub)/.test(entry.de))
  add('Education and career plans with a reason', [...studyCore, part('reason', careerReasons)], { stretch: true })
  const ambition = find(/^(?:ich|wir|er|sie) (?:mochte|mochten|mochte gar nicht|wurde(?: nicht| nie)?(?: gern)?|wurden(?: nicht| nie)?(?: gern)?|werde(?: vielleicht)?|wird(?: vielleicht)?|werden(?: vielleicht)?|will|wollen)$/)
  const modalForms = { ich: /^(?:mochte|wurde|werde|will)$/, wir: /^(?:mochten|wurden|werden|wollen)$/,
    er: /^(?:mochte|wurde|wird|will)$/, 'er/sie': /^(?:mochte|wurde|wird|will)$/ }
  for (const subject of find(/^(?:ich|wir|er|er\/sie)$/)) {
    for (const verb of find(modalForms[subject.de])) ambition.push({
      ...subject, ids: [...subject.ids, ...verb.ids],
      target: subject.target + ' ' + verb.target,
      english: subject.english + ' ' + verb.english,
    })
  }
  const intention = find(/^(?:ich habe vor|ich hoffe|wir haben vor|wir hoffen|mein traumjob ware)$/)
    .map(entry => ({ ...entry, commaAfterTarget: !/^mein traumjob /.test(entry.de) }))
  const jobs = find(abilityOrJob)
  const workplaces = entries.filter(entry => jobContext.test(entry.de) || /^als /.test(entry.de) && abilityOrJob.test(entry.de.slice(4)))
  for (const [label, verb, context, finish] of [
    ['Dream jobs', ambition, jobs, find(/^werden$/)],
    ['Where I want to work', ambition, workplaces, find(/^arbeiten$/)],
    ['Training for a job', intention, jobs, find(/^zu werden$/)],
    ['Where I hope to work', intention, workplaces, find(/^zu arbeiten$/)],
    ['Activities I would try', ambition, find(/^(?:mit (?:haifischen|haien|krokodilen)|im ausland)$/), find(/^(?:schwimmen|leben|studieren|reisen)$/)],
  ]) {
    const core = [part('verb', verb), part('context', glossAfterVerb(context)), part('action',
      finish.map(entry => ({ ...entry, englishVerbFirst: true })))]
    add(label, core)
    if (careerReasons.length) add(label + ' with a reason', [...core, part('reason', careerReasons)], { stretch: true })
  }
  add('Work and experience', [
    part('verb', find(/^(?:ich arbeite|wir arbeiten|ich arbeite jeden samstag)$/)),
    ...optional('detail', find(/^seit .+$/)), part('context', workplaces),
  ])
  const currentJobs = find(/^(?:ich arbeite|wir arbeiten)$/)
  const asJob = find(/^als$/)
  add('Jobs and workplaces', [part('verb', currentJobs), ...optional('detail', find(/^seit .+$/)),
    part('quantity', asJob), part('object', jobs), ...optional('destination', workplaces)], { stretch: true })
  add('Family relationships', [
    part('verb', find(/^(?:ich verstehe mich (?:meistens |sehr |nicht )?gut mit|ich streite mich (?:nicht oft )?mit|ich komme mit)$/)),
    part('object', find(/^(?:meinem|meiner|meinen) (?:bruder|vater|mutter|schwester|eltern|geschwistern)$/)),
  ])
  addFestivalTracks(find, add, completeReasons)
  addTechnologyTracks(find, add, completeReasons)
  const routine = [
    [/^(?:ich wache|wache ich)$/, /^auf$/],
    [/^(?:ich stehe|stehe ich)$/, /^auf$/],
    [/^(?:ich ziehe mich|ziehe ich mich)$/, /^an$/],
    [/^(?:ich schlafe|schlafe ich)$/, /^ein$/],
  ]
  for (const [verb, ending] of routine) add('Daily routines and separable verbs', [
    part('verb', find(verb).filter(entry => /^ich /.test(entry.de))),
    ...optional('detail', find(/^(?:um \S+ uhr|nach dem abendessen|jeden morgen)$/)),
    part('ending', find(ending).map(entry => ({ ...entry, englishOmit: true }))),
  ])
}

function addFestivalTracks(find, add, reasons) {
  const festivalTime = find(/^(?:zu (?:weihnachten|ostern)|in (?:england|deutschland))$/)
  const birthday = find(/^zu meinem geburtstag$/)
  const birthdayNext = find(/^zu meinem nachsten geburtstag$/)
  const frequency = find(/^(?:normalerweise|jedes jahr|oft|manchmal)$/)
  const visits = find(/^(?:in die kirche|zu verwandten|zu partys|auf urlaub|in den urlaub|nach (?:deutschland|england|hause))$/)
  for (const [verb, objects] of [
    [/^(?:gehen wir|geht man)$/, visits.filter(entry => /^(?:in die kirche|zu )/.test(entry.de))],
    [/^(?:fahren wir|fahrt man)$/, visits],
    [/^(?:kaufen wir|kauft man)$/, find(/^(?:geschenke|ostereier|schokolade)$/)],
  ]) add('Festival habits', [part('time', festivalTime), part('verb', find(verb)), ...optional('detail', frequency), part('object', objects)])
  for (const [places, events, month, description] of [
    [/^in (?:deutschland|england)$/, /^(?:fasching|karneval)$/, /^im februar$/, /^bei dem es umzuge .+ gibt$/],
    [/^in deutschland$/, /^(?:oktoberfest|das oktoberfest)$/, /^im (?:september|oktober)$/, /^bei dem man .+ trinkt$/],
    [/^in (?:deutschland|england)$/, /^den ersten schultag$/, /^im (?:august|september)$/, /^bei dem die kinder .+ bekommen$/],
  ]) {
    const core = [part('time', find(places)), part('verb', find(/^feiert man$/)), ...optional('detail', find(month)), part('object', find(events))]
    add('Festivals and dates', core)
    add('What happens at a festival', [...core, part('ending', find(description).map(entry => ({ ...entry, commaBeforeTarget: true })))], { stretch: true })
  }
  const favourites = [part('verb', find(/^mein lieblingsfest ist$/)),
    part('object', find(/^(?:weihnachten|silvester|der valentinstag|ostern|halloween|das oktoberfest|karneval|fasching)$/))]
  add('Favourite festivals', favourites)
  add('Favourite festivals with a reason', [...favourites, part('reason', reasons.filter(entry =>
    /^(?:weil|da) (?:das essen|die atmosphare|man viele geschenke|ich so romantisch|die religion)/.test(entry.de)))], { stretch: true })
  const plans = [
    [find(/^gehe ich$/), find(/^(?:ins kino|einkaufen|in die stadt|zum park)$/), find(/^gehen$/)],
    [find(/^mache ich$/), find(/^(?:eine (?:grill)?party|einen ausflug(?: nach .+)?)$/), find(/^machen$/)],
  ]
  const birthdayReasons = reasons.filter(entry => /^weil (?:mein geburtstag .+ ist|ich .+ liebe)$/.test(entry.de) && !/\.{2,}|_{2,}/.test(entry.de))
  for (const [present, items, action] of plans) {
    const habits = [part('time', birthday), part('verb', present), ...optional('detail', frequency), part('object', items)]
    add('Birthday habits', habits)
    add('Birthday habits with a reason', [...habits, part('reason', birthdayReasons)], { stretch: true })
    add('Next birthday plans', [part('time', birthdayNext), part('verb', find(/^werde ich$/)), part('object', items), part('action', action)])
  }
}

function addTechnologyTracks(find, add, reasons) {
  const devices = find(/^(?:mein handy|den computer|meinen computer|meinen laptop|mein tablet|das internet|soziale medien|tiktok|instagram|snapchat|whatsapp)$/)
  const onlineReasons = reasons.filter(entry => /\b(?:online|netz|fotos|informationen|daten|kontakt|cybermobbing|unbekannte menschen)\b/.test(entry.de))
  const concerns = /^weil (?:die daten|cybermobbing|es viele unbekannte menschen)\b/
  const digital = [part('verb', find(/^(?:ich|wir) (?:benutze|benutzen|nutze|nutzen)$/)),
    ...optional('detail', find(/^(?:oft|jeden tag|selten|nie|regelmassig|meistens)$/)), part('object', devices)]
  add('Digital habits', digital)
  add('Digital habits and reasons', [...digital, part('reason', onlineReasons)], { stretch: true })

  const reporting = find(/^und ich (?:meine|finde|glaube|denke|muss sagen)$/)
  const dative = find(/^(?:sozialen medien|tiktok|instagram|snapchat|whatsapp|meinem handy|dem internet)$/)
  const negativeClaim = /^dass (?:es gefahrlich ist|es eine zeitverschwendung ist|die daten nicht sicher sind)$/
  const positiveClaim = /^dass es (?:nutzlich|lustig|notig|praktisch|wichtig|hilfreich) ist$/
  for (const [label, lead, claims, supports] of [
    ['Advantages of technology', /^ein vorteil von$/, find(positiveClaim), onlineReasons.filter(entry => !concerns.test(entry.de))],
    ['Disadvantages of technology', /^ein nachteil von$/, find(negativeClaim), onlineReasons.filter(entry => concerns.test(entry.de))],
  ]) {
    const core = [part('verb', find(lead)), part('object', dative), part('attitude', find(/^ist$/)), part('reason', claims)]
    add(label, core)
    add(label + ' with a supporting reason', [...core, part('followupReason', supports)], { stretch: true })
    add(label + ' in a personal opinion', [...digital, part('attitude', reporting), part('reason', claims),
      ...optional('followupReason', supports)], { stretch: true })
  }
  add('Why my phone matters', [part('verb', find(/^(?:ein handy ist fur mich|ich finde mein handy)$/)),
    part('quality', find(/^(?:wichtig|nutzlich)$/)),
    part('ending', reasons.filter(entry => /^weil ich .+ (?:kann|bin)$/.test(entry.de)))], { stretch: true })

  const rules = find(/^(?:man muss|man soll)$/)
  add('Online safety habits', [part('verb', rules), ...optional('detail', find(/^immer$/)),
    part('action', find(/^(?:ein sicheres passwort haben|mit unbekannten menschen aufpassen)$/))])
  add('What to avoid online', [part('verb', find(/^(?:man soll|man darf)$/)), part('quantity', find(/^keine$/)),
    part('action', find(/^(?:privaten fotos hochladen|adresse angeben|unbekannten menschen treffen)$/))])

  const tomorrow = [part('verb', find(/^morgen(?:, .+,)? werde ich$/)),
    part('action', find(/^(?:soziale medien benutzen|neue fotos hochladen|bei spotify neue musik horen|online einkaufen)$/))]
  add('Technology plans', tomorrow)
  add('Technology plans with a reason', [...tomorrow, part('reason', reasons.filter(entry =>
    /^weil (?:es grossen spass macht|das immer entspannend ist|ich neue kleider brauche)$/.test(entry.de)))], { stretch: true })
  const yesterday = [part('verb', find(/^gestern habe ich$/)),
    part('action', find(/^(?:soziale medien benutzt|neue fotos hochgeladen|bei spotify neue musik gehort|online eingekauft)$/)
      .map(entry => ({ ...entry, target: entry.target.replace(/,$/, ''), english: entry.english.replace(/,$/, '') })))]
  add('Technology in the past', yesterday)
  add('Technology in the past with an opinion', [...yesterday, part('reason',
    find(/^und (?:es hat grossen spass gemacht|es war sehr entspannend|viele schone kleider gefunden)$/))], { stretch: true })
}
