import { withFullFrame } from './full-frame.js'
import { frenchFullSlots, frenchStructureRows } from './french-structures.js'
import { infer, makeCard, slug } from './model.js'
import { frenchModal, frenchParticipleVariants, frenchVerbTracks, isFrenchVerbFragment, optionalFrenchFuture } from './french-verb-tracks.js'

const key = text => slug(text).replaceAll('œ', 'oe').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.,…]+$/, '').trim()
const slots = {
  time: ['Time or condition', 'time-phrase'],
  opinion: ['Opinion starter', 'opinion-verb'],
  speaker: ['Who is speaking', 'noun-phrase'],
  report: ['Reporting verb', 'subject-verb'],
  subject: ['Person or subject', 'noun-phrase'],
  reflexive: ['Reflexive pronoun', 'custom'],
  verb: ['Verb or action', 'subject-verb'],
  participle: ['Past participle', 'subject-verb'],
  originLink: ['Origin preposition', 'prep-phrase'],
  country: ['Country', 'noun-phrase'],
  location: ['Place or destination', 'prep-phrase'],
  infinitive: ['Infinitive activity', 'infinitive'],
  quantity: ['Quantity', 'intensifier'],
  determiner: ['Determiner', 'custom'],
  object: ['Person, place or thing', 'noun-phrase'],
  settlement: ['Type of place', 'noun-phrase'],
  ageLink: ['Addition', 'connective'],
  ageVerb: ['Age verb', 'subject-verb'],
  number: ['Number', 'custom'],
  unit: ['Years', 'noun-phrase'],
  month: ['Month', 'time-phrase'],
  familyLink: ['Living with', 'subject-verb'],
  companion: ['Who with', 'noun-phrase'],
  detail: ['Who or where', 'prep-phrase'],
  clockLink: ['Time link', 'prep-phrase'],
  clockHour: ['Hour', 'time-phrase'],
  clockRelation: ['Time direction', 'custom'],
  clockMinutes: ['Minutes', 'time-phrase'],
  purposeLink: ['Purpose link', 'connective'],
  purpose: ['Purpose activity', 'infinitive'],
  endTime: ['When', 'time-phrase'],
  degree: ['Intensifier or comparison', 'intensifier'],
  adjective: ['Description', 'adjective'],
  than: ['Comparison link', 'connective'],
  second: ['Person or thing compared', 'noun-phrase'],
  link: ['Reason or contrast link', 'connective'],
  commentStarter: ['Comment starter', 'opinion-verb'],
  secondFeature: ['Second feature', 'noun-phrase'],
  secondColour: ['Second feature description', 'adjective'],
  evaluation: ['Reason or comment', 'reason-clause'],
  evaluationDegree: ['Strength of comment', 'intensifier'],
  quality: ['Description in the comment', 'adjective'],
  de: ['Infinitive link', 'connective'],
  followUp: ['Follow-up activity', 'infinitive'],
  sentence: ['Complete sentences', 'custom'],
}

