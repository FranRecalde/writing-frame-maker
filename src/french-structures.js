// General French sentence patterns. Each phrase is given a kind from its form and its English meaning,
// then the patterns below say which kinds can follow each other. The teacher finishes the sentence.
import { agreementForms, nounGroup } from './french-frames.js'
import { cell, later, rowBuilder, without } from './full-frame.js'
import { adjectiveEnding, adjectiveGloss, bareVerbGloss, bodyPart, functionWord, jobGloss, occupations, place, subjectGloss } from './spanish-structures.js'

export const frenchFullSlots = {
  time: ['Time or condition', 'time-phrase'], opinion: ['Opinion starter', 'opinion-verb'], place: ['Time or place opener', 'time-phrase'],
  subject: ['Person or subject', 'noun-phrase'], verb: ['Verb or action', 'subject-verb'], infinitive: ['Infinitive activity', 'infinitive'],
  article: ['Article', 'custom'], object: ['Person, place or thing', 'noun-phrase'], quality: ['Description', 'adjective'], degree: ['Intensifier or comparison', 'intensifier'],
  detail: ['Who or where', 'prep-phrase'], link: ['Link', 'connective'], reason: ['Reason', 'reason-clause'], reasonPart: ['Reason detail', 'custom'],
  purpose: ['Purpose', 'connective'], extra: ['Further detail', 'custom'], comment: ['Comment', 'custom'],
}