const choice = (slot, entries) => ({ slot, entries })
const pronoun = /^(?:(?:je|tu|il|elle|on|nous|vous|ils|elles|ca|cela|ce) |(?:j|c)')/
const reason = /^(?:parce qu(?:e\b|')|puisqu(?:e\b|')|vu qu(?:e\b|')|etant donne qu(?:e\b|')|car\b)/
const connector = /^(?:et|mais|cependant|pourtant|par contre|en revanche)$/
const festival = /^(?:(?:le |la |l')?(?:noel|paques|mardi gras|chandeleur|epiphanie|fete nationale|poisson d'avril|halloween|toussaint)|le jour de l'an|la saint-valentin)$/
const vowel = /^[aeiouy]/i
const timeStart = /^(?:hier|avant-hier|demain|bientot|aujourd'hui|d'habitude|en general|normalement|souvent|parfois|toujours|maintenant|recemment|pendant|apres l'ecole|avant les cours|a la recreation|a l'avenir|a \w+ heures?|en (?:ete|hiver|automne)|(?:le|la|les|l'|ce|cet|cette) ?(?:matin|soir|week-?end|semaine|annee|an|ete|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b|il y a \S+ (?:ans?|mois|semaines?|jours?)\b|quand j'ai du temps libre|une fois par|tout le temps|tous les)/
const opinion = /^(?:a mon avis|selon moi|pour moi|je (?:pense|trouve|crois|dirais|dois avouer|suis d'avis) qu(?:e|')|il (?:me semble|est de mon avis) qu(?:e|'))$/
const cannotUseIndicative = /^(?:je ne (?:pense|crois) pas qu(?:e|')|il faut qu(?:e|'))$/
const degree = /^(?:tres|assez|vraiment|un peu|trop|plutot|particulierement|totalement|carrement|surtout|evidemment|extremement)$/
const comparison = /^(?:(?:beaucoup|un peu|bien) )?(?:plus|moins)$|^aussi$/
const music = /^(?:la musique(?: (?:classique|pop|rock|reggae|jazz|electronique|rap))?|(?:le|du) (?:jazz|rap|reggae|rock|r&b|hip[- ]hop|metal|blues|pop)|(?:des|d'|beaucoup d') ?artistes? differents?)$/
const musicVerbs = {
  present: /^(?:j'ecoute|je n'ecoute pas|j'aime (?:beaucoup )?ecouter|je n'aime pas(?: du tout)? ecouter|j'adore ecouter|je prefere ecouter|(?:tu ecoutes|(?:il|elle|on) ecoute|nous ecoutons|vous ecoutez|(?:ils|elles) ecoutent))$/,
  past: /^(?:j'ai|tu as|(?:il|elle|on) a|nous avons|vous avez|(?:ils|elles) ont) ecoute$/,
  imperfect: /^(?:j'ecoutais|tu ecoutais|(?:il|elle|on) ecoutait|nous ecoutions|vous ecoutiez|(?:ils|elles) ecoutaient)$/,
  future: /^(?:j'ecouterai|tu ecouteras|(?:il|elle|on) ecoutera|nous ecouterons|vous ecouterez|(?:ils|elles) ecouteront|(?:je vais|tu vas|(?:il|elle|on) va|nous allons|vous allez|(?:ils|elles) vont) ecouter)$/,
  conditional: /^(?:j'ecouterais|j'aimerais ecouter|tu ecouterais|(?:il|elle|on) ecouterait|nous ecouterions|vous ecouteriez|(?:ils|elles) ecouteraient)$/,
}
const schoolSubject = /^(?:(?:le |la |les |l')?(?:francais|theatre|geographie|technologie|anglais|eps|histoire|informatique|arts? plastiques|sciences|maths|musique|physique|chimie|espagnol|allemand|biologie))$/
const schoolAction = /^(?:je quitte la maison|j'arrive au college|je retrouve mes copains|je mange a la cantine|je chante dans la chorale|je joue dehors|on recommence les cours|je rentre a la maison)$/
const townFeature = /^(?:(?:un|une|des|le|la|les) |l')?(?:colleges?|centres? de loisirs|chateaux?|stades?|marches?|patinoires?|eglises?|piscines?|magasins?|musees?|cinemas?|parcs?|gares?|banques?|hopitaux?|hopital|cafes?|restaurants?|bibliotheques?)$/
const family = /^(?:m[oa]n? |mes )?(?:mere|pere|parents?|freres?(?: et soeurs)?|soeurs?|grands-parents|grand-mere|grand-pere|famille|oncles?|tantes?|cousins?|cousines?)$/
const garments = /\b(?:t-shirts?|maillots?|pantalons?|shorts?|uniformes?|jupes?|chemises?|vestes?|cravates?|baskets?|chaussures?|chaussettes?|robes?|pulls?|sweats?|manteaux?|jeans?|chapeaux?|costumes?)\b/
const classroom = /^(?:(?:un|une|des|le|la|les|mon|ma|mes) )?(?:nouve(?:au|lle) )?(?:crayons?|stylos?|regles?|gommes?|cahiers?|dictionnaires?|choses|portes?|fenetres?|livres?)$/
const classroomBareGroup = { crayon: 'm', stylo: 'm', cahier: 'm', dictionnaire: 'm', livre: 'm', regle: 'f', gomme: 'f', porte: 'f', fenetre: 'f', choses: 'fp' }
const months = /^(?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)$/
const colours = [
  [/^(?:marron|orange|noisette)$/, ['m', 'f', 'mp', 'fp']],
  [/^(?:rouge|jaune|rose)$/, ['m', 'f']],
  [/^(?:rouges|jaunes|roses)$/, ['mp', 'fp']],
  [/^gris$/, ['m', 'mp']],
  [/^(?:bleu|vert|noir|violet|brun|blond|chatain|fort|muscle|bruyant|demode)$/, ['m']],
  [/^(?:bleue|verte|noire|violette|brune|blonde|chataine|forte|musclee|bruyante|demodee|grise|foncee|vive)$/, ['f']],
  [/^(?:bleus|verts|noirs|violets|bruns|blonds|chatains|longs|courts|mi-longs|frises|raides|boucles|roux)$/, ['mp']],
  [/^(?:bleues|vertes|noires|violettes|brunes|blondes|chataines|grises)$/, ['fp']],
]
const adjectiveGloss = /^(?:good|bad|fine|fun|funny|boring|interesting|exciting|fascinating|frightening|scary|memorable|hilarious|relaxing|modern|traditional|expensive|cheap|free|difficult|easy|important|urgent|essential|practical|recommended|suggested|useful|necessary|healthy|creative|friendly|nice|kind|clever|impatient|patient|polite|sporty|energetic|generous|lazy|tall|small|big|beautiful|handsome|gifted|intelligent|hardworking|hard-working|mixed|incredible|unforgettable|great|brilliant|rubbish|exhausting|dangerous|different|annoying|quiet|noisy|calm|sociable|shy|chatty|talkative|serious|strict|supportive|good looking|good-looking|red|green|blue|long|short)$/
const invariant = /^(?:aimable|sympathique|drole|calme|timide|sociable|moderne|mixte|facile|difficile|utile|pratique|necessaire|responsable|bizarre|chouette|formidable|memorable|magnifique|triste|severe|dynamique|inoubliable)$/
const masculine = /^(?:beau|bon|nul|gentil|sportif|heureux|paresseux|genereux|beaucoup|bien|grand|petit|vieux|nouveau|cher|ennuyeux|fou|rigolo|marrant|sain|long|court|blanc|doux|roux|frais|favori|grec|public|actif|faux|dangereux|delicieux|serieux|curieux|jaloux|talentueux|nerveux|ennuyant|inquiet|content|intelligent|interessant|passionnant|amusant|effrayant|captivant|fascinant|relaxant|doue|poli|impatient|fatigant|epuisant|creatif|important|essentiel|urgent|primordial|recommande|suggere|different|reussi|fini|joli|inoubliable|accueillant)$/
const feminine = /^(?:belle|bonne|nulle|gentille|sportive|heureuse|paresseuse|genereuse|grande|petite|vieille|nouvelle|chere|ennuyeuse|folle|rigolote|marrante|saine|longue|courte|blanche|douce|rousse|fraiche|favorite|grecque|publique|active|fausse|dangereuse|delicieuse|serieuse|curieuse|jalouse|talentueuse|nerveuse|inquiete|contente|intelligente|interessante|passionnante|amusante|effrayante|captivante|fascinante|relaxante|douee|polie|impatiente|fatigante|epuisante|creative|importante|essentielle|urgente|primordiale|recommandee|suggeree|differente|reussie|finie|jolie|accueillante)$/
export const agreementForms = text => {
  if (/^(?:bien|super|sympa)$/.test(text)) return ['m', 'f', 'mp', 'fp']
  const colour = colours.find(([pattern]) => pattern.test(text))
  if (colour) return colour[1]
  if (/^(?:mince|confortable|horrible|moche|egoiste|desagreable)$/.test(text)) return ['m', 'f']
  if (text === 'gros') return ['m', 'mp']
  if (text === 'grosse') return ['f']
  if (/^(?:beaux|nouveaux|geniaux)$/.test(text)) return ['mp']
  if (text.endsWith('s')) return agreementForms(text.slice(0, -1)).filter(form => form.length === 1).map(form => form + 'p')
  if (invariant.test(text) || /(?:able|ible|ique|aire)$/.test(text)) return ['m', 'f']
  if (feminine.test(text) || /(?:euse|eure|ive|ienne|eille|ante|ente|ee)$/.test(text)) return ['f']
  if (masculine.test(text) || /(?:ant|ent|if|eux|ien|ard|i)$/.test(text)) return /eux$/.test(text) ? ['m', 'mp'] : ['m']
  return []
}

function tense(fr, en) {
  if (/\b(?:would have|had had|had been)\b/.test(en) || /^(?:si )?(?:j'aurais|on aurait|ca aurait|j'avais eu)\b/.test(fr)) return 'past conditional'
  if (/\bwould\b/.test(en) || /^(?:si )?(?:j'aimerais|je voudrais|je prefererais|ce serait|j'avais)\b/.test(fr)) return 'conditional'
  if (/\b(?:will|going to|intend to|plan to|tomorrow|tonight|next (?:week|month|year|summer|weekend))\b/.test(en) ||
      /^(?:(?:je vais|on va|nous allons|j'ai l'intention de|ce sera|demain|ce soir)\b)|\bprochain(?:e)?s?\b/.test(fr)) return 'future'
  if (/^(?:hier|avant-hier|il y a \S+ (?:ans?|mois|semaines?|jours?))\b|\b(?:dernier(?:e)?s?|passe(?:e)?s?)\b/.test(fr) ||
      /^(?:j'ai |on a |nous avons |je (?:me suis|suis alle|suis reste)|nous sommes alles|on est alles|c'etait|et c'etait|mais c'etait)/.test(fr) ||
      /\b(?:yesterday|ago|last (?:year|month|week|weekend|night|summer)|was|were|used to|went|spent|watched)\b/.test(en)) return 'past'
  return 'present'
}

export function nounGroup(fr, en) {
  if (/^(?:les|des|mes) (?:baskets|chaussures|chaussettes|jupes|chemises|vestes|cravates|robes|portes|fenetres)\b/.test(fr)) return 'fp'
  if (/^(?:elles$|(?:les|des|mes|tes|ses|nos|vos|leurs) (?:soeurs|tantes|filles|femmes|cousines|amies|actrices)\b)/.test(fr)) return 'fp'
  if (/^(?:les |des |mes |tes |ses |nos |vos |leurs |ils$)/.test(fr)) return 'mp'
  if (/^(?:une |ma |ta |sa |la |elle$)/.test(fr) || /^(?:she|my (?:mother|sister|aunt|grandmother))$/.test(en)) return 'f'
  if (/^(?:un |mon |ton |son |le |il$)/.test(fr)) return 'm'
  return ''
}

function activityNeed(fr) {
  if (/^(?:porter|je porte|on porte|nous portons|j'aime porter|je (?:peux|dois|vais) porter)$/.test(fr)) return 'wear'
  if (/^(?:(?:hier,? )?j'ai utilise|(?:demain,? )?je vais utiliser)$/.test(fr)) return 'media'
  if (/^(?:jouer|je joue|on joue|j'ai joue)$/.test(fr)) return 'play'
  if (/^(?:regarder|visionner|(?:je|on) regarde|j'ai regarde|on a regarde|(?:je vais|on va|je voudrais) (?:regarder|visionner))$/.test(fr)) return 'watch'
  if (/^(?:utiliser|etre sur|j'utilise|je suis sur|je ne suis pas sur|je n'utilise pas)$/.test(fr)) return 'media'
  if (/^(?:(?:me|se) deguiser|je (?:me deguise|me suis deguise(?:\(e\))?)) en$/.test(fr)) return 'costume'
  if (/^(?:faire|je fais|j'ai fait|on fait)$/.test(fr)) return 'do'
  if (/^(?:aller|habiter|(?:je|on) (?:voudrais|va|vais) (?:aller|habiter)|(?:je suis alle(?:\(e\))?|on est alles|nous sommes alles))$/.test(fr)) return 'place'
  if (/(?:\bavec|\ben|\bchez|\bsur|\bdans|\ba|\bde|d')$/.test(fr)) return 'afterPrep'
  return ''
}

function classify(target, english, id) {
  const annotation = /\s*\((m|f|pl|f-pl|m-pl)\)\s*$/i.exec(target)
  const cleanTarget = annotation ? target.slice(0, annotation.index) : target
  const fr = key(cleanTarget).replace(/(?:\s*\(\+inf\)|\s*\*+|…|\.{2,})+$/g, '').replace(/\bn' (?=\p{L})/gu, "n'").trim()
  const en = key(english)
  const t = tense(fr, en)
  const result = (kind, extra = {}) => ({ id, target, english, fr, en, kind, tense: t, ...extra })
  const group = nounGroup(fr, en)
  const listeningTense = Object.keys(musicVerbs).find(tense => musicVerbs[tense].test(fr))
  if (listeningTense) return result('musicVerb', { tense: listeningTense, negative: /^je n'ecoute pas$/.test(fr) })
  if (music.test(fr)) return result('musicGenre')
  if (fr === "j'ecoute ma musique") return result('musicDeviceVerb')
  if (/^(?:sur (?:mon (?:telephone|ordinateur|ordi)|une tablette)|avec (?:mes ecouteurs|un casque))\b/.test(fr)) return result('musicDevice')
  if (/^quand j'(?:etais|avais)\b/.test(fr)) return result('time', { tense: 'imperfect' })
  if (/^a la fin de la semaine$/.test(fr)) return result('time')
  if (/^un (?:beau )?jour$/.test(fr)) return result('time', { tense: 'conditional' })
  if (/^(?:d'abord|puis|apres|ensuite)$/.test(fr)) return result('schoolSequence')
  if (schoolAction.test(fr)) return result('schoolAction')
  if (/^(?:le|la|le\/la) prof est \S/.test(fr)) return result('schoolTeacher', { target: target.replace(/le\s*\/\s*la/i, 'le') })
  if (schoolSubject.test(fr) && /^(?:le |la |les |l')/.test(fr)) return result('noun', { group })
  if (/^il y a(?: aussi| \(aussi\))?$/.test(fr)) return result('townAvailability', { target: target.replace(/\s*\(aussi\)/i, '') })
  if (/^il n'y a (?:pas|plus|jamais) d(?:e|')$/.test(fr)) return result('townAbsence')
  if (townFeature.test(fr)) return result('townFeature', { group })
  if (/^(?:un village|une (?:petite |grande )?ville)$/.test(fr)) return result('settlement')
  if (/^j'habite a(?: [_…]+)?$/.test(fr)) return result('townIntro', { target: target.replace(/\s+[_…]+[.]?$/, '') })
  if (/^j'habite a \S.+/.test(fr)) return result('townIntro', { complete: true })
  if (/^(?:a l'avenir,? )?(?:je voudrais|j'aimerais) habiter$/.test(fr)) return result('futureHome', { tense: 'conditional' })
  if (/^quoi qu'il en soit$/.test(fr)) return result('conclusion')
  if (/^bien que ce soit \S/.test(fr)) return result('evaluation', { linked: true })
  const modal = frenchModal(fr)
  if (modal) return result('governor', { modal, target: cleanTarget.replace(/\s*\*+$/, ''), tense: modal.family === 'aller' ? 'future' : 'present' })
  if (months.test(fr)) return result('month')
  if (/^(?:premier|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|(?:dix|vingt|trente)(?:[- ](?:et[- ])?\p{L}+)*)$/u.test(fr) &&
      /^(?:[1-9]\d*(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty)(?:[- ].*)?)$/.test(en)) return result('number')
  if (/^ans?$/.test(fr)) return result('ageUnit')
  if (/^(?:j'ai|il a|elle a)(?: .* ans?)?$/.test(fr)) return result('age', { complete: / ans?$/.test(fr) })
  if (/^(?:je m'appelle|il s'appelle|elle s'appelle)(?: .+)?$/.test(fr)) return result('name', { complete: /(?:appelle) .+/.test(fr) })
  if (/^(?:mon anniversaire|est le)$/.test(fr)) return result(fr === 'est le' ? 'birthVerb' : 'birthSubject')
  if (/^(?:et |mais )?j'habite avec$/.test(fr)) return result('liveWith')
  if (fr === "j'habite") return result('live')
  if (/^est-ce que (?:je peux|vous pouvez|tu peux)$/.test(fr)) return result('request')
  if (/^s'il (?:vous|te) plait\??$/.test(fr)) return result('please')
  if (/^desole(?:e|\(e\))?$/.test(fr)) return result('apology')
  if (/^(?:mon|ma|mes)$/.test(fr)) return result('possessive', { target: cleanTarget, group: { mon: 'm', ma: 'f', mes: 'pl' }[fr] })
  if (classroom.test(fr)) {
    const tag = annotation?.[1].toLowerCase()
    return result(group ? 'noun' : 'classroomBare', {
      target: cleanTarget, group: group || ({ 'f-pl': 'fp', 'm-pl': 'mp', pl: 'mp' }[tag] ?? tag ?? classroomBareGroup[fr]),
    })
  }
  if (/^(?:j'ai oublie|je n'ai pas de)$/.test(fr)) return result(fr === "j'ai oublie" ? 'forgot' : 'missing')
  if (/^(?:je m'entends|je ne m'entends|je me dispute|je ne me dispute|je me fache|je ne me fache).* avec$/.test(fr)) return result('relationship')
  if (/^(?:meme si(?:\/s')?|meme s')$/.test(fr)) return result('concession', { target: 'même si' })
  if (/^(?:il est|elle est|ils sont|elles sont)$/.test(fr)) return result('personalCopula', { group: nounGroup(fr.split(' ')[0], en) })
  if (/^je (?:ne )?suis(?: pas)?$/.test(fr)) return result('selfCopula')
  if (isFrenchVerbFragment(fr)) return result('auxiliary')
  if (/^(?:dit|disent|pense|pensent) qu(?:e|')$/.test(fr)) return result('reportedOpinion', { plural: /^(?:disent|pensent)/.test(fr) })
  if (/^qu(?:e |')(?:.+)$/.test(fr) && /^(?:than|as) /.test(en)) return result('comparisonEnd')
  if (/^(?:le|la|les) (?:plus|moins)$/.test(fr)) return result('superlative', { group: { le: 'm', la: 'f', les: 'plural' }[fr.split(' ')[0]] })
  if (/^(?:hier|demain)\b/.test(fr) && activityNeed(fr) === 'media') return result('finite', { need: 'media' })
  if (/^(?:les reseaux sociaux ont|l'internet a)$/.test(fr)) return result('finite', { need: 'benefit' })
  if (fr === 'il y a aussi') return result('finite', { need: 'drawback' })
  if (fr === 'il y a le risque de') return result('finite', { need: 'risk' })
  if (/^(?:beaucoup d'(?:avantages|inconvenients)|beaucoup de bienfaits|fraude|vol d'identite)$/.test(fr)) return result('noun')
  if (/^donc il faut \S/.test(fr)) return result('evaluation', { linked: true })
  if (/^quand (?:je |j'|il |elle |on |nous |vous |ils |elles )/.test(fr)) return result('time')
  if (/^(?:d'ici |cet apres-midi|ce week-?end|ce matin)/.test(fr)) return result('time', { tense: /^d'ici /.test(fr) ? 'future' : t })
  if (/^pour \p{L}+(?:er|ir|re)\s/u.test(fr) && /^(?:to|in order to)\b/.test(en)) return result('purposeClause')
  const governor = /^(?:(?:je|on) (?:vais|va|veux|veut|peux|peut|dois|doit|voudrais|aimerais)|nous allons|j'aimerais|j'aurais (?:aime|adore)|je prefererais|je reve d(?:e|')|j'ai (?:l'intention|envie|decide|choisi|evite|essaye|eu l'opportunite|passe du temps) d(?:e|')|j'ai (?:reussi|passe du temps) a|(?:il est possible|on risque) d(?:e|'))$/
  if (governor.test(fr) || /^(?:cette annee|pour halloween|si )/.test(fr) &&
      /(?:^|,?\s)(?:je vais|j'ai l'intention de|j'aurais (?:aime|adore))$/.test(fr)) return result('governor')
  if (/^si (?:j'|je |on |nous |tu |il |elle |vous |ils |elles )/.test(fr) && /^if\b/.test(en)) return result('condition', { tense: t === 'present' ? 'future' : t })
  if (festival.test(fr)) return result('noun', { group: nounGroup(fr, en) })
  if (timeStart.test(fr) || /^(?:this|last|next) (?:year|week|month|summer|evening|morning)|^(?:usually|sometimes|in general|every day|a long time ago)$/.test(en)) return result('time')
  if (opinion.test(fr) || /^(?:il est vrai|je dois dire) que$/.test(fr)) return result('opinion')
  if (cannotUseIndicative.test(fr)) return result('unknown')
  if (/^(?:que|qu')$/.test(fr)) return result('than')
  if (/^(?:de|d')$/.test(fr)) return result('de')
  if (fr === 'pour') return result('purposeLink')
  if (fr === 'aussi' && !/^(?:as|as ... as)$/.test(en)) return result('unknown')
  if (comparison.test(fr)) return result('comparison')
  if (degree.test(fr)) return result('degree')
  if (/^(?:peu|beaucoup)$/.test(fr)) return result('quantity')
  if (reason.test(fr) && /^(?:parce qu(?:e|')|puisqu(?:e|')|vu qu(?:e|')|etant donne qu(?:e|')|car)$/.test(fr)) return result('reasonLink')
  if (connector.test(fr)) return result('contrastLink')
  const clause = fr.replace(reason, '').replace(/^(?:et|mais) /, '').trim()
  if (/^(?:c'est|ce n'est pas|c'etait|ce n'etait pas|ce sera|ce ne sera pas|ce serait|ce ne serait pas|(?:cela|ca) (?:a ete|n'a pas ete|aurait ete)|il est|il n'est pas)$/.test(clause) ||
      /(?:^|\bqu(?:e |'))(?:c'est|c'etait|ce n'etait pas|ce sera|ce serait|ca aurait ete|ce soit)$/.test(clause)) {
    return result('evaluationLead', { linked: clause !== fr, reason: reason.test(fr),
      tense: /^ce ne sera pas$/.test(clause) ? 'future' : /^ce ne serait pas$/.test(clause) ? 'conditional' : t })
  }
  if (reason.test(fr) || /^(?:et |mais |ce qui |c'est |ce n'est pas |c'etait |ce sera |ce serait |ca |il y a )/.test(fr)) {
    return result('evaluation', { linked: /^(?:et |mais |ce qui )/.test(fr) || reason.test(fr), reason: reason.test(fr) })
  }
  if (/^(?:est|n'est pas|peut etre|etait|sera|serait|sont|ne sont pas|peuvent etre|etaient|seront|seraient)$/.test(fr)) {
    return result('copula', { plural: /^(?:sont|ne sont|peuvent|etaient|seront|seraient)/.test(fr) })
  }
  const named = /^(.*) (est|sont|n'est pas|ne sont pas)$/.exec(fr)
  if (named && nounGroup(named[1], en.replace(/ (?:is|are)(?: not)?$/, ''))) {
    return result('profile', { group: nounGroup(named[1], en.replace(/ (?:is|are)(?: not)?$/, '')) })
  }
  const forms = /^(?:genial|divertissant|stimulant|accrocheux|lent)$/.test(fr) ? ['m'] :
    /^(?:tranquille|rapide|monotone|triste)$/.test(fr) ? ['m', 'f'] : agreementForms(fr)
  if (forms.length && (adjectiveGloss.test(en) || infer(target, 'fr', english) === 'adjective' || masculine.test(fr) || feminine.test(fr) ||
      /^(?:brown|black|white|blond|blonde|grey|gray|light brown|hazel|pink|orange|yellow|purple|curly|straight|wavy|mid-length|strong|muscular|slim|noisy|unpleasant|selfish|mean|comfortable|handy|horrible|ugly|old-fashioned|entertaining|stimulating|catchy|monotonous|sad)$/.test(en))) {
    return result('adjective', { forms })
  }
  if (pronoun.test(fr) && !/^(?:il|elle|ils|elles)$/.test(fr) ||
      /^(?:ma fete preferee,? c'est|mon acteur prefere,? c'est|mon actrice preferee,? c'est|en france,? on fete|les francais fetent)\b/.test(fr)) {
    if (/^(?:j'aime(?: assez| beaucoup)?|j'adore|je prefere|je deteste|je n'aime pas(?: du tout)?|je n'adore pas)$/.test(fr)) return result('preference')
    const need = activityNeed(fr)
    if (/^(?:je m'entends (?:bien|mal|le mieux)|je m'amuse|je passe du temps)$/.test(fr)) return result('finite', { need: 'company' })
    if (/^je (?:me deguise|me suis deguise(?:\(e\))?) en$/.test(fr)) return result('finite', { need: 'costume' })
    if (/^(?:je (?:vais|voudrais) (?:regarder|visionner)|je regarde(?:ais)?|je ne regarde pas|j'ai regarde|on a regarde|on va (?:regarder|visionner))$/.test(fr)) return result('finite', { need: 'watch' })
    if (/^(?:ma fete preferee,? c'est|en france,? on fete|les francais fetent)$/.test(fr)) return result('finite', { need: 'festival' })
    if (/^(?:mon acteur prefere,? c'est|mon actrice preferee,? c'est)$/.test(fr)) return result('finite', { need: 'noun' })
    if (/^(?:je suis fan|je reve|j'ai envie)$/.test(fr) || need === 'afterPrep') return result('unknown')
    return result('finite', { need })
  }
  if (/^(?:emprunter|avoir|ouvrir|fermer|aller aux toilettes|parler avec vous|m'aider)$/.test(fr)) {
    return result('infinitive', { need: /^(?:emprunter|avoir|ouvrir|fermer)$/.test(fr) ? 'classroom' : '' })
  }
  if (/^(?:(?:me|te|se|nous|vous) |[mts]')?(?:\p{L}+(?:er|ir|re)|aller)(?:\s|$)/u.test(fr) &&
      (/^to\b/.test(en) || /^(?:jouer|faire|aller|regarder|visionner|utiliser|etre sur|habiter|etudier|ecouter|lire|nager|ranger|rester|sortir|surfer|acheter|arroser|debarrasser|mettre|passer|promener|tondre|lever)\b/.test(fr.replace(/^(?:me|te|se|nous|vous) /, '')))) {
    return result('infinitive', { need: activityNeed(fr) })
  }
  if (/^(?:(?:avec|en|dans|chez|a|au|aux|sur|de|sous|sans) |d')/.test(fr)) {
    return result('detail', { group })
  }
  if (group || /^l'/.test(fr) || /^(?:mes|nos|leurs|ces|cet|cette|ce)\s/.test(fr) ||
      /^(?:a|an|the|my) (?!lot\b)/.test(en) || /^\p{Lu}[\p{L}\d+-]+(?:\s+\p{Lu}[\p{L}\d+-]+)*$/u.test(target)) {
    return result('noun', { group, target: cleanTarget })
  }
  return result('unknown')
}

const trackEntries = row => row.cells.flatMap(part => part.entries)
const rowScore = row => new Set(trackEntries(row).map(entry => entry.id)).size
const bestFirst = (a, b) => b.priority - a.priority || rowScore(b) - rowScore(a)
const rowKey = row => JSON.stringify(row.cells.map(part => [part.slot, part.entries.map(entry => entry.target)]))
const labelForTense = { present: 'Present', past: 'Past', imperfect: 'Imperfect', future: 'Future', conditional: 'Conditional', 'past conditional': 'Past conditional' }

function plan(entries) {
  const take = kind => entries.filter(entry => entry.kind === kind)
  const nouns = [...take('noun'), ...take('townFeature'), ...take('settlement')]
  const details = take('detail')
  const times = take('time')
  const opinions = take('opinion')
  const condition = take('condition')
  const intensifiers = take('degree')
  const comparisonTerms = take('comparison')
  const adjectives = take('adjective')
  const matching = (items, group) => items.filter(entry => entry.forms.includes(group))
  const openers = (t, ending = false) => times.filter(entry => (entry.tense === t ||
    entry.tense === 'present' && /^a \w+ heures?/.test(entry.fr)) &&
    (!ending || /^(?:apres |avant |pendant les cours|a la recreation|a \w+ heures?|quand |une fois|souvent|tout le temps|tous les)/.test(entry.fr)))
  const roleRows = []
  const advanced = []
  const add = (where, label, priority, parts, tense = 'present', conditionReady = false) => {
    const cells = parts.filter(part => part.entries.length)
    if (cells.length) where.push({ label, priority, cells, tense, conditionReady })
  }
  frenchVerbTracks(entries,
    (label, parts) => add(roleRows, label, 12, parts),
    (label, parts) => add(advanced, label, 12, parts))

  const ratingLeads = take('evaluationLead')
  const ratings = matching(adjectives, 'm')
  const reasonLinks = take('reasonLink')
  const transitions = take('contrastLink')
  const genres = take('musicGenre')
  const device = take('musicDevice')
  const musicOpinion = opinions.filter(entry => !/^je dirais /.test(entry.fr))
  const musicAdjectives = ratings.filter(entry => /^(?:great|interesting|entertaining|relaxing|creative|stimulating|catchy|boring|slow|fast|monotonous|sad|fun|rubbish)$/.test(entry.en))
  if (genres.length) for (const verbs of Map.groupBy(take('musicVerb'), entry => entry.tense + '|' + entry.negative).values()) {
    const { tense, negative } = verbs[0]
    const time = tense === 'conditional' ? [...openers(tense), ...condition.filter(entry => entry.tense === tense)] : openers(tense)
    // The imperfect and the completed past share English glosses but take different French comments.
    const evaluations = ratingLeads.filter(entry => ({
      present: /^(?:c'est|ce n'est pas)$/, past: /^(?:cela|ca) (?:a ete|n'a pas ete)$/,
      imperfect: /^(?:c'etait|ce n'etait pas)$/, future: /^ce (?:sera|ne sera pas)$/,
      conditional: /^ce (?:serait|ne serait pas)$/,
    })[tense]?.test(entry.fr))
    const genre = genres.filter(entry => negative ? !/^(?:du |des )/.test(entry.fr) : !/^d'/.test(entry.fr))
    if (!genre.length) continue
    const core = [choice('time', time), choice('verb', verbs), choice('object', genre)]
    add(roleRows, labelForTense[tense] + ' music', 9, core, tense)
    if (device.length && tense === 'present') add(advanced, 'Music and devices', 9, [...core, choice('detail', device)], tense)
    const links = [...reasonLinks, ...transitions]
    if (evaluations.length && musicAdjectives.length && links.length) add(advanced, labelForTense[tense] + ' music with an opinion', 10, [
      ...core, choice('link', links), choice('commentStarter', musicOpinion), choice('evaluation', evaluations),
      choice('evaluationDegree', intensifiers), choice('quality', musicAdjectives),
    ], tense)
  }
  if (take('musicDeviceVerb').length && device.length) add(roleRows, 'Listening on a device', 9, [
    choice('time', openers('present')), choice('verb', take('musicDeviceVerb')), choice('detail', device),
  ])
  const musicPreferences = take('preference')
  const preferredGenres = genres.filter(entry => /^(?:la musique|le )/.test(entry.fr))
  if (musicPreferences.length && preferredGenres.length) add(roleRows, 'Music preferences', 9, [
    choice('verb', musicPreferences), choice('object', preferredGenres),
  ])

  const schoolSubjects = nouns.filter(entry => schoolSubject.test(entry.fr))
  const schoolPreferences = take('preference')
  if (schoolSubjects.length && schoolPreferences.length) {
    const core = [choice('verb', schoolPreferences), choice('object', schoolSubjects)]
    add(roleRows, 'School subject opinions', 9, core)
    const schoolRatings = ratingLeads.filter(entry => entry.reason && entry.fr.endsWith("c'est"))
    if (schoolRatings.length && ratings.length) add(advanced, 'Reasons for school subject opinions', 10, [
      ...core, choice('evaluation', schoolRatings), choice('evaluationDegree', intensifiers), choice('quality', ratings),
    ])
    const teachers = take('schoolTeacher')
    if (teachers.length && reasonLinks.length) add(advanced, 'School subject opinions and teachers', 10, [
      ...core, choice('link', reasonLinks), choice('evaluation', teachers),
    ])
  }
  const schoolDay = take('schoolAction')
  if (schoolDay.length) {
    const start = take('schoolSequence').filter(entry => entry.fr === "d'abord")
    const next = take('schoolSequence').filter(entry => entry.fr !== "d'abord")
    add(roleRows, 'School-day activities', 8, [choice('time', start), choice('verb', schoolDay)])
    const later = schoolDay.filter(entry => /^(?:je mange|je chante|je joue|on recommence|je rentre)/.test(entry.fr))
    const earlier = schoolDay.filter(entry => !later.includes(entry))
    if (earlier.length && later.length && next.length) add(advanced, 'Sequence the school day', 10, [
      choice('time', start), choice('verb', earlier), choice('link', next), choice('evaluation', later),
    ])
  }

  const facilities = take('townFeature')
  const available = facilities.filter(entry => /^(?:un|une|des) /.test(entry.fr))
  const existence = take('townAvailability')
  const absence = take('townAbsence')
  for (const [plural, group] of Map.groupBy(available, entry => /^des /.test(entry.fr))) {
    if (!existence.length) break
    const verb = existence.map(entry => ({ ...entry, english: /^there (?:is|are)\b/i.test(entry.english) ?
      (plural ? 'there are' : 'there is') + (entry.fr.endsWith(' aussi') ? ' also' : '') : entry.english }))
    const objects = group.map(entry => ({ ...entry, english: /^(?:a|an|some|the) /i.test(entry.english) ? entry.english :
      (plural ? 'some ' : /^[aeiou]/i.test(entry.english) ? 'an ' : 'a ') + entry.english }))
    add(roleRows, 'What there is in town', 9, [choice('verb', verb), choice('object', objects)])
  }
  for (const [plural, group] of Map.groupBy(facilities, entry => /^(?:des|les) /.test(entry.fr) ||
      !/^(?:un|une|le|la) |^l'/.test(entry.fr) && /^(?:shops|museums|swimming pools|cafes|restaurants)\b/i.test(entry.english))) {
    if (!absence.length) break
    const verb = absence.map(entry => ({ ...entry, english: /^there\b/i.test(entry.english) ?
      (plural ? 'there are' : 'there is') + (/ plus /.test(entry.fr) ? ' no longer any' : / jamais /.test(entry.fr) ? ' never any' : ' no') : entry.english }))
    const bare = group.map(entry => ({
      ...entry,
      target: entry.target.replace(/^(?:un|une|des|le|la|les)\s+|^l['’]/i, ''),
      english: entry.english.replace(/^(?:a|an|some|the)\s+/i, ''),
    }))
    add(roleRows, 'What is missing in town', 9, [
      choice('time', transitions.filter(entry => entry.fr === 'cependant')), choice('verb', verb), choice('object', bare),
    ])
  }
  const localStart = take('townIntro')
  const places = details.filter(entry => /^(?:dans|au|en) /.test(entry.fr))
  const settlements = take('settlement')
  const description = ratingLeads.filter(entry => entry.fr === "c'est")
  if (settlements.length && description.length) add(roleRows, 'Describe the place', 9, [
    choice('verb', description), choice('settlement', settlements), choice('detail', places),
  ])
  const namesForTown = entries.filter(entry => /^à\s+\p{Lu}/u.test(entry.target))
  const liveIn = localStart.filter(entry => !entry.complete)
  if (liveIn.length && namesForTown.length) add(roleRows, 'Name the place you live', 10, [
    choice('verb', liveIn.map(entry => ({ ...entry, target: entry.target.replace(/\s+à$/i, ''), english: entry.english.replace(/\s+in$/i, '') }))),
    choice('location', namesForTown),
  ])
  const fullHome = localStart.filter(entry => entry.complete)
  if (fullHome.length) add(roleRows, 'Name the place you live', 8, [choice('verb', fullHome)])
  const futureHome = take('futureHome')
  const homePlaces = details.filter(entry => /^(?:a|au|aux|en|dans) /.test(entry.fr))
  if (futureHome.length && homePlaces.length) {
    const core = [choice('verb', futureHome), choice('location', homePlaces)]
    add(roleRows, 'Where I would like to live', 9, core, 'conditional')
    const homeReasons = take('evaluation').filter(entry => entry.reason || /^bien que /.test(entry.fr))
    if (homeReasons.length) add(advanced, 'Where I would like to live and why', 10, [...core, choice('evaluation', homeReasons)], 'conditional')
    const reasonLead = ratingLeads.filter(entry => entry.reason && entry.fr.endsWith("c'est"))
    const comparison = comparisonTerms.filter(entry => entry.fr !== 'aussi')
    const placeRatings = ratings.filter(entry => /^(?:calm|quiet|exciting|pretty|small|boring|great|rubbish|interesting)$/.test(entry.en))
    if (reasonLead.length && comparison.length && placeRatings.length) add(advanced, 'Compare places to live', 10, [
      ...core, choice('evaluation', reasonLead), choice('evaluationDegree', comparison), choice('quality', placeRatings),
    ], 'conditional')
  }
  const townOpinions = ratingLeads.filter(entry => /^(?:c'est|ce n'est pas)$/.test(entry.fr))
  if ((localStart.length || futureHome.length || existence.length || absence.length) && opinions.length && townOpinions.length && ratings.length) {
    add(advanced, 'Opinion about a place', 10, [
      choice('opinion', opinions), choice('evaluation', townOpinions), choice('evaluationDegree', intensifiers), choice('quality', ratings),
    ])
  }
  const closeFamily = take('conclusion')
  const familyComments = take('finite').filter(entry => /^nous (?:avons|n'avons|passons|ne passons|sommes|ne sommes) /.test(entry.fr) &&
    /(?:en commun|les memes gouts|temps ensemble|proches)\b/.test(entry.fr))
  if (closeFamily.length && familyComments.length) add(roleRows, 'Conclude a family description', 8, [
    choice('time', closeFamily), choice('verb', familyComments),
  ])

  const familyMembers = nouns.filter(entry => family.test(entry.fr))
  const where = details.filter(entry => /^(?:dans|a|en|chez) /.test(entry.fr))
  const withWhom = details.filter(entry => /^avec /.test(entry.fr))
  const join = take('contrastLink').filter(entry => /^(?:et|mais)$/.test(entry.fr))
  const addition = join.filter(entry => entry.fr === 'et')
  const names = take('name')
  const givenNames = entries.filter(entry => entry.kind === 'noun' && /^\p{Lu}[\p{L}-]+$/u.test(entry.target) && entry.fr === entry.en && !festival.test(entry.fr) ||
    /^(?:\[name\]|\[nom\])$/i.test(entry.target))
  const numbers = take('number')
  const ageRows = []
  const agePerson = entry => /^(?:j'|je )/.test(entry.fr) ? 'self' : entry.fr.split(' ')[0]
  for (const person of ['self', 'il', 'elle']) {
    const ages = take('age').filter(entry => agePerson(entry) === person)
    const named = names.filter(entry => agePerson(entry) === person)
    const nameParts = []
    const ageParts = []
    const fullNames = named.filter(entry => entry.complete)
    if (fullNames.length) nameParts.push([choice('verb', fullNames)])
    if (givenNames.length && named.some(entry => !entry.complete)) {
      nameParts.push([choice('verb', named.filter(entry => !entry.complete)), choice('object', givenNames)])
    }
    const fullAges = ages.filter(entry => entry.complete)
    if (fullAges.length) ageParts.push([choice('ageVerb', fullAges)])
    for (const singular of [true, false]) {
      const verbs = ages.filter(entry => !entry.complete)
      const values = numbers.filter(entry => entry.fr !== 'premier' && (entry.fr === 'un') === singular)
      const units = take('ageUnit').filter(entry => entry.fr === (singular ? 'an' : 'ans'))
      if (verbs.length && values.length && units.length) ageParts.push([choice('ageVerb', verbs), choice('number', values), choice('unit', units)])
    }
    for (const parts of nameParts) add(roleRows, 'Names', 7, parts)
    for (const parts of ageParts) {
      add(roleRows, 'Ages', 7, parts)
      if (person === 'self') ageRows.push(parts)
      if (addition.length) for (const intro of nameParts) {
        add(advanced, 'Name and age', 9, [...intro, choice('ageLink', addition), ...parts])
      }
    }
  }
  const neutralLiving = take('liveWith').filter(entry => /^j'/.test(entry.fr))
  if (familyMembers.length && neutralLiving.length) add(roleRows, 'Who I live with', 7, [
    choice('verb', neutralLiving), choice('companion', familyMembers), choice('detail', where),
  ])
  if (take('live').length && where.length) add(roleRows, 'Where I live', 7, [
    choice('verb', take('live')), choice('detail', where),
  ])
  if (take('live').length && withWhom.length) add(roleRows, 'Who I live with', 7, [
    choice('verb', take('live')), choice('detail', withWhom),
  ])
  const livingLink = take('liveWith').filter(entry => /^(?:et|mais) /.test(entry.fr))
  if (livingLink.length && familyMembers.length) for (const ageParts of ageRows) {
    add(advanced, 'Age and home', 9, [...ageParts, choice('familyLink', livingLink),
      choice('companion', familyMembers), choice('detail', where)])
  }
  if (take('birthSubject').length && take('birthVerb').length && take('month').length &&
      numbers.some(entry => entry.fr !== 'un')) {
    add(roleRows, 'Birthday dates', 8, [choice('subject', take('birthSubject')), choice('verb', take('birthVerb')),
      choice('number', numbers.filter(entry => entry.fr !== 'un')), choice('month', take('month'))])
  }
  const hair = nouns.filter(entry => entry.fr === 'les cheveux')
  const eyes = nouns.filter(entry => entry.fr === 'les yeux')
  const appearance = take('age').filter(entry => !entry.complete)
  const hairDescriptions = adjectives.filter(entry => entry.forms.includes('mp') &&
    /^(?:bruns|gris|blonds|noirs|chatains|roux|longs|courts|mi-longs|frises|raides|boucles)$/.test(entry.fr))
  const eyeDescriptions = adjectives.filter(entry => entry.forms.includes('mp') &&
    /^(?:bleus|gris|verts|marron|noisette)$/.test(entry.fr))
  if (appearance.length && hair.length && hairDescriptions.length) add(roleRows, 'Hair descriptions', 8, [
    choice('verb', appearance), choice('object', hair), choice('adjective', hairDescriptions),
  ])
  if (appearance.length && eyes.length && eyeDescriptions.length) add(roleRows, 'Eye descriptions', 8, [
    choice('verb', appearance), choice('object', eyes), choice('adjective', eyeDescriptions),
  ])
  if (appearance.length && hair.length && eyes.length && hairDescriptions.length && eyeDescriptions.length && addition.length) {
    add(advanced, 'Hair and eye descriptions', 9, [choice('verb', appearance), choice('object', hair),
      choice('adjective', hairDescriptions), choice('link', addition), choice('secondFeature', eyes), choice('secondColour', eyeDescriptions)])
  }
  const apology = choice('time', take('apology'))
  const bareItems = take('classroomBare')
  if (take('missing').length && bareItems.length) {
    add(roleRows, 'Missing classroom items', 8, [apology, choice('verb', take('missing')), choice('object', bareItems)])
  }
  if (take('forgot').length) for (const form of ['m', 'f', 'pl']) {
    const possessives = take('possessive').filter(entry => entry.group === form)
    const items = bareItems.filter(entry => form === 'pl' ? entry.group?.endsWith('p') : form === entry.group)
    if (possessives.length && items.length) add(roleRows, 'Forgotten classroom items', 8, [
      apology, choice('verb', take('forgot')), choice('determiner', possessives), choice('object', items),
    ])
  }
  if (take('request').length) {
    const personalRequests = take('request').filter(entry => /^est-ce que je peux$/.test(entry.fr))
    const otherRequests = take('request').filter(entry => !personalRequests.includes(entry))
    const requests = [
      [personalRequests, /^(?:aller aux toilettes|parler avec vous)$/, []],
      [otherRequests, /^m'aider$/, []],
      [personalRequests, /^(?:emprunter|avoir)$/, nouns.filter(entry => classroom.test(entry.fr) && /^(?:un|une|des) /.test(entry.fr))],
      [take('request'), /^(?:ouvrir|fermer)$/, nouns.filter(entry => /^(?:la porte|les fenetres|la fenetre)$/.test(entry.fr))],
    ]
    for (const [speakers, pattern, objects] of requests) {
      let verbs = take('infinitive').filter(entry => pattern.test(entry.fr))
      if (!objects.length) verbs = verbs.filter(entry => !entry.need)
      if (speakers.length && verbs.length) add(roleRows, 'Classroom questions', 8, [
        choice('verb', speakers), choice('infinitive', verbs), choice('object', objects), choice('evaluation', take('please')),
      ])
    }
  }

  const selection = need => {
    if (need === 'play') return choice('detail', [...details, ...nouns].filter(entry =>
      /^(?:au|aux)\s/.test(entry.fr) || /^(?:de |d'|du |des ).*(?:guitare|piano|saxophone|violon|batterie|flute|instrument)/.test(entry.fr)))
    if (need === 'do') return choice('detail', [...details, ...nouns].filter(entry =>
      /^(?:de |d'|du |des ).*(?:natation|equitation|lecture|sport|judo|gym|cyclisme|danse|ski|tennis|velo|athletisme|theatre)/.test(entry.fr)))
    if (need === 'place') return choice('detail', details.filter(entry => /^(?:a |au |aux |en |dans |chez )/.test(entry.fr) && !/^en general/.test(entry.fr)))
    if (need === 'company') return choice('detail', details.filter(entry => /^avec\b/.test(entry.fr)))
    if (need === 'costume') return choice('object', nouns.filter(entry => /^(?:a|an)\b/.test(entry.en) && !/^(?:un|une|des|le|la|les)\b/.test(entry.fr)))
    if (need === 'festival') return choice('object', nouns.filter(entry => festival.test(entry.fr)))
    if (need === 'wear') return choice('object', nouns.filter(entry => garments.test(entry.fr)))
    if (need === 'classroom') return choice('object', [])
    if (need === 'benefit') return choice('object', nouns.filter(entry => /^beaucoup (?:de bienfaits|d'avantages)$/.test(entry.fr)))
    if (need === 'drawback') return choice('object', nouns.filter(entry => /^(?:des |beaucoup d')(?:dangers|inconvenients)$/.test(entry.fr)))
    if (need === 'risk') return choice('object', nouns.filter(entry => /^(?:fraude|vol d'identite)$/.test(entry.fr)))
    if (need === 'watch') {
      const media = nouns.filter(entry => /\b(?:films?|tele(?:vision)?|emissions?|documentaires?|videos?|series?|foot|matchs?)\b/.test(entry.fr))
      return choice('object', media)
    }
    if (need === 'media') {
      const media = nouns.filter(entry => /\b(?:facebook|twitter|tiktok|spotify|instagram|snapchat|netflix|disney|internet|ordinateur|telephone|reseaux|portable|tablette|console)\b/.test(entry.fr))
      return choice('object', media)
    }
    return choice('object', nouns)
  }
  const by = (items, getKey) => Map.groupBy(items, getKey)
  const activities = take('infinitive').filter(entry => entry.need !== 'afterPrep')
  const infinitiveGroups = by(activities, entry => entry.need || 'complete')
  const leadGroups = by([...take('governor'), ...take('preference')], entry =>
    [entry.tense, entry.modal?.family, entry.modal?.negative].join('|'))
  for (const leaders of leadGroups.values()) {
    const t = leaders[0].tense
    const applicable = condition.filter(entry => entry.tense === t)
    for (const [need, verbs] of infinitiveGroups) {
      if (leaders[0].modal && need === 'complete' && !applicable.length) continue
      const complement = need === 'complete' ? null : selection(need)
      if (complement && !complement.entries.length) continue
      const parts = [choice('verb', leaders), choice('infinitive', verbs), ...(complement ? [complement] : [])]
      add(roleRows, labelForTense[t] + ' activities', 5, [choice('time', openers(t)), ...parts], t)
      if (applicable.length) add(advanced, labelForTense[t] + ' with a condition', 7, [choice('time', applicable), ...parts], t, true)
    }
  }
  const preferences = take('preference')
  if (preferences.length && nouns.length && !schoolSubjects.length) {
    add(roleRows, 'Likes and dislikes', 5, [choice('verb', preferences), choice('object', nouns)])
  }
  for (const [t, actions] of by(take('finite'), entry => entry.tense)) {
    for (const [need, verbs] of by(actions, entry => entry.need || 'complete')) {
      const complement = need === 'complete' ? null : selection(need)
      if (complement && !complement.entries.length) continue
      const parts = [choice('verb', verbs), ...(complement ? [complement] : [])]
      if (need === 'wear') {
        for (const [group, items] of by(complement.entries, entry => entry.group)) {
          const colours = matching(adjectives, group).filter(entry => /^(?:blue|red|grey|gray|white|black|green|brown|pink|orange|yellow|purple)$/.test(entry.en))
          const clothing = [choice('time', openers(t)), choice('verb', verbs), choice('object', items), choice('adjective', colours)]
          add(roleRows, 'Clothing and colours', 9, clothing, t)
          const verdicts = take('evaluationLead').filter(entry => entry.fr === "c'est")
          const qualities = matching(adjectives, 'm').filter(entry => /^(?:comfortable|practical|handy|nice|pretty|horrible|ugly|old-fashioned|rubbish)$/.test(entry.en))
          if (join.length && verdicts.length && qualities.length) add(advanced, 'Clothing with an opinion', 9, [
            ...clothing, choice('link', join), choice('commentStarter', opinions), choice('evaluation', verdicts), choice('quality', qualities),
          ], t)
        }
        continue
      }
      add(roleRows, labelForTense[t] + ' actions', need === 'complete' ? 3 : 5, [choice('time', openers(t)), ...parts], t)
      const applicable = condition.filter(entry => entry.tense === t)
      if (applicable.length) add(advanced, labelForTense[t] + ' with a condition', 7, [choice('time', applicable), ...parts], t, true)
      const quantified = need === 'media' ? verbs.filter(entry => entry.fr === "j'utilise") : []
      if (quantified.length && take('quantity').length) {
        // French quantity before an article is different from an adverb before a brand name.
        const brands = complement.entries.filter(noun => !/^(?:(?:le|la|les|un|une|du|des) |l')/.test(noun.fr))
        if (brands.length) add(advanced, 'How much I use technology', 7, [
          choice('opinion', opinions), choice('verb', quantified),
          choice('quantity', [...take('quantity'), ...intensifiers.filter(entry => entry.fr === 'assez')]), choice('object', brands),
        ])
      }
    }
  }

  for (const [group, label] of Object.entries({ m: 'Masculine singular', f: 'Feminine singular', mp: 'Masculine plural', fp: 'Feminine plural' })) {
    const subject = nouns.filter(entry => entry.group === group)
    const copulas = take('copula').filter(entry => entry.plural === group.endsWith('p'))
    const profiles = [...take('profile'), ...take('personalCopula')].filter(entry => entry.group === group)
    const qualities = matching(adjectives, group)
    if (!qualities.length) continue
    const cores = []
    if (subject.length && copulas.length) cores.push([choice('subject', subject), choice('verb', copulas)])
    if (profiles.length) cores.push([choice('verb', profiles)])
    if (!group.endsWith('p') && take('selfCopula').length) cores.push([choice('verb', take('selfCopula'))])
    const relationships = take('relationship')
    const relatives = familyMembers.filter(entry => entry.group === group)
    if (relatives.length && relationships.length) {
      const parts = [choice('opinion', opinions), choice('verb', relationships), choice('object', relatives)]
      add(roleRows, 'Family relationships', 8, parts)
      const reasons = [...take('reasonLink'), ...take('concession')]
      const personal = take('personalCopula').filter(entry => entry.group === group)
      if (reasons.length && personal.length) add(advanced, label + ' family relationships and reasons', 10, [
        ...parts, choice('link', reasons), choice('evaluation', personal),
        choice('evaluationDegree', intensifiers), choice('quality', qualities),
      ])
    }
    const joinedComparisons = take('comparisonEnd')
    const familyCore = relatives.length && copulas.length ? [choice('subject', relatives), choice('verb', copulas)] : []
    const superlatives = take('superlative').filter(entry => entry.group === (group.endsWith('p') ? 'plural' : group))
    if (familyCore.length && superlatives.length) add(advanced, label + ' superlatives', 10, [
      ...familyCore, choice('degree', superlatives), choice('adjective', qualities),
    ])
    if (familyCore.length && (joinedComparisons.length || superlatives.length)) {
      for (const plural of [false, true]) {
        const reporters = familyMembers.filter(entry => entry.group?.endsWith('p') === plural)
        const reports = take('reportedOpinion').filter(entry => entry.plural === plural)
        if (!reporters.length || !reports.length) continue
        const prefix = [choice('speaker', reporters), choice('report', reports), ...familyCore]
        if (superlatives.length) add(advanced, label + ' reported superlatives', 10, [
          ...prefix, choice('degree', superlatives), choice('adjective', qualities),
        ])
        for (const [equal, terms] of by(comparisonTerms, entry => entry.fr === 'aussi')) {
          if (joinedComparisons.length) add(advanced, label + ' reported comparisons', 10, [
            ...prefix, choice('degree', terms), choice('adjective', qualities),
            choice('second', joinedComparisons.map(entry => ({ ...entry, english: entry.english.replace(/^(?:than|as)\b/i, equal ? 'as' : 'than') }))),
          ])
        }
      }
    }
    for (const core of cores) {
      add(roleRows, label + ' descriptions', 7, [choice('opinion', opinions), ...core, choice('degree', intensifiers), choice('adjective', qualities)])
      if (joinedComparisons.length) for (const [equal, terms] of by(comparisonTerms, entry => entry.fr === 'aussi')) {
        add(advanced, label + ' comparisons', 10, [
          choice('opinion', opinions), ...core, choice('degree', terms), choice('adjective', qualities),
          choice('second', joinedComparisons.map(entry => ({ ...entry, english: entry.english.replace(/^(?:than|as)\b/i, equal ? 'as' : 'than') }))),
        ])
      }
      if (!comparisonTerms.length || !take('than').length || !nouns.length) continue
      for (const [equal, terms] of by(comparisonTerms, entry => entry.fr === 'aussi')) {
        add(advanced, label + (equal ? ' equal comparisons' : ' comparisons'), 10, [
          choice('opinion', opinions), ...core, choice('degree', terms), choice('adjective', qualities),
          choice('than', take('than').map(entry => ({ ...entry, english: equal ? 'as' : 'than' }))), choice('second', nouns),
        ])
      }
    }
  }

  const neutral = matching(adjectives, 'm')
  const evaluations = take('evaluation')
  const leads = take('evaluationLead')
  const actionRows = [...roleRows, ...advanced.filter(row => row.conditionReady)]
  for (const row of actionRows.filter(row => !row.cells.some(part => part.slot === 'adjective' ||
      part.entries.some(entry => /^(?:music|school|town|futureHome)/.test(entry.kind))) && row.label !== 'School subject opinions')) {
    const sameTime = items => items.filter(entry => entry.tense === row.tense)
    const linked = sameTime(evaluations).filter(entry => entry.linked)
    if (linked.length) add(advanced, row.label + ' with a comment', 8, [...row.cells, choice('evaluation', linked)], row.tense)
    const unlinked = sameTime(evaluations).filter(entry => !entry.linked)
    const links = [...take('reasonLink'), ...take('contrastLink')]
    if (links.length && unlinked.length) add(advanced, row.label + ' with a reason', 8, [
      ...row.cells, choice('link', links), choice('evaluation', unlinked),
    ], row.tense)
    if (neutral.length) {
      for (const [isLinked, comments] of by(sameTime(leads), entry => entry.linked)) {
        if (!isLinked && !links.length) continue
        add(advanced, row.label + ' with an evaluation', 8, [
          ...row.cells, ...(!isLinked ? [choice('link', links)] : []), choice('evaluation', comments),
          choice('evaluationDegree', intensifiers), choice('quality', neutral),
        ], row.tense)
      }
    }
    if (row.cells.some(part => part.slot === 'object') && take('purposeLink').length) {
      const purpose = infinitiveGroups.get('complete') ?? []
      if (purpose.length) add(advanced, row.label + ' with a purpose', 7, [
        ...row.cells.filter(part => part.slot !== 'time'), choice('purposeLink', take('purposeLink')), choice('purpose', purpose),
        choice('endTime', openers(row.tense, true)),
      ], row.tense)
    }
    if (row.cells.some(part => part.slot === 'verb' && part.entries.every(entry => entry.need === 'media')) && take('purposeClause').length) {
      add(advanced, row.label + ' with a purpose', 9, [
        ...row.cells, choice('purpose', take('purposeClause')), choice('endTime', openers(row.tense, true).filter(entry => !row.cells.some(part => part.entries.includes(entry)))),
      ], row.tense)
    }
  }
  const impersonal = [...leads, ...take('personalCopula')].filter(entry => !entry.linked && /^(?:il est|c'est)$/.test(entry.fr))
  const necessity = neutral.filter(entry => /^(?:important|essentiel|primordial|urgent|facile|difficile|pratique|recommande|suggere|necessaire|utile)$/.test(entry.fr))
  if (impersonal.length && necessity.length && take('de').length) {
    for (const startsWithVowel of [false, true]) {
      const verbs = (infinitiveGroups.get('complete') ?? []).filter(entry => vowel.test(entry.fr) === startsWithVowel)
      const links = take('de').filter(entry => (entry.fr === "d'") === startsWithVowel)
      if (!verbs.length) continue
      add(advanced, 'Opinion followed by an action', 11, [
        choice('time', take('purposeClause')), choice('opinion', opinions), choice('evaluation', impersonal),
        choice('evaluationDegree', intensifiers), choice('quality', necessity),
        choice('de', links.length ? links : take('de')), choice('followUp', verbs),
      ])
    }
  }
  const complete = entries.filter(entry => entry.kind === 'finite' && !entry.need || /[.!?]$/.test(entry.target) && /[.!?]$/.test(entry.english))
  if (!roleRows.length && complete.length) add(roleRows, 'Complete sentences', 1, [choice('sentence', complete)])
  return { roleRows, advanced }
}

function proposal(id, rows, entries, lang, langName) {
  const used = new Set(rows.flatMap(trackEntries).map(entry => entry.id))
  const occupied = new Set(rows.flatMap(row => row.cells.map(part => part.slot)))
  const keys = Object.keys(slots).filter(slot => occupied.has(slot))
  const columns = keys.map(slot => {
    const [title, role] = slots[slot]
    return { title, role }
  })
  const cards = rows.flatMap((row, index) => row.cells.flatMap(part => part.entries.map(entry => ({
    ...makeCard(entry.target, entry.english, keys.indexOf(part.slot), index),
    ...(entry.kind === 'condition' || entry.kind === 'opinion' && !/qu(?:e|')$/.test(entry.fr) ? { commaAfter: true } : {}),
    ...(entry.kind === 'request' ? { question: true } : {}),
    ...(part.slot === 'reflexive' ? { englishOmit: true } : {}),
    ...(part.slot === 'quantity' ? { englishAfterObject: true } : {}),
    ...((part.slot === 'adjective' && ['Clothing and colours', 'Clothing with an opinion', 'Hair descriptions', 'Eye descriptions', 'Hair and eye descriptions'].includes(row.label) ||
      part.slot === 'secondColour') ? { englishBeforeNoun: true } : {}),
    lowercaseWhenJoined: !['noun', 'profile'].includes(entry.kind) || /^(?:[lmdjts]'|(?:le|la|les|un|une|des|mon|ma|mes)\s)/i.test(entry.target),
  }))))
  const wordBank = entries.filter(entry => !used.has(entry.id)).map(({ originalTarget, english }) => ({ target: originalTarget, english }))
  return { id, labels: rows.map(row => row.label), used: used.size, frame: {
    name: 'My sentence builder', lang, langName, rows: Math.max(1, rows.length),
    columns: columns.length ? columns : [{ title: 'New column', role: 'custom' }], cards, wordBank,
  } }
}

export function suggestFrenchFrames(pairs, lang = 'fr', langName) {
  const entries = [...new Map(pairs.map(([target, english], index) => [
    JSON.stringify([key(target), key(english)]), { ...classify(target, english, index), originalTarget: target },
  ])).values()]
  const variants = entries.flatMap(entry => {
    const verbVariants = optionalFrenchFuture(entry, classify) ?? frenchParticipleVariants(entry, classify)
    if (verbVariants?.length) return verbVariants
    if (entry.kind === 'schoolTeacher' && /^le\/la /.test(entry.fr)) {
      return ['le', 'la'].map(article => classify(entry.originalTarget.replace(/^le\/la/i, article), entry.english, entry.id))
    }
    const words = entry.target.split(/\s*\/\s*/).flatMap(word => {
      const parenthetical = /^([\p{L}-]+)\((e|s|es)\)$/u.exec(word)
      return parenthetical ? [parenthetical[1], parenthetical[1] + parenthetical[2]] : [word]
    })
    if (words.length < 2) return [entry]
    const alternatives = words.map(target => classify(target, entry.english, entry.id))
    return alternatives.every(item => item.kind === 'adjective') ? alternatives : [entry]
  })
  const { roleRows, advanced } = plan(variants)
  roleRows.sort(bestFirst)
  advanced.sort(bestFirst)
  const quick = advanced.find(row => row.label === 'Present music with an opinion') ??
    roleRows.find(row => row.cells.length >= 3 && row.cells.length <= 5) ??
    advanced.find(row => row.cells.length >= 3 && row.cells.length <= 5) ?? roleRows[0] ?? advanced[0]
  // The general patterns earn a place only when they use more of the list than the layouts below.
  const finish = found => {
    const all = withFullFrame(found, frenchStructureRows(entries), entries.map(entry => ({ ...entry, target: entry.originalTarget })), frenchFullSlots, lang, langName)
    return all.length ? all : [proposal('manual', [], entries, lang, langName)]
  }
  if (!quick) return finish([])
  const layouts = [proposal('quick', [quick], entries, lang, langName)]
  const choosePaths = rows => {
    const placed = new Set()
    const picked = []
    for (const row of rows) {
      const values = row.cells.flatMap(part => part.entries.map(entry =>
        JSON.stringify([row.priority === 12 ? row.label : '', part.slot, entry.id, entry.target])))
      if (values.every(value => placed.has(value))) continue
      picked.push(row)
      values.forEach(value => placed.add(value))
      if (picked.length === (rows[0]?.priority === 12 ? 12 : 5)) break
    }
    return picked
  }
  const paths = choosePaths([...roleRows, ...advanced.filter(row => row.conditionReady)])
  if (paths.length > 1) layouts.push(proposal('paths', paths, entries, lang, langName))
  const seen = new Set()
  const stretch = advanced.filter(row => {
    const key = rowKey(row)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (stretch.length && (stretch[0] !== quick || stretch.length > 1)) {
    const strongest = stretch.filter(row => row.priority === stretch[0].priority)
    const comparisons = stretch[0].cells.some(part => part.slot === 'than')
    layouts.push(proposal('stretch', comparisons ? strongest.slice(0, 8) : choosePaths(strongest), entries, lang, langName))
  }
  return finish(layouts)
}