const pronoun = "(?:il\\/elle|ils\\/elles|elle\\/il|je|tu|il|elle|on|nous|vous|ils|elles|ca|cela|ce|l'on)(?: |$)|(?:j|c|ca m|ca s)'"
const subjectStart = new RegExp('^(?:' + pronoun + ')')
const beForms = "(?:suis|es|est|sommes|etes|sont|etais|etait|etions|etaient|sera|serai|seront|serais|serait|seraient|n'est pas|ne sont pas|ne suis pas|n'etait pas|me semble|semble|parait|devient)"
const endsInBe = new RegExp("(?:^| |')" + beForms + '$')
const beAlone = new RegExp('^' + beForms + '$')
const causeAlone = /^(?:parce qu(?:e|')|puisqu(?:e|')|vu qu(?:e|')|etant donne qu(?:e|')|car|comme)$/
const causeStart = /^(?:parce qu(?:e |')|puisqu(?:e |')|vu qu(?:e |')|etant donne qu(?:e |')|car )/
const viewpoint = /^(?:a mon avis|selon \S.*|pour moi|d'apres \S.*|personnellement|en ce qui me concerne|sur (?:la|cette) (?:photo|image)|(?:au|a l') ?(?:premier|arriere)[- ]plan|d'une part|d'un cote|d'autre part|en general|en plus|de plus|par contre|cependant|pourtant|malheureusement|heureusement|donc|de nos jours)$/
const timeStart = /^(?:hier|avant-hier|demain|bientot|aujourd'hui|d'habitude|normalement|souvent|parfois|toujours|maintenant|recemment|autrefois|avant|plus tard|quelquefois|de temps en temps|chaque|pendant|d'abord|ensuite|puis|enfin|apres|quand|lorsque|a l'avenir|dans le futur|dans le passe|a l'age|en (?:ete|hiver|automne|vacances)|au printemps|au petit[- ]dejeuner|(?:le|la|les|l'|ce|cet|cette) ?(?:matin|midi|soir|apres-midi|week-?end|semaine|mois|annee|an|ete|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?\b|il y a \S+ (?:ans?|mois|semaines?|jours?)\b|(?:une|deux|trois) fois|tous les|toutes les|tout le temps|dans \S+ ans)/
const wantsInfinitive = /(?:^|[ '])(?:aiment|adorent|detestent|preferent|veux|veut|voulons|veulent|voulais|voudrais|voudrait|voudrions|vais|va|allons|vont|allais|dois|doit|devons|doivent|devais|devait|devrais|devrait|devrions|devraient|peux|peut|pouvons|peuvent|pouvais|pouvait|pourrais|pourrait|faut|faudrait|sais|espere|(?:aime|aimerai|aimerais|aimerait|adore|adorerais|deteste|prefere|prefererais)(?: (?:beaucoup|bien|assez))?|n'aime pas|(?:intention|envie|besoin|occasion|reve|essaie|essaye|decide|arrete|viens|risque|possible|important|essentiel|interdit|necessaire|permis|permet|evite|habitude) d(?:e|')|(?:droit) d(?:e|')|(?:aide|commence|apprends?|reussi|encourage) a)$/
const likesNoun = /(?:^|[ '])(?:voudrais|voudrait|voudrions|aimerais|aimerait|veux|veut|prefererais|aime|aimes|aiment|adore|adorent|deteste|detestent|prefere|preferent|n'aime pas|n'aime pas du tout|aime (?:beaucoup|bien|assez)|m'(?:interesse|inquiete|enerve|passionne)|me passionne)$/
const openInfinitive = /^(?:etre|avoir|visiter|acheter|porter|devenir|faire|voir|utiliser|prendre|mettre|rencontrer|aller|habiter|celebrer|fêter)$|^.+[er|ir|re] (?:a|en|avec|de|dans|comme)$/
const notInfinitive = /^(?:hier|premier|mer|mere|pere|frere|hiver|cher|livre|verre|chambre|montre|guerre|lettre|centre|theatre|notre|votre|autre|quatre|metier|papier|panier|danger|singulier|dernier|particulier|familier|noir|soir|avenir|plaisir|membre|nombre|arbre|semestre|genre|titre|desire|libre|propre|sincere|severe|rare|scolaire|populaire|solitaire|necessaire|ordinaire|agreable|fier|fiere|entier|amer|pire|cancer|dur|air|faire-part|fer|anniversaire|bibliothecaire|secretaire|notaire|veterinaire|militaire|infirmier|policier|cuisinier|ouvrier|plombier|serre|terre|biere|matiere|riviere|lumiere|ordinateur)\b/
const smallPreposition = /^(?:pres de|loin de|a cote de|en face de|a (?:gauche|droite) de|au bout de|derriere|devant|dans|sur|sous|entre|avec|chez|a|en|de|pour)$/
const detailStart = /^(?:avec|sans|chez|a|au|aux|en|dans|sur|sous|pres|loin|de|du|des|depuis|vers|jusqu'a|seul|seule|ensemble|dehors|ici|la-bas)(?: |$)|^(?:a l'|d')/
const determiner = /^(?:le|la|les|un|une|des|du|de la|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs|ce|cet|cette|ces|beaucoup de|trop de|peu de|plus de|moins de|assez de|plusieurs|quelques|deux|trois|quatre|cinq) |^(?:l'|de l'|d'|beaucoup d'|trop d')/
const degreeAlone = /^(?:tres|assez|vraiment|un peu|trop|plutot|super|totalement|extremement|vachement|si|tellement|hyper|plus|moins|aussi)$/
const personGloss = /^(?:my|your|his|her|our|the) (?:\S+ )?(?:mother|father|mum|dad|parents|brother|sister|brothers|sisters|stepfather|stepmother|step-?brother|step-?sister|uncle|aunt|cousins?|grandfather|grandmother|grandparents|friends?|girlfriend|boyfriend|family|teachers?|neighbours?|children|partner|people)$/
// Verbs that say something complete on their own.
const completeVerb = /^(?:nage|dors|dort|cours|court|fume|danse|chante|cuisine|voyage|travaille|pleure|ris|parle|pleut|neige|marche|bavarde|dansons|chantons|nageons|jeune|dessine|lis|mange pas|cours pas|bosse|patine|regardent|rient|sourit|chantent|dansent|courent|jouent|marchent|parlent)$/
const feminineEnding = /(?:tion|sion|te|ette|ence|ance|ure|ie|ee|ue|elle|esse|ade|ude|ille)s?$/

const isDescription = (fr, en) => en.split(/ (?:and|but|or) | ?\/ ?/).every(part => adjectiveGloss.test(part) || adjectiveEnding.test(part)) ||
  agreementForms(fr.replace(/\(.*/, '')).length > 0 && !determiner.test(fr) && !/^(?:an?|the|to|my) /.test(en)

function groupOf(fr, en) {
  const known = nounGroup(fr, en)
  if (known) return known
  if (/^(?:beaucoup|trop|peu|plus|moins|plusieurs|quelques|deux|trois|quatre|cinq|ces|nos|vos|leurs) /.test(fr)) return 'mp'
  if (/^(?:de la|cette) /.test(fr)) return 'f'
  if (/^(?:l'|de l'|notre |leur )/.test(fr)) return feminineEnding.test(fr) ? 'f' : 'm'
  return /s$/.test(fr) ? 'mp' : feminineEnding.test(fr) ? 'f' : 'm'
}
const personGroup = text => /^(?:c'|ce |j'|je |on |tu |ca )/.test(text) ? 'm' : /^(?:il\/elle|elle\/il)/.test(text) ? '' : /^ils/.test(text) ? 'mp' : /^elles/.test(text) ? 'fp' : /^elle/.test(text) ? 'f' : /^il/.test(text) ? 'm' : ''

const frenchTense = ({ fr }) => /\b(?:aurais|aurait|aurions|auraient) \S+e\b/.test(fr) ? 'past conditional'
  : /(?:^|[ '])\S+(?:rais|rait|rions|riez|raient)(?: |$)/.test(fr) ? 'conditional'
  : /(?:^|[ '])\S+(?:erai|irai|drai|vrai|tra|rrai|serai|aurai|ferai|era|ira|dra|erons|eront|iront)(?: |$)/.test(fr) ? 'future'
  : /(?:^|[ '])(?:ai|as|a|avons|avez|ont|suis|es|est|sommes|sont) (?:pas |jamais |deja |beaucoup )?\S*(?:e|es|i|is|it|u|us|ait)(?:\(e\))?(?: |$)/.test(fr) && /(?:^|[ '])(?:ai|as|a|avons|avez|ont|suis|es|est|sommes|sont) (?:pas |jamais |deja |beaucoup )?(?:\S+(?:e|es|ee|ees|e\(e\))|vu|lu|bu|pris|mis|fait|eu|ete|pu|du|dormi|fini|choisi|recu|voulu|couru|parti|sorti|venu|perdu|appris|ecrit|offert)(?: |$)/.test(fr) && !/(?:ai|a|as|ont) (?:une|le|envie|l')/.test(fr) ? 'past'
  : /(?:^|[ '])\S+(?:ais|ait|ions|aient)(?: |$)/.test(fr) && !/(?:^|[ '])(?:fait|plait|connais|sais|vais|satisfait|jamais|parfait)(?: |$)/.test(fr) ? 'past' : 'present'
const openerTime = ({ fr }) => /^si (?:j'avais|on avait|nous avions) \S*(?:u|e|is|it)\b(?! ans)/.test(fr) && !/avais (?:le|la|un|une|plus|beaucoup)/.test(fr) ? ['past conditional']
  : /^si .*(?:ais|ait|ions|aient)\b/.test(fr) ? ['conditional'] : /^s(?:i |'il)/.test(fr) ? ['present', 'future']
  : /^(?:hier|avant-hier|avant|autrefois|recemment|dans le passe)\b|dernier|derniere|passe\b|passee\b|^il y a|^(?:quand|lorsque|pendant que) (?:j'etais|j'avais|il etait|on etait)/.test(fr) ? ['past']
  : /^quand (?:je|j'|il|elle|on|nous) ?\S*(?:rai|ra|rons)\b/.test(fr) ? ['future', 'intention']
  : /^(?:demain|bientot|plus tard|a l'avenir|dans le futur|dans \S+ ans)|prochain/.test(fr) ? ['future', 'conditional', 'intention']
  : /^(?:maintenant|normalement|d'habitude|aujourd'hui|toujours|souvent|chaque|tous|toutes|en general|de nos jours)|^quand (?:il|je|j'ai)/.test(fr) ? ['present', 'intention', 'imperfect'] : null

const moreAdjectives = /^(?:too |very |so |really |quite )?(?:brilliant|loud|noisy|quiet|fair|unfair|awesome|awful|amazing|strict|rude|cool|warm|cosy|dirty|clean|safe|fast|slow|full|empty|free|busy|lively|crowded|spicy|salty|sweet|bitter)$/
const thirdPersonGloss = /^(?:use|uses|play|plays|eat|eats|drink|drinks|wear|wears|watch|watches|read|reads|buy|buys|have|has|share|shares|visit|visits|do|does|make|makes)$/

export function kindOfFrench({ fr, en, target }) {
  const say = (kind, extra) => ({ kind, ...extra })
  const infinitiveVerb = wantsInfinitive.test(fr) && !/^(?:l'|un|une|le|la|les) ?/.test(fr)
  if (/^quel(?:le)?s? \S+$/.test(fr) && !/\?/.test(target) || /!$/.test(target.trim())) return say('exclamation')
  if (causeAlone.test(fr) && (fr !== 'comme' || !/^(?:like|such|as)\b/.test(en))) return say('cause')
  if (/^bien que ce (?:soit|ne soit pas)$/.test(fr)) return say('causeBe', { group: 'm' })
  if (causeStart.test(fr)) {
    const rest = fr.replace(causeStart, '')
    if (/(?:fait|faisait)$/.test(rest)) return say('causeWeather')
    if (endsInBe.test(rest)) return say('causeBe', { group: personGroup(rest) })
    if (wantsInfinitive.test(rest)) return say('causeInfinitive', { likes: likesNoun.test(rest) })
    if (/^(?:il y a|j'ai|je n'ai pas de)$/.test(rest)) return say('causeVerb')
    return say('causeClause')
  }
  if (/^(?:pour|afin de|afin d')$/.test(fr)) return say(/^for$/.test(en) ? 'preposition' : 'purposeHead')
  if (/^(?:pour|afin de|afin d') ?(?:ne pas )?(?:me |se |m'|s')?\S+(?:er|ir|re|oir)\b/.test(fr) && !/^for\b/.test(en)) return say('purpose')
  if (/^(?:si |s'il)/.test(fr) && /^if\b/.test(en)) return say(wantsInfinitive.test(fr) && /, /.test(fr) ? 'infinitiveVerb' : 'condition')
  if (/^s'il (?:vous|te) plait$/.test(fr)) return say('please')
  if (/^(?:ca|cela)$/.test(fr) && /^(?:that|it|this)$/.test(en)) return say('noun', { group: 'm' })
  if (/^(?:puis|ensuite)$/.test(fr) && /^\p{Lu}/u.test(target)) return say('opener', { time: true })
  if (/^(?:et|ou|mais|et aussi|et puis|puis|ensuite|donc|et ensuite)$/.test(fr) && !/^so$/.test(en)) return say('link')
  if (/^(?:mais|et) (?:maintenant|aujourd'hui|avant|a l'avenir|plus tard|demain|hier)$/.test(fr)) return say('link', { opens: true })
  if (/^(?:et|mais|donc|alors) /.test(fr)) {
    const rest = fr.replace(/^\S+ /, '')
    if (/(?:porte|portent|[ ']a|ont)$/.test(rest) && subjectStart.test(rest)) return say('linkVerb')
    if (/^il y (?:a|avait)$/.test(rest)) return say('linkVerb')
    if (endsInBe.test(rest) || /^(?:je|il|elle|on) (?:le |la |les )?trouv\S*(?: (?:ca|cela))?$/.test(rest)) return say('linkBe', { group: /trouv/.test(rest) ? 'm' : personGroup(rest) })
    if (wantsInfinitive.test(rest)) return say('linkInfinitive')
    if (subjectStart.test(rest)) return say('linkClause')
  }
  if (/^qu(?:e|')$/.test(fr)) return say('than')
  if (/^(?:quelqu'un|une personne) qui$/.test(fr)) return say('someone')
  if (/^(?:quelqu'un|une personne) qui /.test(fr)) return say('someoneWho')
  if (/^(?:qui|ou) \S/.test(fr) && /^(?:who|which|that|where)\b/.test(en)) return say('relative')
  if (degreeAlone.test(fr)) return say('degree', { compares: /^(?:plus|moins|aussi)$/.test(fr) && /^(?:more|less|as)\b/.test(en) })
  if (viewpoint.test(fr)) return say('opener')
  if (/^ans?$/.test(fr)) return say('years', { number: fr === 'an' ? 's' : 'p' })
  if (/^un$/.test(fr) && /^(?:one|1)$/.test(en)) return say('number', { number: 's' })
  if (/^(?:mon|son) anniversaire$/.test(fr)) return say('birthday')
  if (/^est le$/.test(fr)) return say('dateBe')
  if (/^en train d(?:e |')/.test(fr)) return say('progress')
  if (/(?:^|[ '])(?:ai|as|a|avons|ont|avais) mal$/.test(fr)) return say('pain')
  if (/^ce (?:qui|que|qu').*(?:c'est|est)$/.test(fr)) return say('topicBe')
  if (/^ce (?:qui|que) /.test(fr)) return say('topic')
  if (/(?:^| )qu(?:e|')$/.test(fr)) return say('that', { alone: /^(?:c'est|est) que$/.test(fr), subjunctive: /(?:important|essentiel|necessaire|faut|veux|voudrais|souhaite) qu(?:e|')$/.test(fr) })
  if (subjectStart.test(fr) && /(?:etre|devenir)$/.test(fr)) return say('subjectBe', { group: 'm', person: true })
  if (/^(?:je|il|elle|on|nous) \S*trouv\S* (?:ca|cela)$/.test(fr)) return say('subjectBe', { group: 'm' })
  if (/^(?:me semble|me semblent|me parait)$/.test(fr)) return say('seems')
  if (/^l'idee d(?:e|')$/.test(fr)) return say('idea')
  if (/^(?:un|une|l'|le|la|les|des) ?(?:\S+ )?(?:avantages?|inconvenients?|desavantages?|problemes?|cotes? (?:positif|negatif))(?: d(?:e|'))?$/.test(fr)) return say('aspect')
  if (/^(?:mon|ma|mes) .*(?:serait|sera)$/.test(fr) && /(?:ideal|reves|parfait)/.test(fr)) return say('idealBe')
  if (infinitiveVerb && (subjectStart.test(fr) || /^(?:ne |me |m'|aim|ador|detest|prefer|veu|peu|doi|doiv|devr)/.test(fr))) return say('infinitiveVerb', { likes: likesNoun.test(fr), subject: subjectStart.test(fr), going: /(?:vais|va|allons|vont)$/.test(fr), number: /(?:ent|ont)$/.test(fr) ? 'p' : 's' })
  if (/ (?:voudrais|vais|dois|peux|envie de|intention de)$/.test(fr) && timeStart.test(fr)) return say('infinitiveVerb', { subject: true })
  if (timeStart.test(fr) && !/^(?:in|the|a) (?:\w+ )?(?:morning lesson|match)/.test(en) && !(/^(?:quand|lorsque)$/.test(fr)) && (!/^(?:apres|avant|pendant)$/.test(fr) || /^\p{Lu}/u.test(target))) return say('opener', { time: true })
  if (/^il (?:est|etait)$/.test(fr) && /^it\b/.test(en)) return say('subjectBe', { group: 'm' })
  if (beAlone.test(fr) && !/^(?:suis|es|sommes)$/.test(fr)) return say('be', { number: /(?:sont|aient|ont|ont pas|sont pas)$/.test(fr) ? 'p' : 's' })
  if (endsInBe.test(fr) && (subjectStart.test(fr) || determiner.test(fr))) return say('subjectBe', { group: subjectStart.test(fr) ? personGroup(fr) : groupOf(fr, en), named: !subjectStart.test(fr), favourite: /(?:prefere|favori|ideal)/.test(fr), it: /^(?:c'|ce )/.test(fr), person: /^(?:il|elle|je|on|nous|ils|tu)\b/.test(fr) })

  if (subjectStart.test(fr)) {
    const bare = fr.replace(new RegExp('^(?:' + pronoun + ')'), '').trim()
    if (/^il (?:n')?y (?:a|avait|aura)(?: (?:pas|plus|beaucoup|trop|peu|assez|plein) d(?:e|'))?(?: aussi)?$|^il n'y a (?:pas|plus)$/.test(fr)) return say('openVerb', { exists: true, bareNoun: / d(?:e|')$/.test(fr) })
    if (likesNoun.test(fr)) return say('infinitiveVerb', { likes: true, subject: true })
    if (/(?:porte|portons|portent|portais)$/.test(bare)) return say('openVerb', { wears: true })
    if (/ (?:avec|contre)$/.test(fr) && !/habite/.test(fr)) return say('withPerson')
    if (/^(?:habite|vis|vit|habitons|habitais|habiterais|habiterai|vivrais|suis alle(?:\(e\)|e)?|est alles|sommes alles|suis reste(?:\(e\))?|vais)(?: (?:a|dans|en|au))?$|(?:habiter|vivre|aller)(?: (?:a|dans|en))?$/.test(bare)) return say('placeVerb', { open: !/ (?:a|dans|en|au)$/.test(fr), inside: / (?:dans|en)$/.test(fr) })
    if (/ comme$/.test(fr)) return say('jobVerb')
    if (/^(?:me|m'|te|se|s'|nous) ?\S+(?:\(e\))?$/.test(bare) || completeVerb.test(bare)) return say('clause')
    if (/^\S+$/.test(bare) || /^(?:n'|ne )\S+ (?:pas|jamais|plus|rien)(?: d(?:e|'))?$/.test(bare) || /^(?:ai|as|a|avons|avez|ont|n'ai pas|n'ai jamais) \S+$/.test(bare) || / (?:de|a|en|sur|pour|dans)$/.test(fr)) {
      return say('openVerb', { bareNoun: /^(?:ne |n')\S+ (?:pas|plus|jamais)/.test(bare) || / d(?:e|')$/.test(fr), food: /^(?:ne |n')?(?:(?:ai|as|a|avons|ont) )?mang/.test(bare) || /^(?:ne )?fum/.test(bare) ? 'food' : /^(?:ne |n')?(?:(?:ai|as|a|avons|ont) )?(?:boi|bu|buv)/.test(bare) ? 'drink' : '' })
    }
    // "Je voudrais réserver" still needs a thing: a room, a table.
    if (/(?:er|ir|re)$/.test(fr) && /\b(?:book|reserve|buy|order|have|visit|see|try|rent|hire|use)$/.test(en)) return say('openVerb', { food: '' })
    return say('clause')
  }
  if (determiner.test(fr) && /\S+ (?:est|sont|a|ont|peut|peuvent|etait|fait|font|doit|doivent|coute|coutent) \S/.test(fr) && !/^(?:de|du|des) /.test(fr)) return say('clause')
  if (/^(?:me|m'|te|t'|se|s'|ne|n'|aime|deteste|a|est|sait|fait|joue|travaille|ecoute|respecte|partage|gagne)(?= |$)|^(?:m'|t'|s'|n')/.test(fr) && !/^a (?:l'|la|cote)/.test(fr) && !/^(?:me|m'|se|s'|ne pas) ?\S+(?:er|ir|re)\b/.test(fr) && (bareVerbGloss.test(en) || /^(?:\S+s|can) (?:me|to|with|my|at|a|the)\b/.test(en) || subjectGloss.test(en))) return say('predicate')
  if (/^pour (?:une|un|deux|trois|quatre|cinq|\d+|toute|le) /.test(fr) && /^for\b/.test(en)) return say('detail')
  if (/^(?:de (?!l')|d')\S+$/.test(fr) && !/^(?:of|from|by|to)\b/.test(en)) return say('noun', { group: 'm', bare: true })
  if (/^(?:allez|tournez|traversez|continuez|montez|descendez) \S/.test(fr)) return say('other')
  if (/^(?:prenez|traversez|passez|prends|traverse)$/.test(fr)) return say('command')
  if (smallPreposition.test(fr)) return say('preposition', { ofPlace: / de$/.test(fr) })
  if (determiner.test(fr) || /^[ld]'/.test(fr)) {
    const group = groupOf(fr, en)
    if (/^(?:de|du|des|d')/.test(fr) && /^(?:of|from) /.test(en)) return say('ofNoun')
    if (/^au |^aux |^a la /.test(fr)) return say('detail')
    if (place.test(en) && !/^(?:de|du|des)\b/.test(fr)) return say('noun', { group, country: true })
    return say(personGloss.test(en) ? 'person' : 'noun', { group, body: bodyPart.test(en) })
  }
  if (/^(?:a la|au|aux|a l'|a mes?)/.test(fr) && bodyPart.test(en) && !/(?:left|right|back of)/.test(en)) return say('body')
  if (/ people$/.test(en) && !/ /.test(fr)) return say('noun', { group: 'mp', bare: true })
  if (moreAdjectives.test(en)) return say('adjective')
  if (/^\S+(?:e|es|ent|ont|t|a)$/.test(fr) && !/re$/.test(fr) && (bareVerbGloss.test(en) || thirdPersonGloss.test(en)) && !/^to /.test(en) && !/ /.test(en) && !adjectiveGloss.test(en)) return say('infinitiveVerb', { likes: true, thing: true, number: /(?:ent|ont)$/.test(fr) ? 'p' : 's' })
  if (detailStart.test(fr) && !(adjectiveGloss.test(en) && /^(?:seul|seule)$/.test(fr) === false && /^en (?:forme|bonne)/.test(fr))) return say('detail', { going: /^(?:a|au|aux|en|chez)\b/.test(fr) })
  if (/^en (?:bonne|forme|mauvaise)/.test(fr)) return say('adjective', { group: '' })
  if (occupations.test(en)) return say('job')
  if (adjectiveGloss.test(en) || isDescription(fr, en) && !/^(?:me |se |s'|m')?\S+(?:er|ir)( |$)/.test(fr)) return say('adjective')
  if (/^(?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)$/.test(fr)) return say('month')
  if (/^(?:premier|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt.*|trente.*|dix-.*|\d+)$/.test(fr)) return say('number', { number: 'p' })
  if (/^(?:ne pas |bien |mieux |mal |plus |moins |toujours )?(?:me |m'|se |s'|y |te |nous )?\p{L}+(?:er|ir|re|oir)(?= |$)/u.test(fr) && !notInfinitive.test(fr) && !subjectGloss.test(en)) return say('infinitive', { open: openInfinitive.test(fr), being: /^(?:etre|devenir)$/.test(fr) })
  if (jobGloss.test(en)) return say('job')
  if (functionWord.test(en)) return say('other')
  if (/^\p{Lu}/u.test(target) && fr.split(' ')[0] === en.split(' ')[0]) return say('name')
  if (/^[\p{L}'-]+(?: [\p{L}'-]+){0,3}$/u.test(fr) && !bareVerbGloss.test(en)) return say('noun', { group: groupOf(fr, en), bare: true })
  return say('other')
}

const fitsGroup = (adjective, group) => {
  if (!group || /[/(]/.test(adjective.fr)) return true
  const word = adjective.fr.split(/ (?:et|mais) /).at(-1).split(' ').at(-1)
  const forms = agreementForms(word)
  return !forms.length || forms.includes(group)
}
// Beauty, age, goodness and size: these go before the noun.
const goesBefore = /^(?:grand|grande|petit|petite|beau|belle|bon|bonne|joli|jolie|nouveau|nouvelle|vieux|vieille|mauvais|mauvaise|gros|grosse|jeune)$/
const splitArticle = /^(un|une|le|la|mon|ma|son|sa|notre)\s+(.+)$/i
const byGroup = list => [...Map.groupBy(list, entry => entry.group ?? '').values()]
const plural = entry => /p$/.test(entry.group ?? '')
const drink = /\b(?:hot chocolate|smoothies?|squash|water|juice|milk|coffee|tea|lemonade|drinks?|wine|beer|alcohol|coke|soda)\b/

export function frenchStructureRows(source) {
  const entries = source.map(entry => {
    const base = { id: entry.id, target: entry.originalTarget ?? entry.target, english: entry.english, fr: entry.fr, en: entry.en }
    return { ...base, ...kindOfFrench(base) }
  })
  const of = (...kinds) => entries.filter(entry => kinds.includes(entry.kind))
  const cause = of('cause')
  const link = of('link')
  const details = of('detail')
  const adjectives = of('adjective')
  const degrees = of('degree')
  const strength = degrees.filter(entry => !entry.compares)
  // A noun with no article only fits after de or as a name, such as Noël.
  const bareNouns = of('noun').filter(entry => entry.bare && !/^\p{Lu}/u.test(entry.target))
  const nouns = of('noun', 'person').filter(entry => !bareNouns.includes(entry))
  const people = of('person')
  const jobs = of('job')
  const infinitives = of('infinitive').filter(entry => !entry.open)
  const openInfinitives = of('infinitive').filter(entry => entry.open)
  const clauses = of('clause')
  const purposes = of('purpose')
  const thats = of('that').filter(entry => !entry.alone && !entry.subjunctive)
  const aloneThat = of('that').filter(entry => entry.alone)
  const primary = list => {
    const end = [...cause, ...of('causeBe', 'causeClause', 'causeInfinitive', 'purposeHead', 'linkBe', 'linkVerb', 'linkInfinitive')].sort((a, b) => a.id - b.id)[0]
    const early = end ? list.filter(entry => entry.id < end.id) : list
    return early.length ? early : list
  }

  function openings(used, { first = 0, tense } = {}) {
    const free = list => without(list, used).filter(entry => !tense || !openerTime(entry) || openerTime(entry).includes(tense))
    const list = [[]]
    const openers = free(of('opener'))
    const conditions = free(of('condition'))
    if (openers.length) list.push([cell('time', openers.map(entry => ({ ...entry, card: { commaAfter: entry.time !== true || /^(?:quand|lorsque)/.test(entry.fr) } })))])
    if (conditions.length) list.push([cell('time', conditions.map(entry => ({ ...entry, card: { commaAfter: true } })))])
    if (thats.length) list.push([cell('opinion', free(thats))])
    const goals = free(purposes).filter(entry => entry.id < Math.min(...used))
    if (goals.length && !first) list.push([cell('purpose', goals.map(entry => ({ ...entry, card: { commaAfter: true } })))])
    const where = details.filter(entry => /^(?:dans|en|a|au|chez) /.test(entry.fr) && entry.id < Math.min(...used))
    if (where.length) list.push([cell('place', free(where))])
    return list.filter(parts => parts.every(part => part.entries.length))
  }

  function endings(used, { group = 'm', detail = true } = {}) {
    const free = list => without(list, used)
    const list = [[]]
    const some = (...parts) => { if (parts.every(part => part.entries.length)) list.push(parts) }
    const usable = details.filter(entry => !/^(?:de|du|des|d') ?/.test(entry.fr))
    const where = detail === 'any' ? usable : detail ? usable.filter(entry => !entry.going || /^chez /.test(entry.fr)) : []
    if (where.length && !used.some(id => details.some(entry => entry.id === id))) some(cell('detail', free(where)))
    const reasons = []
    if (cause.length) {
      const after = later(free([...clauses, ...entries.filter(entry => entry.kind === 'subjectBe' && false)]), cause[0])
      reasons.push([cell('reason', cause), cell('reasonPart', after)])
      const bes = free(of('subjectBe')).filter(entry => entry.id > cause[0].id)
      for (const be of bes) reasons.push([cell('reason', cause), cell('reason', [be]), cell('reasonPart', later(free(adjectives), be).filter(entry => fitsGroup(entry, be.it ? 'm' : be.group)))])
      const wants = free(of('infinitiveVerb')).filter(entry => entry.id > cause[0].id)
      if (wants.length) reasons.push([cell('reason', cause), cell('reason', wants), cell('reasonPart', later(free(infinitives), wants[0]))])
    }
    for (const same of byGroup(of('causeBe'))) {
      const fitting = later(free([...adjectives, ...(same[0].group ? jobs : [])]), same[0]).filter(entry => fitsGroup(entry, same[0].group))
      reasons.push([cell('reason', same), cell('reasonPart', fitting)])
      if (strength.length) reasons.push([cell('reason', same), cell('degree', free(strength)), cell('reasonPart', fitting)])
    }
    reasons.push([cell('reason', of('causeWeather')), cell('reasonPart', later(free(adjectives), of('causeWeather')[0]))])
    reasons.push([cell('reason', of('causeClause'))])
    for (const head of of('causeInfinitive')) {
      reasons.push([cell('reason', [head]), cell('reasonPart', later(free(infinitives), head))])
      if (head.likes) reasons.push([cell('reason', [head]), cell('reasonPart', later(free(nouns), head))])
    }
    for (const head of of('causeVerb')) reasons.push([cell('reason', [head]), cell('reasonPart', later(free(nouns), head))])
    for (const parts of reasons) some(...parts)
    for (const same of byGroup(of('linkBe'))) some(cell('link', same), cell('extra', later(free(adjectives), same[0]).filter(entry => fitsGroup(entry, same[0].group))))
    for (const head of of('linkInfinitive').filter(entry => likesNoun.test(entry.fr))) some(cell('link', [head]), cell('extra', free(nouns).filter(entry => entry.id > head.id)))
    for (const head of of('linkInfinitive')) some(cell('link', [head]), cell('extra', later(free(infinitives), head)))
    for (const head of of('linkVerb')) some(cell('link', [head]), cell('extra', later(free(nouns), head)))
    some(cell('link', of('linkClause')))
    some(cell('link', of('relative')))
    if (of('purposeHead').length) some(cell('purpose', of('purposeHead')), cell('extra', later(free([...infinitives, ...openInfinitives.filter(() => false)]), of('purposeHead')[0])))
    some(cell('purpose', free(purposes).filter(entry => entry.id > Math.min(...used))))
    some(cell('link', free(of('condition')).filter(entry => entry.id > Math.max(...used))))
    some(cell('comment', of('exclamation', 'please')))
    if (where.length && detail) for (const tail of list.filter(parts => parts.length && parts.length < 3 && parts[0].slot !== 'detail')) {
      if (!used.some(id => details.some(entry => entry.id === id))) list.push([cell('detail', free(where)), ...tail])
      if (list.length > 40) break
    }
    return list.filter(parts => parts.every(part => part.entries.length))
  }
  // "Je veux" and "j'ai l'intention de" are present in form but also suit a time phrase about the future.
  const tenseOf = entry => { const tense = frenchTense(entry); return tense === 'present' && entry.kind === 'infinitiveVerb' && !entry.likes ? 'intention' : tense }
  const dated = [...of('opener', 'condition')].some(openerTime)
  const { rows, add, sentences } = rowBuilder(openings, endings, dated ? { tenseOf } : {})

  // 1. Verb + infinitive, verb + infinitive + noun
  const wanting = primary(of('infinitiveVerb').filter(entry => entry.subject))
  sentences('Verb + infinitive', [cell('verb', wanting), cell('infinitive', infinitives.length ? primary(infinitives) : [])])
  sentences('Verb + infinitive + noun', [cell('verb', wanting), cell('infinitive', primary(openInfinitives.filter(entry => !entry.being))), cell('object', nouns)])
  sentences('Wanting to be', [cell('verb', wanting), cell('infinitive', openInfinitives.filter(entry => entry.being)), cell('object', [...jobs, ...adjectives.filter(entry => fitsGroup(entry, 'm'))])])
  const joiner = link.find(entry => !entry.opens && /^(?:et|ou)$/.test(entry.fr))
  if (joiner) sentences('Verb + two activities', [cell('verb', wanting), cell('infinitive', infinitives.filter(entry => entry.id < joiner.id)), cell('link', [joiner]), cell('extra', infinitives.filter(entry => entry.id > joiner.id))], { closed: true })
  sentences('Going somewhere', [cell('verb', wanting.filter(entry => entry.going)), cell('detail', details.filter(entry => entry.going))], { detail: true })

  // 2. Liking + noun, with the reason
  sentences('Opinion of a thing', [cell('verb', wanting.filter(entry => entry.likes)), cell('object', primary(nouns))])
  const others = of('infinitiveVerb').filter(entry => !entry.subject)
  for (const number of ['s', 'p']) {
    const who = nouns.filter(entry => (plural(entry) ? 'p' : 's') === number)
    const verbs = others.filter(entry => entry.number === number)
    if (verbs.length) {
      sentences('Person + verb + noun', [cell('subject', who.filter(entry => entry.id < verbs[0].id)), cell('verb', verbs.filter(entry => entry.likes)), cell('object', nouns.filter(entry => entry.id > verbs[0].id))])
      sentences('Person + verb + infinitive', [cell('subject', who), cell('verb', verbs.filter(entry => !entry.thing)), cell('infinitive', infinitives)])
    }
    const statements = of('predicate').filter(entry => (/^(?:\S+ent|ont|sont|font)\b/.test(entry.fr) ? 'p' : 's') === number)
    if (!of('someone').length) sentences('Subject + statement', [cell('subject', who), cell('verb', statements)])
  }

  // 3. Verb + noun, with a matching description
  const openVerbs = primary(of('openVerb'))
  for (const verbs of Map.groupBy(openVerbs, entry => [entry.food, entry.exists, entry.wears, entry.bareNoun].join()).values()) {
    const [verb] = verbs
    // After ne … pas the noun follows de, or its article turns into de when the cards join.
    const pool = primary(verb.bareNoun && bareNouns.length ? bareNouns : nouns).filter(entry => verb.food === 'drink' ? drink.test(entry.en) : verb.food === 'food' ? !drink.test(entry.en) && entry.kind !== 'person' : true)
    sentences('Verb + noun', [cell('verb', verbs), cell('object', pool)])
    // Nouns pasted after "à côté de" are landmarks, not the thing being described.
    const landmark = of('preposition').find(entry => entry.id > verbs[0].id)
    for (const group of byGroup(pool.filter(entry => entry.kind !== 'person' && !(landmark && entry.id > landmark.id)))) {
      const reason = of('causeBe', 'linkBe')[0]
      const near = reason ? adjectives.filter(entry => entry.id < reason.id) : adjectives
      const fitting = later(near, group[0]).filter(entry => fitsGroup(entry, group[0].group))
      sentences('Verb + noun + description', [cell('verb', verbs), cell('object', group), cell('quality', fitting.filter(entry => !goesBefore.test(entry.fr)).map(entry => ({ ...entry, card: { englishBeforeNoun: !/ /.test(entry.fr) } })))], { family: 'description', variant: group[0].group })
      const early = fitting.filter(entry => goesBefore.test(entry.fr))
      const split = group.map(entry => ({ entry, fr: splitArticle.exec(entry.target), en: /^(an?|the|my|his|her|our)\s+(.+)$/i.exec(entry.english) })).filter(item => item.fr && item.en)
      if (early.length) for (const same of Map.groupBy(split, item => item.fr[1].toLowerCase()).values()) {
        const [first] = same
        // "an apple" becomes "a big apple", so the English article is a before these adjectives.
        const article = { ...first.entry, ids: same.map(item => item.entry.id), target: first.fr[1], english: /^an?$/i.test(first.en[1]) ? 'a' : first.en[1] }
        sentences('Verb + noun + description', [cell('verb', verbs), cell('article', [article]), cell('quality', early), cell('object', same.map(({ entry, fr, en }) => ({ ...entry, target: fr[2], english: en[2] })))], { family: 'early description', variant: first.fr[1].toLowerCase() })
      }
    }
    const small = of('preposition').filter(entry => entry.id > verbs[0].id)
    if (small.length) sentences('Where something is', [cell('verb', verbs), cell('object', pool.filter(entry => entry.id < small[0].id)), cell('detail', small), cell('extra', nouns.filter(entry => entry.id > small[0].id))], { closed: true })
    if (joiner) sentences('Verb + two nouns', [cell('verb', verbs), cell('object', pool.filter(entry => entry.id < joiner.id)), cell('link', [joiner]), cell('extra', pool.filter(entry => entry.id > joiner.id))], { closed: true })
  }

  sentences('Instructions', [cell('verb', of('command')), cell('object', nouns)], { detail: 'any' })

  // 4. Descriptions
  const describing = primary(of('subjectBe'))
  for (const verbs of byGroup(describing)) {
    const [{ group }] = verbs
    const fitting = primary(adjectives).filter(entry => fitsGroup(entry, group))
    const words = verbs.every(entry => entry.it) ? fitting : [...fitting, ...jobs]
    sentences('Describing', [cell('verb', verbs), cell('quality', words)])
    if (strength.length) sentences('Describing with a degree word', [cell('verb', verbs), cell('degree', strength), cell('quality', words)])
    if (joiner) sentences('Two descriptions', [cell('verb', verbs), cell('quality', words.filter(entry => entry.id < joiner.id)), cell('link', [joiner]), cell('extra', words.filter(entry => entry.id > joiner.id))], { closed: true })
    const named = verbs.filter(entry => entry.favourite || entry.it)
    if (named.length) sentences('Naming a favourite or idea', [cell('verb', named), cell('object', [...nouns, ...of('name')])])
    sentences('Where someone is', [cell('verb', verbs.filter(entry => entry.person)), cell('detail', details)], { detail: false })
  }
  for (const verbs of byGroup(of('be').map(entry => ({ ...entry, group: entry.number })))) {
    for (const topics of byGroup(nouns.filter(entry => (plural(entry) ? 'p' : 's') === verbs[0].number))) {
      const early = topics.filter(entry => entry.id < verbs[0].id)
      if (!early.length) continue
      const group = topics[0].group
      const fitting = primary(adjectives).filter(entry => fitsGroup(entry, group))
      sentences('Subject + is + description', [cell('subject', early), cell('verb', verbs), cell('quality', fitting)])
      if (strength.length) sentences('Subject + is + description', [cell('subject', early), cell('verb', verbs), cell('degree', strength), cell('quality', fitting)])
      const than = of('than')
      const second = nouns.filter(entry => entry.country === early[0].country)
      if (than.length) add('Comparing two things', [cell('subject', early), cell('verb', verbs), cell('degree', degrees.filter(entry => entry.compares)), cell('quality', fitting), cell('link', than), cell('extra', second)], { max: 6 })
      const small = of('preposition').filter(entry => entry.id > verbs[0].id)
      if (small.length) add('Where something is', [cell('subject', early), cell('verb', verbs), cell('detail', small), cell('object', nouns.filter(entry => entry.id > small[0].id))], { priority: 5 })
      sentences('Where something is', [cell('subject', early), cell('verb', verbs), cell('detail', details)], { detail: false })
    }
    if (infinitives.length) sentences('Activity + is + description', [cell('subject', infinitives.filter(entry => entry.id < verbs[0].id)), cell('verb', verbs), cell('quality', adjectives.filter(entry => fitsGroup(entry, 'm')))])
  }

  // 5. Whole clauses
  const main = primary(clauses)
  if (main.length) sentences('Complete action', [cell('verb', main)], { detail: 'any' })
  for (const joinWith of link) {
    const [before, after] = [clauses.filter(entry => entry.id < joinWith.id), clauses.filter(entry => entry.id > joinWith.id)]
    sentences('Two actions', [cell('verb', before), cell('link', [joinWith]), cell('extra', after)], { closed: true })
    const wants = of('infinitiveVerb').filter(entry => entry.id > joinWith.id)
    if (wants.length) sentences('Then and now', [cell('verb', before), cell('link', [joinWith]), cell('extra', wants), cell('infinitive', later(infinitives, wants[0]))], { closed: true })
  }

  // 6. Places, jobs and people
  for (const verb of of('placeVerb')) {
    const same = of('placeVerb').filter(entry => entry.open === verb.open)
    sentences('Living or going somewhere', verb.open ? [cell('verb', same), cell('detail', details)] : [cell('verb', same), cell('object', primary(nouns).filter(entry => entry.kind !== 'person' && !(of('linkVerb')[0]?.id < entry.id)))], { detail: verb.open ? false : 'any' })
  }
  sentences('Working as', [cell('verb', of('jobVerb')), cell('object', jobs)])
  sentences('Verb + person', [cell('verb', of('withPerson')), cell('object', people.length ? people : nouns)])
  // 7. Ideas and arguments
  const seems = of('seems')
  for (const lead of [null, 'opener']) {
    const start = lead ? [cell('time', of('opener').map(entry => ({ ...entry, card: { commaAfter: true } })))] : []
    if (seems.length) add('Giving a view of an idea', [...start, cell('object', of('idea')), cell('infinitive', infinitives), cell('verb', seems), cell('quality', later(adjectives, seems[0]).filter(entry => fitsGroup(entry, 'f')))])
    const claims = [...clauses, ...of('causeClause').filter(() => false)]
    add('Advantages and disadvantages', [...start, cell('subject', of('aspect')), ...(of('ofNoun').length ? [cell('object', of('ofNoun'))] : of('aspect').every(entry => !/ d(?:e|')$/.test(entry.fr)) && nouns.some(entry => /^(?:des|du|de la|de l') ?/.test(entry.fr)) ? [cell('object', nouns.filter(entry => /^(?:des|du|de la|de l') ?/.test(entry.fr)))] : of('aspect').some(entry => / d(?:e|')$/.test(entry.fr)) ? [cell('object', nouns)] : []), cell('link', aloneThat), cell('extra', claims)], { priority: 5 })
  }
  sentences('What matters most', [cell('subject', of('topicBe')), cell('object', primary(nouns))])
  sentences('What matters most', [cell('subject', of('topic')), cell('link', aloneThat), cell('extra', clauses)], { closed: true })
  sentences('Ideal person', [cell('subject', of('idealBe')), cell('link', of('someone')), cell('verb', of('predicate'))])
  sentences('Ideal person', [cell('subject', of('idealBe')), cell('link', of('someoneWho'))])
  sentences('What someone is like', [cell('link', of('someone')), cell('verb', of('predicate'))], { closedStart: true })
  sentences('Describing an ideal', [cell('subject', of('idealBe')), cell('quality', adjectives)])
  // After il faut que the verb changes, so future and indicative clauses stay with j'espère que.
  const that = of('that').filter(entry => !entry.alone)
  for (const same of Map.groupBy(that, entry => entry.subjunctive).values()) {
    const known = clauses.filter(entry => subjunctive.test(entry.fr))
    const fitting = same[0].subjunctive ? known : clauses.filter(entry => !known.includes(entry))
    add(same[0].subjunctive ? 'Necessity' : 'Opinion and statement', [cell('opinion', same), cell('verb', fitting)])
  }
  // 8. Pain, actions in progress, dates
  sentences('Pain', [cell('verb', of('pain')), cell('object', [...of('body'), ...details.filter(entry => bodyPart.test(entry.en))])], { detail: false })
  const doing = describing.filter(entry => entry.person)
  sentences('Action in progress', [cell('verb', doing), cell('infinitive', of('progress'))])
  for (const years of of('years')) add('Age', [cell('verb', of('openVerb').filter(entry => /(?:^|[ '])(?:ai|a|as)$/.test(entry.fr))), cell('degree', of('number').filter(entry => entry.number === years.number)), cell('object', [years])], { priority: 5 })
  add('Date', [cell('subject', of('birthday')), cell('verb', of('dateBe')), cell('degree', of('number')), cell('object', of('month'))], { priority: 5 })
  return rows
}
const subjunctive = /(?:^|[ '])(?:soit|soient|ait|aient|fasse|fassent|puisse|puissent|aille|aillent|(?:nous|vous) \p{L}+i(?:ons|ez))(?: |$)/u
