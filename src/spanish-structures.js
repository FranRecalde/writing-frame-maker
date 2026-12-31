// General Spanish sentence patterns. Each phrase is given a grammatical kind from its form and its
// English meaning, then the patterns below say which kinds can follow each other.
// To add a structure: teach `kindOf` to recognise the phrase, or add a line in `structureRows`.

const words = text => new RegExp('^(?:' + text.trim().replace(/\s+/g, ' ').replace(/ \| /g, '|') + ')$')

const causeHead = /^(?:porque|ya que|dado que|puesto que|visto que|como resultado de|debido a|gracias a|a causa de)$/
const causeStart = /^(?:porque|ya que|dado que|puesto que|visto que) (?=\S)/
const copula = '(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian|esta|estan|estaba|estaban|parece|parecen|soy|eres|somos|estoy|estas|estamos)'
const endsInCopula = new RegExp('(?:^| )' + copula + '$')
const copulaAlone = new RegExp('^(?:no )?' + copula + '$')
const determiner = /^(?:el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus|nuestr[oa]s?|est[ea]|est[oa]s|muchisim[oa]s?|much[oa]s?|poc[oa]s?|demasiad[oa]s?|otr[oa]s?|algun[oa]s?|vari[oa]s|tod[oa]s?|mas|menos|tres|dos|cuatro|cinco|seis)(?=\/| |$)/
const determinerAlone = /^(?:su|sus|mi|mis|un|una|unos|unas|muchos|muchas|pocos|pocas|varios|varias|algunos|algunas)$/
const wholeNumber = /^(?:un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|treinta|cuarenta|cincuenta)$/
const month = /^(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)$/
const degree = /^(?:muy|bastante|tan|demasiado|un poco|super|mas|menos|sumamente|realmente|totalmente|increiblemente|extremadamente|verdaderamente)$/
const degreeStart = /^(?:muy|bastante|tan|demasiad[oa]s?|un poco|super|mas|menos|sumamente|increiblemente) \S+/
const link = /^(?:y|e|o|pero|y tambien|ademas de|asi que|por eso|sin embargo|despues|luego|finalmente|tal como)$/
const linkStart = /^(?:y|e|o|pero|asi que|por eso) (?=\S)/
const sequence = /^(?:despues|luego|finalmente|primero|entonces|mas tarde)$/
const clock = /^(?:a (?:la una|las (?:\d|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci|veint))|a mediodia|a medianoche)/
const exclamation = /^¡|^que (?:suerte|pena|lastima|guay|fastidio|divertido|pesado|interesante|horror|rollo|asco)$/
const preposition = /^(?:con|sin|en|a|al|a la|a los|a las|del|de|desde|hasta|hacia|por|cerca|lejos|entre|sobre|juntos|juntas|solo\/a|solo|sola)(?: |$)/
const openPreposition = /^(?:en|a|de|con|por|cerca de|lejos de|al lado de|a la izquierda de|a la derecha de|enfrente de|detras de|delante de|entre)$/
const viewpoint = /^(?:a mi (?:modo de ver|juicio|parecer)|en mi opinion|desde mi punto de vista|segun \S.*|para mi|ademas|es mas|hoy en dia|actualmente|recientemente|en la foto|alli|aqui|por un lado|por otro lado|en general|sin duda)$/
const timeStart = /^(?:hoy|ayer|anoche|manana|antes|despues|primero|luego|normalmente|generalmente|siempre|casi siempre|nunca|jamas|raramente|apenas|a veces|a menudo|de vez en cuando|todos los dias|cada|durante|cuando|hace (?:un|una|dos|tres|unos|unas) |en el futuro|en el pasado|en mi tiempo libre|el primer dia|el segundo dia|el ultimo dia|(?:por|de) la (?:manana|tarde|noche)|(?:el|los|la|las) (?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?|fin(?:es)? de semana|ano(?! nuevo)|mes|semana(?! santa)|verano|invierno|proxim[oa])|como resolucion)(?=[ /,]|$)/
const condition = /^(?:si \S|cuando sea |cuando tenga |despues de \p{L}+[aei]r\b)/u
const queOpener = /(?:^| )que$/
const infinitive = /^(?:no )?(?:ir|[\p{L}]+[aei]r)(?:me|te|se|nos|os|lo|la|los|las)?(?=[ /,]|$)/u
const notInfinitive = /^(?:influencer|cancer|lider|modernos|ligeros|otros|mar|mujer|lugar|taller|familiar|cualquier|mejor|peor|super|ayer|popular|regular|particular|solar|escolar|azucar|hogar|bar|flor|antes|militar)(?= |$)/
const gerund = /^\p{L}+(?:ando|iendo|yendo)(?:me|te|se|nos|os|lo|la)?(?= |$)/u
export const subjectGloss = /^(?:i|you|he|she|it|we|they|he ?\/ ?she|he\/she\/it|there|one|people|who|nobody|any person|nobody|my \p{L}+ (?:is|are|was|has|have|will|would))(?: |'|’)/u
// Third-person verbs may be glossed without a pronoun, for example "prefiere = prefers".
export const bareVerbGloss = /^(?:(?:not|really|never|always) )?(?:has|have|had|is|are|was|were|likes?|loves?|hates?|prefers?|admires?|causes?|wears?|lives?|shouldn't|shouldn’t|should|allows?(?: you)?|would|will|used to|seems?(?: to me)?|works?|suffer|earns?|makes?|does|doesn’t|doesn't|supports|listens|knows|accepts|gives|criticis\p{L}+|judges|gets on|do|spread|draw|raise|encourage|give|help)(?= |$)/u
// Verb forms glossed by meaning only, such as "Me encanta = I love".
const likeVerb = /^(?:no )?(?:me|te|le|nos|os|les) (?:gusta|encanta|interesa|apasiona|chifla|fascina|mola|importa|preocupa)(?:n|ba|ban|ria|rian)?$/
const feelingVerb = /^(?:no )?(?:odio|odia|detesto|prefiero|prefiere|prefieren|preferia|prefieria|preferiria|aguanto|adoro|quiero|quiere)$/
const infinitiveVerb = /^(?:no )?(?:suelo|sueles|suele|solemos|suelen|solia|soliamos|solian|debo|debes|debe|debemos|deberia|deberias|deberian|deberiamos|puedo|puedes|puede|podemos|pueden|podria|podriamos|pudiera|se puede|se pueden|quisiera|quiero|quiere|queremos|necesito|necesitas|necesita|necesitamos|intento|hace falta|(?:me|te|nos|le|les) permiten?|es necesario|es importante|es imprescindible|nunca quiero|tuve que|tuvimos que|.*(?:tengo|tienes|tiene|tenemos|tienen|tenia|hay) que|.*(?:voy|vas|va|vamos|van|iba|ibamos|iban) a|.* solian|si .*, me gustaria|.* deberian?|.*(?:intencion|ganas|riesgo) de|.*(?:acab|dej|trat|termin)\p{L}+ de|.*(?:sonado|sueno|pienso) (?:con|en)|.*(?:aprend|empez|comenz|empiez|ayud|empec)\p{L}* a)$/u
const oneWordActions = /^(?:no |nunca |ya no )?(?:bailo|bailamos|canto|cantamos|cocino|cocinamos|dibujo|pinto|nado|nadamos|rezo|rezamos|ayuno|ayunamos|descanso|descansamos|corro|corremos|leo|leemos|trabajo|trabajamos|viajo|fumo|fumaba|duermo|dormi|bebo alcohol|costo|llueve|nieva)$/
const drink = /\b(?:water|juice|milk|coffee|tea|lemonade|soft drinks?|fizzy drinks?|drinks?|wine|beer|alcohol)\b/
const weather = /^(?:hot|sunny|sunny \/ hot|cold|windy|cloudy|(?:good|bad|good\/bad|nice) weather|cold \/ windy|\(?hot.*|good weather)$/
const accessory = /^(?:gafas|barba|bigote|trenzas|(?:un )?velo|aparatos|pecas|uniforme|una? (?:falda|jersey|corbata))$/
// Third-person verbs that can follow a separate subject; "hay que" and "se puede" never do.
const takesSubject = /^(?:no )?(?:(?:debe|deberia|puede|podria|quiere|necesita|suele|solia|espera|prefiere)n?|(?:me|te|nos|le|les) (?:permite|ayuda)n?(?: a)?|(?:tiene|tenia)n? que|(?:va|iba)n? a)$/
export const adjectiveGloss = words(`(?:(?:very|quite|really|a bit|too|rather|fairly|so|more|most|less|badly|well|badly\\/well|not|super|very very|cheaper) )*(?:fun|beautiful|delicious|annoying|useful|useless|interesting|boring|exciting|relaxing|dangerous|difficult|comfortable|uncomfortable|cheerful|good|bad|big|small|happy|sad|tired|new|old|long|short|tall|nice|quick|slow|kind|unkind|mean|cheap|cheaper|green|red|blue|white|black|brown|grey|gray|dark|dark brown|mid-brown|blonde|fair|round|oval|wavy|curly|straight|spiky|ginger-haired|ginger haired|dark-skinned|bald|slim|fat|thin|ugly|pretty|lovely|good-looking|good looking|young|calm|quiet|shy|lazy|clever|silly|loyal|tidy|proud|funny|friendly|lively|dirty|clean|noisy|easy|light|heavy|hard|dull|cool|free|safe|strong|weak|ill|sick|ill\\/sick|well|healthy|unhealthy|healthier|poor|rich|sporty|catchy|hot|cold|mixed|private|state|state\\/private|state \\/ private|simple|advanced|modern|antique|original|online|strict|religious|gay|straight|single|married|tasty|awful|great|serious|horrible|wrong|busy|cute|smart|online|sincere|popular|independent|patient|optimistic|uptight|creative|industrial|historic|social|professional|flexible|varied|valuable|hindu|muslim|christian|catholic|jewish|sikh|english|spanish|french|german|british|chinese|bored|nervous|talented|famous|special|sociable|traditional|expensive|big \\/ small|old \\/ modern|all boys|all girls|emotive|important|alone|marvellous|incredible|awesome|phenomenal|in a bad mood)`)
export const adjectiveEnding = /(?:\p{L}{2}(?:ful|ous|ive|able|ible|less|ish|ese|ian|cal|ical|istic|atic|tific|nging|ting|cing|sting|xing|ying|zing|ring|ded|ted|red|ced|sed|ient|dent|gent|cult|iate|ean|can|sic|ning|lling|nding|ging|ating|cial|ional|tural|trial)|sincere\/honest)$/u
const adjectiveForm = /(?:(?:o|or|es|an)\/a(?:s|\/s)?|os\/as|\.a|[ao]s? \/ \p{L}+[ao]s?|\p{L}(?:il|al|az|ar|igente|oso|osa|osos|osas|ivo|iva|ivos|ivas|ante|antes|ente|entes|able|ables|ible|ibles|ado|ada|ados|adas|ido|ida|idos|idas|ico|ica|icos|icas|al|ales|il|iles|ario|aria|or|ores|ero|era|isimo|isima|eno|ena|ano|ana|anos|anas|es|esa|ista|istas))$/u
export const place = /^(?:spain|greece|france|england|wales|scotland|ireland|italy|mexico|argentina|chile|china|colombia|cuba|costa rica|germany|portugal|poland|pakistan|nigeria|ghana|iran|ukraine|peru|europe|great britain|latin america|the united states.*|the canary islands|the balearic islands|london|madrid|barcelona|my country|wales .*|spain \/ .*)$/
export const bodyPart = /\b(?:head|throat|shoulder|ankle|neck|leg|face|mouth|skin|brain|ear|tooth|teeth|eye|knee|arm|back|foot|feet|hand|body)s?\b/
const describingNoun = /^una? (?:perdida|desastre|forma|manera|rollo|experiencia|ventaja|desventaja)(?: |$)/
export const occupations = /^(?:an? )?(?:police officer|sports ?person|business ?(?:person|man|woman)|businessman\/ woman|doctor|nurse|teacher|boss|model|musician|scientist|engineer|carer|singer|soldier|writer|author|journalist|influencer|actor|actress|actor\/actress|artist|painter|lawyer|waiter|waitress|chef|cook|vet|student|firefighter|manager|carpenter|pharmacist|guide|secretary|hairdresser|builder|mechanic|pilot|player)$/
const openEnding = /^(?!.* para )(?:.* )(?:ver|tener|comprar|visitar|celebrar|usar|tomar|cruzar|comer|beber|llevar|causar|perder|ser|leer|escuchar|aprender|estudiar|probar|crear)$/
const personNoun = /^(?:mis?|tus?|sus?|el|la|los|las|nuestr[oa]s?|la familia de mi) (?:mejor(?:es)? )?(?:madre|padre|padres|mama|papa|hermano|hermana|hermanos|hermanastr[oa]|padrastro|madrastra|ti[oa]s?|prim[oa]s?|sobrin[oa]|abuel[oa]s?|amig[oa]s?|novi[oa]|pareja|marido|mujer|famili[ao]|companer[oa]s|vecin[oa]s|profesor[ae]?s?|hij[oa]|niet[oa]|ninos|gente|celebridades|personas famosas|influencers|jovenes|dos padres)/
export const functionWord = /^(?:although|even though|though|because|when|where|if|while|however|also|too|as well|with|without|for|but|and|or|nor|then|therefore|so|so that|until|since|unless|of course|perhaps|maybe|please|yes|no|hello|hi|goodbye|thank you|thanks|good (?:morning|afternoon|evening|night))$/
export const jobGloss = /^(?:an? )/
const masculineA = /^(?:dia|problema|programa|sistema|clima|idioma|mapa|planeta|tema|pez|jefe|lapiz|arroz|juez)s?$/
const feminineOther = /(?:cion|sion|dad|tad|tud|umbre|ez|iz|gente|clase|clases|tarde|noche|calle|calles|carne|leche|sal|serpiente|serpientes|piel|salud|flor|flores|red|redes|suerte|imagen|personas?|parte|mujer|luz|nieve|muerte|sangre|foto|fotos|moto|mano|manos)$/

export function nounAgreement(es) {
  const parts = es.split(/[ /]/)
  const first = parts[0]
  const fixed = /^(?:el|un|los|unos|del|al|(?:much|poc|vari|demasiad|algun|otr)os?)$/.test(first) ? 'm' : /^(?:la|una|las|unas|(?:much|poc|vari|demasiad|algun|otr)as?)$/.test(first) ? 'f' : ''
  const head = determiner.test(es) && parts.length > 1 ? parts.find((word, i) => i && !/^(?:mejor|gran|buen|nuev[oa]s?|propio|dos)$/.test(word)) ?? parts[1] : first
  const number = /^(?:los|las|unos|unas|mis|tus|sus|dos|tres|cuatro|cinco|seis|much[oa]s|poc[oa]s|vari[oa]s|demasiad[oa]s)$/.test(first) ||
    !/^(?:el|la|un|una|mi|tu|su)$/.test(first) && /[aeiou]s$/.test(head) ? 'p' : 's'
  const gender = fixed || (masculineA.test(head) ? 'm' : feminineOther.test(head) || /as?$/.test(head) ? 'f' : 'm')
  return { gender, number }
}

export function kindOf(entry) {
  const { target } = entry
  const es = entry.es.replace(/^[¡¿]/, '').replace(/ \/ .*$/, match => match.length > 30 ? '' : match)
  const en = entry.en
  const say = (kind, extra) => ({ kind, ...extra })
  if (exclamation.test(target.trim()) || exclamation.test(es)) return say('exclamation')
  if (causeHead.test(es)) return say(/ (?:a|de)$/.test(es) ? 'causeNoun' : 'cause')
  if (causeStart.test(es)) {
    const rest = es.replace(causeStart, '')
    return say(endsInCopula.test(rest) ? 'causeCopula' : needsInfinitive(rest, en) ? 'causeInfinitive' : isOpenVerb(rest) ? 'causeVerb' : 'causeClause', { rest })
  }
  if (es === 'que' || es === 'como' && /^as\b/.test(en)) return say('compare', { with: es })
  if (/^(?:mas|menos) que$/.test(es)) return say('versus')
  if (/^para$/.test(es)) return say('purposeHead')
  if (/^para (?!mis? )\S+[aei]r/.test(es)) return say('purpose')
  if (link.test(es)) return say(sequence.test(es) ? 'sequence' : 'link', { link: es })
  if (es === 'ano' || es === 'anos') return say('years', { number: es === 'anos' ? 'p' : 's' })
  if (determinerAlone.test(es) && !/^[\d(]+\)?$/.test(en) && /^(?:an?|some|many|lots|few|several|my|his|his\/her)\b/.test(en)) return say('determiner', nounAgreement(es + ' x'))
  if (wholeNumber.test(es)) return say('number', { number: es === 'un' ? 's' : 'p' })
  if (month.test(es)) return say('month')
  if (es === 'mas' || es === 'menos') return say('degree', { compares: 'que' })
  if (degree.test(es)) return say('degree', { compares: es === 'tan' ? 'como' : '' })
  if (/^si .* te \p{L}+s /u.test(es)) return say('clause')
  if (condition.test(es)) return say(needsInfinitive(es, en) ? 'infinitiveVerb' : 'opener', { condition: /^si /.test(es), future: /^cuando (?:sea|tenga)|^despues/.test(es) })
  if (/^es (?:mas|menos)$/.test(es) && /^is/.test(en)) return say('copulaDegree', { compares: 'que' })
  if (/^l[oa]s .* me \p{L}+n$/u.test(es)) return say('clause')
  if (/^(?:diria|creo|pienso) que mi (?!.* (?:es|sera|seria|tiene)$)/.test(es)) return say('topic', { gender: 'm', number: 's' })
  if (viewpoint.test(es)) return say('opener')
  if (clock.test(es)) return say('detail', { clock: true })
  if (/^(?:tanto como|lo mas (?:que pueda|posible|possible))/.test(es) || /^como (?:la|el|los|las) \S+$/.test(es)) return say('detail')
  if (/^es el$/.test(es)) return say('dateCopula')
  if (describingNoun.test(es) && !/ de$/.test(es)) return say('adjective', { any: true })
  if (/^ademas de \S/.test(es)) return say('linkNoun')
  if (/(?:^| )(?:hay|habia)$/.test(es)) return say('nounVerb', { exists: true })

  if (linkStart.test(es)) {
    const rest = es.replace(linkStart, '')
    if (copulaAlone.test(rest) || endsInCopula.test(rest)) return say('linkCopula', { rest })
    if (/^(?:hacia|hizo|hace)$/.test(rest)) return say('linkWeather')
    if (/^(?:llevo|lleva|llevan)$/.test(rest)) return say('linkWear')
    if (needsInfinitive(rest, en)) return say('linkInfinitive', { rest })
    return say(isOpenVerb(rest) ? 'linkVerb' : /^\p{L}+$/u.test(rest) ? 'linkAdjective' : 'linkClause', { rest })
  }
  if (/^(?:que|donde|al que) \S/.test(es)) {
    return say(/ (?:a|en|de|con)$|^que (?:viene|esta)$/.test(es) ? 'relative' : 'relativeClause', { rest: es.replace(/^(?:que|donde) /, '') })
  }
  if (/^cuando (?:estoy|esta|estan|estamos)$/.test(es)) return say('whenCopula')

  if (needsInfinitive(es, en)) return say('infinitiveVerb', { feeling: feelingVerb.test(es) })
  if (queOpener.test(es) || /^lo (?:mejor|peor) (?:fue|es) cuando$/.test(es)) return say('that', { hope: /^(?:espero|ojala)|importante que|imprescindible que/.test(es), someone: /alguien que$/.test(es) })
  if (gerund.test(es) && !/^cuando/.test(es) && /ing\b/.test(en)) return say('gerund')
  if (/^(?:estoy|estas|esta|estamos|estan|estaba|estabamos|estaban)$/.test(es)) return say('state', { progressive: true, number: /n$|mos$/.test(es) ? 'p' : 's' })
  if (/^(?:me|te|le|nos|les) duelen?$/.test(es)) return say('pain', { number: /n$/.test(es) ? 'p' : 's' })
  if (/\bse llama$|^me llamo$|^se escribe$/.test(es)) return say('naming', { subject: / /.test(es) && !/^(?:se|me) /.test(es) })

  // Openers that need nothing but a full sentence after them.
  if (timeStart.test(es) && /(?:^|[, ])(?:i|we|he|she|they|you|it)(?:'| )/.test(en.replace(/^when .*?(?:,|$)/, '')) ||
    /^si .* tendria$/.test(es) || /^if .*, you /.test(en)) {
    if (/ (?:en|a|como)$/.test(es)) return say('placeVerb', { compound: true })
    if (endsInCopula.test(es)) return say('subjectCopula')
    if (/ (?:tendria|tengo|tenia)$/.test(es)) return say('nounVerb')
    return say(/ pero$/.test(es) ? 'opener' : 'clause')
  }
  if (!/^(?:el ano nuevo|la semana santa)/.test(es) && (entry.time || timeStart.test(es) && !subjectGloss.test(en.split(',').at(-1).trim()) && !/^(?:last|every|next).*\bi\b/.test(en)) && !/^(?:nunca|siempre) \S/.test(es)) {
    if (/ hice .* en$/.test(es)) return say('placeVerb')
    if (needsInfinitive(es, en)) return say('infinitiveVerb')
    if (endsInCopula.test(es) || /^el .*(?:conocid|sitio)/.test(es)) return say('subjectCopula')
    if (/ en$/.test(es) && /\bviv/.test(es)) return say('placeVerb')
    return say('opener', { time: entry.time ?? 'any' })
  }
  if (likeVerb.test(es)) return say('likeVerb', { number: /(?:n)$/.test(es) ? 'p' : 's' })
  if (/^(?:no )?me pone triste$/.test(es)) return say('likeVerb', { number: 's' })
  if (feelingVerb.test(es)) return say('likeVerb', { number: '', feeling: true })
  if (/^(?:no )?(?:lo|la) (?:encuentro|encontre|considero)$/.test(es)) return say('findIt')
  if (/^(?:es|son) (?:muy|bastante|tan|mas|menos)$/.test(es)) return say('copulaDegree', { compares: /(?:mas|menos)$/.test(es) ? 'que' : '' })
  if (/^(?:soy|eres|es|somos|son) (?:conocid|reconocid|popular|famos|admirador|(?:muy )?aficionad)\S*(?: \S+)? (?:por|a|de)$/.test(es)) return say('nounVerb', { reason: /por|debido/.test(es) })
  if (copulaAlone.test(es)) return say(/^(?:no )?(?:es|son|era|eran|fue|fueron|sera|seran|seria|serian)$/.test(es) && !/^(?:i|he|she|you)\b/.test(en) ? 'copula' : 'subjectCopula',
    { number: /(?:n|mos)$/.test(es) ? 'p' : 's', self: true })
  if (endsInCopula.test(es) && !/ como (?:soy|eres|es)$/.test(es)) return say('subjectCopula', { number: /n$/.test(es) ? 'p' : 's', identity: /(?:favorit|preferid)/.test(es) })
  if (/^(?:una?|lo|el|la|los|las) (?:ventajas?|desventajas?|bueno|malo|mejor|peor|idea) (?:de|del)$/.test(es)) return say('aspect')
  if (/^lo que /.test(es)) return say('topic', { gender: 'm', number: 's' })

  if (infinitive.test(es) && !notInfinitive.test(es) && !subjectGloss.test(en) && !adjectiveGloss.test(en)) {
    const open = / (?:a|de|en|con|por)$/.test(es) || /^(?:ser|visitar|tener|comprar|ver|usar|llevar|tomar)$/.test(es)
    return say(open ? 'openInfinitive' : 'infinitive', { being: es === 'ser', reflexive: /^\p{L}+[aei]r(me|te|se|nos|os)\b/u.exec(es)?.[1] })
  }

  const describes = isDescription(es, en)
  if (degreeStart.test(es) && (describes || adjectiveEnding.test(en)) && !/s$/.test(en)) return say('adjective')
  if (/^(?:very|too|quite|so|really) \p{L}+(?:al|ful|ous|ing|ive|ant|ent|ed|ic)\b/u.test(en) && !/^(?:una?|la|el) /.test(es)) return say('adjective')
  const verbLike = /^nunca \S/.test(es) || subjectGloss.test(en) || !determiner.test(es) && bareVerbGloss.test(en) && !adjectiveGloss.test(en) || likesIt.test(es)
  if (determiner.test(es) && !/^(?:la|los|las|nos) (?:pase|paso|celebr|encuentr)/.test(es)) {
    if (/^(?:mi|mis|el|la|los|las|nuestr[oa]|algunos) .+ (?:tiene|tienen|tenia|tendria|tenian|prefiere|admira a|tenia problemas con)$/.test(es)) return say('nounVerb')
    if (verbLike || / (?:es|son|esta|estan|fue|fueron|comenzo|comen|dice|puede|tiene|ponen|perdio) \S/.test(es) || / (?:comenzo)$/.test(es)) {
      if (!/ de$/.test(es)) return say('clause', { subject: true })
    }
    if (/ como$/.test(es)) return say('placeVerb', { job: true })
    if (/ de$/.test(es)) return say('openNoun')
    return say(personNoun.test(es) ? 'person' : 'noun', nounAgreement(es))
  }
  if (verbLike) {
    if (/^(?:hace|hacia|hizo)$/.test(es)) return say('weatherVerb')
    if (oneWordActions.test(es)) return say('clause')
    if (/ mas$| menos$/.test(es) && /^(?:has|have|is|are)/.test(en) && !/^(?:es|son)/.test(es)) return say('nounVerb', { compares: 'que' })
    if (/ (?:en|como)$/.test(es) || /^(?:fui|fuimos|iba|ibamos|voy|vamos|viaje|viajamos|viajaba|viviria|trabajaria|me quede|nos quedamos|me aloje)$/.test(es)) return say('placeVerb', { job: /como$/.test(es) })
    if (/ a$/.test(es) && /\b(?:to|from)$/.test(en)) return say('placeVerb')
    if (/ (?:de|con|a|por)$/.test(es)) return say('nounVerb', { withPerson: /(?:con|admiro a|sigo a)$/.test(es) })
    if (/^(?:me|nos|se) \p{L}+$/u.test(es) && !/^me quede$|^(?:me|nos|se) (?:alo|llev)/.test(es) || /^(?:no )?lo \p{L}+$/u.test(es)) return say('clause')
    if (/ \p{L}+[aei]r$/u.test(es) && !openEnding.test(es) && !/ (?:vivir|viajar|trabajar)$/.test(es) || / para \p{L}+[aei]r$/u.test(es)) return say('clause')
    if (/ \p{L}+[aei]r$/u.test(es)) return say(/ (?:vivir|viajar|trabajar)$/.test(es) ? 'placeVerb' : 'nounVerb')
    if (isOpenVerb(es)) return say('nounVerb', { food: /^(?:no )?(?:com|alm|cen)/.test(es) ? 'food' : /^(?:no )?beb/.test(es) ? 'drink' : '', wears: /^llev/.test(es) })
    return say('clause')
  }
  if (entry.finite) return say(isOpenVerb(es) ? 'nounVerb' : 'clause')
  if (openPreposition.test(es)) return say('preposition')
  if (adjectiveGloss.test(en) && preposition.test(es)) return say('adjective', { any: true })
  if (place.test(en)) return say('name')
  if (/^en (?:mi|mis|espana|sud america|\p{L}+$)/u.test(es) && !/^en (?:casa|ingles|linea|tren|coche|avion|barco)/.test(es)) return say('placeOpener')
  if (preposition.test(es)) return say('detail')
  if (accessory.test(es)) return say('accessory', nounAgreement(es))
  if (weather.test(en) && /^(?:calor|sol|frio|viento|buen|mal)\b/.test(es)) return say('weather')
  if (occupations.test(en)) return say('job')
  if (jobGloss.test(en) && !/ /.test(es.replace(/ \/ .*/, '')) && !/^an? (?:lot|bit)/.test(en)) return say('job')
  if (describes) return say('adjective')
  if (/(?:o|or)\/a$/.test(es)) return say('job')
  if (/^\p{Lu}/u.test(target) && entry.es.split(' ')[0] === entry.en.split(' ')[0] && (entry.es === entry.en || / /.test(entry.es))) return say('name')
  if (functionWord.test(en)) return say('other')
  if (/^[\p{L}\d]+(?:[ /]+[\p{L}\d&'-]+){0,8}$/u.test(es)) return say('noun', { ...nounAgreement(es), bare: true })
  return say('other')
}

// "ugly but big" and "awful / disgusting" are descriptions when every part is one.
const isDescription = (es, en) => en.split(/ (?:and|but|or) | ?\/ ?/).every((part, i) => adjectiveGloss.test(part) ||
  adjectiveEnding.test(part) && !determiner.test(es) && adjectiveForm.test(es.split(/ (?:y|e|pero|o) | ?\/ (?=\p{L}{3})/u)[i] ?? es)) || /^(?:easy|difficult|hard) to /.test(en)
const likesIt = /^(?:no )?(?:me|te|le|nos|les|se|lo) (?!que)\p{L}+ \S|^(?:me|te|nos|le) (?:apoya|ayuda|escucha|critica|juzga|relaja|fascina|aburre|fastidia|enoja|encanto|gusto|enamoramos)$/u
const needsInfinitive = (es, en) => infinitiveVerb.test(es) && !/ a$/.test(es.replace(/(?:voy|vas|va|vamos|van|iba|ibamos|iban|ayud\p{L}*|aprend\p{L}*|empez\p{L}*|comenz\p{L}*|empiez\p{L}*|empec\p{L}*) a$/u, '')) &&
  !(/ a$/.test(es) && /\bwent to$/.test(en))
const isOpenVerb = es => /^(?:no |nunca |me |nos |se |lo )?\p{L}+$/u.test(es) && !oneWordActions.test(es) && !likesIt.test(es) || / (?:a|de|en|con|por|como)$/.test(es)

// A phrase that cannot be identified alone usually belongs with the phrases pasted next to it.
function settleByNeighbours(entries) {
  const groupable = new Set(['adjective', 'job', 'noun'])
  entries.forEach((entry, i) => {
    if (!entry.bare) return
    const near = [entries[i - 1], entries[i + 1]].filter(other => other && groupable.has(other.kind) && !other.bare)
    const adjectives = near.filter(other => other.kind === 'adjective')
    if (near.length === 2 && adjectives.length === 2) entry.kind = 'adjective'
    if (near.length && near.every(other => other.kind === 'job')) entry.kind = 'job'
  })
}

const matches = (adjective, agreement) => {
  if (adjective.any || !agreement?.number || /\//.test(adjective.es)) return true
  const word = adjective.es.replace(/ (?:y|e|a|para|sobre|de|con) .*$/, '').split(' ').at(-1)
  if ((agreement.number === 'p') !== /s$/.test(word) && !/^(?:gratis|online)$/.test(word)) return false
  if (/[^t]as?$/.test(word) || /[^s]tas?$/.test(word)) return agreement.gender === 'f'
  if (/os?$/.test(word)) return agreement.gender === 'm'
  return true
}

// Phrases that need something after them, so a sentence can never stop there.
const unfinished = new Set(['cause', 'causeNoun', 'causeCopula', 'causeInfinitive', 'causeVerb', 'compare', 'versus', 'purposeHead', 'link', 'sequence',
  'determiner', 'number', 'degree', 'opener', 'placeOpener', 'linkCopula', 'linkInfinitive', 'linkVerb', 'that', 'naming', 'infinitiveVerb', 'likeVerb', 'findIt',
  'copula', 'copulaDegree', 'subjectCopula', 'state', 'pain', 'aspect', 'openInfinitive', 'nounVerb', 'placeVerb', 'preposition', 'openNoun', 'dateCopula', 'whenCopula'])
export const isComplete = entry => !unfinished.has(entry.phraseKind ?? entry.kind) && !/ (?:mas|menos|muy)$/.test(entry.es)

const cell = (slot, entries) => ({ slot, entries })
const neutral = { gender: 'm', number: 's' }
const maximum = 5

export function structureRows(source) {
  const entries = source.map(entry => ({ ...entry, ...kindOf(entry) }))
  settleByNeighbours(entries)
  const of = (...kinds) => entries.filter(entry => kinds.includes(entry.kind))
  const rows = []
  const after = (list, marker) => {
    const later = list.filter(entry => entry.id > marker.id)
    return later.length ? later : list
  }
  const before = (list, marker) => {
    const earlier = list.filter(entry => entry.id < marker.id)
    return earlier.length ? earlier : list
  }
  const except = (list, used) => list.filter(entry => !used.includes(entry))

  const cause = of('cause')
  const links = of('link', 'sequence').filter(entry => !/^(?:tal como|asi que|por eso|sin embargo)$/.test(entry.es))
  const results = entries.filter(entry => entry.kind === 'link' && /^(?:asi que|por eso|pero|sin embargo)$/.test(entry.es))
  const nouns = of('noun', 'person')
  const people = of('person')
  const adjectives = of('adjective')
  const jobs = of('job')
  const names = of('name')
  const clauses = of('clause')
  const infinitives = of('infinitive')
  const openInfinitives = of('openInfinitive')
  const degrees = of('degree')
  const details = of('detail')
  const exclamations = of('exclamation')
  const thats = of('that').filter(entry => !entry.hope && !entry.someone)
  const placeOpeners = of('placeOpener')
  const openers = [...of('opener').filter(entry => !entry.condition), ...of('purpose')]
  const conditions = of('opener').filter(entry => entry.condition)
  const byAgreement = list => {
    const groups = new Map()
    for (const entry of list) {
      const key = (entry.gender ?? '') + (entry.number ?? '')
      groups.set(key, [...groups.get(key) ?? [], entry])
    }
    return [...groups.values()]
  }

  const tenseOf = entry => ['future', 'conditional'].includes(entry.type) ? 'later' : entry.type
  const fitsTime = (opener, verbs) => {
    if (!opener.time || opener.time === 'any') return !opener.future || verbs.some(verb => tenseOf(verb) !== 'past')
    return verbs.every(verb => opener.time === 'future' ? tenseOf(verb) === 'later' : opener.time === 'past' ? ['past', 'past-habit'].includes(tenseOf(verb))
      : opener.time === 'past-habit' ? ['past-habit', 'past'].includes(tenseOf(verb)) : ['present', 'past-habit', 'later'].includes(tenseOf(verb)))
  }
  const negative = entry => /^(?:no|nunca|jamas)\b/.test(entry.es)

  const add = (label, parts, options = {}) => {
    const cells = parts.filter(Boolean)
    if (cells.length) cells[cells.length - 1] = { ...cells.at(-1), entries: cells.at(-1).entries.filter(isComplete) }
    if (cells.length < (options.single ? 1 : 2) || cells.length > (options.maximum ?? maximum) || cells.some(part => !part.entries.length)) return
    rows.push({ cells, label, agreement: options.agreement ?? neutral, priority: options.priority ?? 3 })
  }

  // Endings that can follow a complete main clause.
  function endings(used, agreement) {
    const free = list => except(list, used)
    const list = [[]]
    if (cause.length) {
      const reasons = item => after(free(item), cause[0])
      const complete = reasons([...clauses, ...of('subjectClause')])
      if (complete.length) list.push([cell('reason', cause), cell('reasonPart', complete)])
      const copulas = reasons(of('copula').filter(entry => entry.number === agreement.number))
      const fitting = reasons([...adjectives]).filter(entry => matches(entry, agreement))
      if (copulas.length && fitting.length) list.push([cell('reason', cause), cell('auxiliary', copulas), cell('reasonQuality', fitting)])
      const selves = reasons(entries.filter(entry => entry.kind === 'subjectCopula' && entry.self))
      const selfWords = reasons([...adjectives, ...jobs]).filter(entry => matches(entry, neutral) || /a$/.test(entry.es))
      if (selves.length && selfWords.length) list.push([cell('reason', cause), cell('auxiliary', selves), cell('reasonQuality', selfWords)])
      const finds = reasons(of('findIt'))
      if (finds.length && fitting.length) list.push([cell('reason', cause), cell('auxiliary', finds), cell('reasonQuality', fitting)])
      const wants = reasons(of('infinitiveVerb', 'likeVerb')).filter(entry => entry.id > cause[0].id)
      const actions = reasons(infinitives)
      if (wants.length && actions.length) list.push([cell('reason', cause), cell('auxiliary', wants), cell('reasonPart', actions)])
      const verbs = reasons(of('nounVerb')).filter(entry => entry.id > cause[0].id)
      const objects = verbs.length ? after(free(nouns), verbs[0]).filter(entry => entry.id > cause[0].id) : []
      for (const verb of verbs) list.push([cell('reason', cause), cell('auxiliary', [verb]), cell('reasonPart', objects.filter(noun => suits(verb, noun)))])
    }
    const causeCopulas = of('causeCopula').filter(entry => (/(?:n)$/.test(entry.rest) ? 'p' : 's') === agreement.number || /soy$/.test(entry.rest))
    const described = causeCopulas.length ? after(free(adjectives), causeCopulas[0]).filter(entry => matches(entry, agreement)) : []
    if (described.length) {
      list.push([cell('reason', causeCopulas), cell('reasonQuality', described)])
      if (degrees.length) list.push([cell('reason', causeCopulas), cell('degree', degrees), cell('reasonQuality', described)])
    }
    if (of('causeClause').length) list.push([cell('reason', of('causeClause'))])
    for (const head of of('causeInfinitive', 'causeVerb')) {
      const next = after(free(head.kind === 'causeInfinitive' ? infinitives : nouns), head)
      list.push([cell('reason', [head]), cell('reasonPart', next)])
    }
    for (const head of of('causeNoun')) list.push([cell('reason', [head]), cell('reasonPart', after(free(nouns), head))])
    if (of('purposeHead').length) list.push([cell('purpose', of('purposeHead')), cell('purposePart', after(free(infinitives), of('purposeHead')[0]))])
    if (of('purpose').some(entry => !openers.includes(entry) || entry.id > (used[0]?.id ?? 0))) {
      const goals = of('purpose').filter(entry => /^p/.test(entry.target) && entry.id > (used[0]?.id ?? 0))
      if (goals.length) list.push([cell('purpose', goals)])
    }
    const adjectiveLinks = of('linkCopula').filter(entry => !/^(?:y |e )?(?:.* )?soy$/.test(entry.es))
    if (adjectiveLinks.length) list.push([cell('joinDescription', adjectiveLinks),
      cell('extraDescription', after(free([...adjectives]), adjectiveLinks[0]).filter(entry => matches(entry, neutral)))])
    const selfLinks = of('linkCopula').filter(entry => / soy$/.test(entry.es))
    if (selfLinks.length) list.push([cell('joinDescription', selfLinks), cell('extraDescription', after(free([...adjectives, ...jobs]), selfLinks[0]))])
    if (of('linkWeather').length) list.push([cell('joinDescription', of('linkWeather')), cell('extraDescription', of('weather'))])
    if (of('linkClause').length) list.push([cell('contrast', of('linkClause'))])
    for (const head of of('linkInfinitive')) {
      list.push([cell('joinDescription', [head]), cell('extraDescription', after(free(infinitives), head))])
      if (/ ir a$/.test(head.es)) list.push([cell('joinDescription', [head]), cell('extraDescription', after(free(nouns), head).filter(noun => !/^el /.test(noun.es)))])
    }
    for (const head of of('linkVerb')) list.push([cell('joinDescription', [head]), cell('extraDescription', after(free(nouns), head))])
    const which = of('relative')
    for (const head of which) {
      const next = / en$/.test(head.es) ? [...of('month'), ...names] : /^donde/.test(head.es) ? [...names, ...people] : details
      list.push(next.length ? [cell('relative', [head]), cell('relativePart', after(free(next), head))] : [cell('relative', which)])
    }
    if (exclamations.length) list.push([cell('comment', exclamations)])
    return list.filter(parts => parts.every(part => part.entries.length))
  }

  // Openings that can come before a complete main clause.
  function openings(verbs, options = {}) {
    const list = [[]]
    if (thats.length) list.push([cell('opinionLead', thats)])
    const usable = openers.filter(entry => fitsTime(entry, verbs) && !(negative(entry) && verbs.some(negative)) &&
      !verbs.includes(entry) && (entry.kind !== 'purpose' || entry.id < verbs[0].id))
    if (usable.length) list.push([cell('time', usable)])
    if (placeOpeners.length && !options.noPlace) list.push([cell('time', placeOpeners)])
    if (conditions.length && verbs.every(verb => tenseOf(verb) === 'later' || /^si (?:vas|prefieres|viajas|quieres|te|vamos)/.test(conditions[0].es))) list.push([cell('condition', conditions)])
    return list
  }

  function sentences(label, core, verbs, options = {}) {
    const agreement = options.agreement ?? neutral
    core = core.filter(Boolean)
    const used = core.flatMap(part => part.entries)
    if (core.some(part => !part.entries.length)) return
    const finish = options.closed ? [[]] : endings(used, agreement)
    for (const start of openings(verbs, options)) for (const end of finish) {
      add(label, [...start, ...core, ...end], { agreement, priority: options.priority })
      if (end[0]?.slot === 'relative' && !['object', 'second'].includes(core.at(-1).slot)) continue
      if (end[0]?.slot === 'relative' && /^que (?!estan|son)\p{L}+[^n](?: |$)/u.test(end[0].entries[0].es)) {
        const singular = core.at(-1).entries.filter(entry => entry.number !== 'p')
        add(label, [...start, ...core.slice(0, -1), { ...core.at(-1), entries: singular }, ...end], { agreement, priority: options.priority })
        continue
      }
      const extra = verbs.some(verb => /aficionad/.test(verb.es)) ? details : details.filter(entry => entry.clock || !/^(?:a|al|del|de) /.test(entry.es) || verbs[0].kind === 'placeVerb' && !/ (?:a|al|en)$/.test(verbs[0].es))
      if (end.length <= 2 && extra.length && options.detail !== false && !used.some(entry => details.includes(entry))) {
        add(label, [...start, ...core, cell('detail', extra), ...end], { agreement, priority: options.priority })
      }
    }
  }

  const ownAction = /^(?:i|we)(?: |'|’)/
  const suits = (verb, noun) => {
    if (verb.food === 'drink') return drink.test(noun.en)
    if (verb.food === 'food') return !drink.test(noun.en) && !/^(?:el|la|los|las|mi) /.test(noun.es)
    if (verb.exists || /^(?:no )?hay$/.test(verb.es)) return noun.kind === 'person' || !/^(?:la|mi|mis|tu|su) /.test(noun.es)
    if (/ a$/.test(verb.es) && /^el /.test(noun.es)) return false
    return true
  }
  const primary = list => cause.length ? before(list, cause[0]) : list

  // Verbs of one tense and person belong together; specific time phrases only suit some tenses.
  const verbGroups = list => {
    const timed = openers.some(entry => entry.time && !['any', 'habit'].includes(entry.time)) || conditions.length
    const groups = new Map()
    for (const entry of list) {
      const key = timed ? tenseOf(entry) : ''
      groups.set(key, [...groups.get(key) ?? [], entry])
    }
    return [...groups.values()]
  }

  // 1. Verb + infinitive: suelo / voy a / me gustaría + ir al cine
  const wanting = primary([...of('infinitiveVerb'), ...of('likeVerb').filter(entry => entry.number !== 'p' && !/^(?:no )?(?:me|te|le) (?:preocupa|pone)/.test(entry.es))])
  const actions = primary(infinitives)
  for (const group of verbGroups(wanting)) {
    const reflexives = [...new Set(actions.map(action => action.reflexive).filter(Boolean))]
    const people = reflexives.length ? [...new Set(group.map(entry => entry.person))] : [undefined]
    for (const person of people) {
      const verbs = person ? group.filter(entry => entry.person === person) : group
      const possible = person ? actions.filter(action => !action.reflexive || action.reflexive === person || person === 'se') : actions
      sentences('Verb + infinitive', [cell('opinion', verbs), cell('activity', possible)], verbs)
      const twice = links.filter(entry => entry.kind === 'link' && /^[yo]$/.test(entry.es))
      if (twice.length) sentences('Verb + two activities', [cell('opinion', before(verbs, twice[0])), cell('activity', before(possible, twice[0])),
        cell('joinDescription', twice), cell('extraDescription', after(possible, twice[0]).filter(action => action.id > twice[0].id))], verbs, { closed: true })
    }
    // 2. Verb + open infinitive + noun: me gustaría + visitar + la Alhambra
    for (const beings of [true, false]) {
      const heads = primary(openInfinitives).filter(entry => entry.being === beings)
      const ends = beings ? primary([...jobs, ...adjectives]) : [...nouns, ...names].filter(noun => !heads.some(head => / (?:a|de)$/.test(head.es)) || !/^el /.test(noun.es))
      sentences(beings ? 'Wanting to be' : 'Verb + infinitive + noun', [cell('opinion', group), cell('activity', heads), cell('object', ends)], group)
    }
  }
  // People as the subject: mis amigos + deberían + reciclar

  // 3. Liking + noun, keeping gusta / gustan apart
  for (const group of byAgreement(primary(nouns))) {
    const [first] = group
    const liking = primary(of('likeVerb')).filter(entry => !entry.number || entry.number === first.number)
    const liked = group.filter(noun => noun.kind !== 'person' || noun.id > (liking[0]?.id ?? 0))
    sentences('Opinion of a thing', [cell('opinion', liking), cell('object', liked)], liking.length ? liking : [first], { agreement: first })
    for (const reasonKind of [liking.filter(entry => entry.feeling)]) sentences('Preference', [cell('opinion', reasonKind), cell('object', group), cell('versus', of('versus')), cell('second', after(except(nouns, group), group[0]))], reasonKind.length ? reasonKind : [first], { agreement: first })
  }

  // 4. Verb + noun (+ description)
  const nounVerbs = primary(of('nounVerb'))
  const verbSets = new Map()
  for (const verb of nounVerbs) {
    const key = [verb.food, verb.exists, verb.withPerson, verb.reason, verb.compares, / a$/.test(verb.es), verbGroups(nounVerbs).findIndex(group => group.includes(verb))].join('|')
    verbSets.set(key, [...verbSets.get(key) ?? [], verb])
  }
  for (const verbs of verbSets.values()) {
    const [verb] = verbs
    const pool = primary([...nouns, ...(verb.withPerson || / (?:a|de|con)$/.test(verb.es) ? names : []), ...of('accessory')]).filter(noun => suits(verb, noun))
    if (verb.reason) {
      sentences('Known for', [cell('verb', verbs), cell('object', infinitives)], verbs, { closed: true })
      sentences('Known for', [cell('verb', verbs), cell('object', pool)], verbs, { closed: true })
      continue
    }
    if (verb.compares) {
      const than = of('compare').filter(entry => entry.with === 'que')
      add('Comparing amounts', [cell('topic', before(names.length > 1 ? names : nouns, verb)), cell('verb', verbs), cell('object', nouns.filter(noun => noun.bare)), cell('link', than),
        cell('second', than.length ? after(names.length > 1 ? names : nouns, than[0]).filter(entry => entry.id > than[0].id) : [])])
      continue
    }
    if (verb.withPerson) {
      const others = primary([...people, ...names])
      sentences('Verb + person', [cell('verb', verbs), cell('object', others.length ? others : pool)], verbs)
      continue
    }
    const linked = links.filter(entry => entry.es !== 'pero' && entry.id > verb.id)
    if (linked.length) {
      const second = pool.filter(noun => noun.id > linked[0].id)
      sentences('Verb + two nouns', [cell('verb', verbs), cell('object', before(pool, linked[0])), cell('joinDescription', linked.slice(0, 1)), cell('extraDescription', second)], verbs, { closed: true })
      sentences('Verb + two nouns', [cell('verb', verbs), cell('object', before(pool, linked[0])), cell('joinDescription', linked.slice(0, 1)), cell('extraDescription', second)], verbs, { closed: true })
    }
    sentences('Verb + noun', [cell('verb', verbs), cell('object', pool)], verbs)
    for (const group of byAgreement(pool.filter(noun => !['name', 'person'].includes(noun.kind)))) {
      const near = after(adjectives, group[0]).filter(entry => matches(entry, group[0]))
      sentences('Verb + noun + description', [cell('verb', verbs), cell('object', group), cell('quality', near)], verbs, { agreement: group[0] })
      if (linked.length) {
        const extra = after(near, linked[0]).filter(entry => entry.id > linked[0].id)
        sentences('Noun with two descriptions', [cell('verb', verbs), cell('object', group), cell('quality', before(near, linked[0])), cell('joinDescription', linked.slice(0, 1)), cell('extraDescription', extra)], verbs, { closed: true, agreement: group[0] })
      }
      const wears = of('linkWear')
      sentences('Appearance and accessories', [cell('verb', verbs), cell('object', group), cell('quality', near), cell('joinDescription', wears), cell('extraDescription', of('accessory'))], verbs, { closed: true, agreement: group[0] })
      if (!near.length) sentences('Appearance and accessories', [cell('verb', verbs), cell('object', group), cell('joinDescription', wears), cell('extraDescription', of('accessory'))], verbs, { closed: true, agreement: group[0] })
      const holders = before(people, verb)
      if (people.length) add('Person + verb + noun', [cell('topic', holders), cell('verb', verbs.filter(entry => entry.person === 'se' || /^(?:has|he|she|prefers|admires|hates|is)/.test(entry.en))),
        cell('object', except(group, holders)), cell('quality', near)], { agreement: group[0] })
    }
    // 5. Separate articles: tengo + un + gato + negro
    for (const articles of byAgreement(of('determiner'))) {
      const [article] = articles
      const things = nouns.filter(noun => noun.bare && noun.gender === article.gender && noun.number === article.number)
      const near = after(adjectives, article).filter(entry => matches(entry, article))
      sentences('Verb + article + noun + description', [cell('verb', verbs), cell('article', articles), cell('object', things), cell('quality', near)], verbs, { agreement: article, closed: true })
      sentences('Verb + article + noun', [cell('verb', verbs), cell('article', articles), cell('object', things)], verbs, { agreement: article })
    }
    // 6. Age
    for (const years of of('years')) {
      const numbers = of('number').filter(entry => entry.number === years.number)
      add('Age', [cell('verb', verbs), cell('degree', numbers), cell('object', [years])], { priority: 5 })
    }
  }
  for (const verbs of [people.length ? of('nounVerb').filter(entry => entry.person === 'se' || /^(?:prefers|admires|hates|has|loves)/.test(entry.en)) : []]) {
    add('Person + verb + noun', [cell('topic', people), cell('verb', verbs), cell('object', except(nouns, people))])
  }

  // 7. Description: subject + ser/estar + (degree) + adjective or job
  const describing = primary([...of('subjectCopula'), ...of('state'), ...of('findIt')])
  const compares = of('compare')
  const wordsFor = agreement => primary([...adjectives, ...jobs]).filter(entry => matches(entry, agreement))
  for (const number of ['s', 'p']) {
    const verbs = describing.filter(entry => (entry.number ?? 's') === number)
    if (!verbs.length) continue
    const open = verbs.filter(entry => !entry.identity)
    const free = primary([...adjectives, ...jobs]).filter(entry => /\//.test(entry.es) || (number === 'p') === /s$/.test(entry.es.split(' ').at(-1)))
    sentences('Describing', [cell('verb', open), cell('quality', free)], verbs)
    if (degrees.length) sentences('Describing with a degree word', [cell('verb', open), cell('degree', degrees), cell('quality', free)], verbs)
    const two = links.filter(entry => entry.kind === 'link')
    if (two.length) sentences('Two descriptions', [cell('verb', open), cell('quality', before(free, two[0])), cell('joinDescription', two), cell('extraDescription', free.filter(entry => entry.id > two[0].id))], verbs, { closed: true })
    const when = of('whenCopula')
    if (when.length) sentences('Describing + when', [cell('verb', open), cell('quality', before(free, when[0])), cell('relative', when), cell('relativePart', free.filter(entry => entry.id > when[0].id))], verbs, { closed: true })
    const things = primary(nouns).filter(noun => !people.includes(noun))
    const identity = verbs.filter(entry => entry.kind === 'subjectCopula' && (entry.identity || !entry.self))
    sentences('Naming a favourite or idea', [cell('verb', identity), cell('object', [...things, ...names])], verbs)
  }
  const topicCandidates = primary([...nouns.filter(noun => !/^(?:una?|unos|unas) /.test(noun.es)), ...of('topic')])
  for (const agreementGroup of byAgreement(topicCandidates)) {
    const [first] = agreementGroup
    const verbs = primary(of('copula')).filter(entry => entry.number === first.number)
    if (!verbs.length) continue
    const topics = before(agreementGroup, verbs[0])
    const named = topics.filter(entry => entry.kind === 'topic' || /preferid|favorit/.test(entry.es))
    const fitting = wordsFor(first)
    sentences('Subject + verb + description', [cell('topic', topics), cell('verb', verbs), cell('quality', fitting)], verbs, { agreement: first })
    if (degrees.length) sentences('Subject + verb + degree + description', [cell('topic', topics), cell('verb', verbs), cell('degree', degrees), cell('quality', fitting)], verbs, { agreement: first })
    const second = nouns.filter(noun => noun.id > verbs[0].id && !topics.includes(noun))
    sentences('Subject + verb + noun', [cell('topic', named), cell('verb', verbs), cell('object', second)], verbs, { agreement: first })
  }
  const activityCopula = primary(of('copula')).filter(entry => entry.number === 's')
  if (activityCopula.length) {
    const fitting = wordsFor(neutral)
    const topics = before(infinitives, activityCopula[0])
    sentences('Activity + is + description', [cell('topic', topics), cell('verb', activityCopula), cell('quality', fitting)], activityCopula)
    if (degrees.length) sentences('Activity + is + degree + description', [cell('topic', topics), cell('verb', activityCopula), cell('degree', degrees), cell('quality', fitting)], activityCopula)
    if (!infinitives.length && !nouns.length) {
      sentences('It is + description', [cell('verb', activityCopula), cell('quality', fitting)], activityCopula)
      if (degrees.length) sentences('It is + degree + description', [cell('verb', activityCopula), cell('degree', degrees), cell('quality', fitting)], activityCopula)
    }
    sentences('It is + description', [cell('verb', activityCopula), cell('quality', fitting)], activityCopula)
  }
  for (const verb of of('copulaDegree')) {
    const fitting = adjectives.filter(entry => (/^son/.test(verb.es) ? /s$/ : /[^s]$/).test(entry.es))
    const heads = of('copulaDegree').filter(entry => entry.compares === verb.compares)
    const than = compares.filter(entry => entry.with === verb.compares)
    const compared = names.length > 1 ? names : nouns
    if (than.length) add('Comparing places', [cell('topic', before(compared, verb)), cell('verb', heads), cell('quality', fitting), cell('link', than), cell('second', compared.filter(entry => entry.id > than[0].id))])
    else if (cause.length || of('that').length) add('Reason with a degree word', [cell('reason', cause.length ? cause : thats), cell('verb', heads), cell('quality', fitting)])
  }

  // España + es + más + bonita + que + Francia: six parts, which the frame later joins into five.
  for (const than of compares) {
    const things = names.length > 1 ? names : nouns.filter(noun => determiner.test(noun.es))
    const later = things.filter(entry => entry.id > than.id)
    for (const group of names.length > 1 ? [things] : byAgreement(things)) {
      const verbs = of('copula').filter(entry => entry.number === (names.length > 1 ? 's' : group[0].number))
      const fitting = adjectives.filter(entry => matches(entry, names.length > 1 ? { ...neutral, gender: 'f' } : group[0]) || names.length > 1 && !/s$/.test(entry.es))
      add('Comparing two things', [cell('topic', before(group, than)), cell('verb', verbs), cell('degree', degrees.filter(entry => entry.compares === than.with)),
        cell('quality', fitting), cell('link', [than]), cell('second', later.length ? later : things)], { maximum: 6 })
    }
  }

  // 8. The idea of + activity + seems to me; an advantage of + thing + is
  const seems = entries.filter(entry => /^me parecen?$/.test(entry.es))
  const aspects = of('aspect')
  for (const start of [[], thats, openers].filter(list => !list.length || list[0])) {
    const lead = start.length ? [cell('opinionLead', start)] : []
    if (aspects.length) {
      add('Giving a view of an idea', [...lead, cell('topic', aspects), cell('activity', before(infinitives, seems[0] ?? { id: Infinity })), cell('verb', seems), cell('quality', [...adjectives, ...nouns].filter(entry => entry.id > (seems[0]?.id ?? Infinity)))])
      const about = entries.filter(entry => entry.kind === 'subjectCopula' || entry.kind === 'that' && /(?:son|es) que$/.test(entry.es))
      const endsWith = [...clauses, ...nouns, ...of('relativeClause')].filter(entry => entry.id > (about[0]?.id ?? Infinity))
      add('Advantages and disadvantages', [...lead, cell('topic', aspects), cell('object', about), cell('extraDescription', endsWith)])
      const that = thats.filter(entry => entry.es === 'es que')
      add('Advantages and disadvantages', [...(lead.length && start === thats ? [cell('opinionLead', start.filter(entry => !that.includes(entry)))] : lead), cell('topic', aspects), cell('object', nouns), cell('link', that), cell('extraDescription', clauses)])
    }
  }

  const exists = of('nounVerb').filter(entry => entry.exists && !/ /.test(entry.es.replace(/^no /, '')))
  const isThat = of('that').filter(entry => entry.es === 'es que')
  for (const start of [[], [...placeOpeners, ...openers]]) {
    add('What matters most', [...(start.length ? [cell('time', start)] : []), cell('topic', of('topic')), cell('link', isThat), cell('verb', exists), cell('object', nouns.filter(noun => suits({ exists: true, es: '' }, noun)))])
  }

  // 9. Places: vivo en / fui a / viajé + place + with whom
  const placeVerbs = primary(of('placeVerb'))
  for (const group of verbGroups(placeVerbs)) {
    const working = group.filter(entry => entry.job)
    sentences('Working as', [cell('verb', working), cell('object', jobs)], working.length ? working : group)
    const joined = group.filter(entry => / (?:en|a|de)$/.test(entry.es))
    const separate = group.filter(entry => !/ (?:en|a|de|como)$/.test(entry.es))
    const where = details.filter(entry => !/^(?:con|juntos|solo)/.test(entry.es) && !entry.clock).concat(placeOpeners)
    const withWhom = details.filter(entry => /^(?:con|juntos|solo)/.test(entry.es))
    for (const head of new Set(joined.map(entry => / a$/.test(entry.es)))) {
      const verbs = joined.filter(entry => / a$/.test(entry.es) === head)
      const places = [...nouns, ...names].filter(noun => !/^(?:much|poc|demasiad)/.test(noun.es)).filter(noun => !head || !/^el /.test(noun.es))
      sentences('Going or living somewhere', [cell('verb', verbs), cell('object', places)], verbs, { noPlace: true })
      for (const kind of byAgreement(places.filter(noun => noun.number))) sentences('Place with a description', [cell('verb', verbs), cell('object', kind), cell('quality', adjectives.filter(entry => matches(entry, kind[0])))], verbs, { agreement: kind[0], noPlace: true })
      const smallWord = of('preposition').filter(entry => entry.es === 'con')
      sentences('Going with someone', [cell('verb', verbs), cell('object', before(places, smallWord[0] ?? { id: Infinity })), cell('detail', smallWord), cell('second', nouns.filter(noun => noun.id > (smallWord[0]?.id ?? Infinity)))], verbs, { closed: true })
      sentences('Going then doing', [cell('verb', verbs), cell('object', places), cell('joinDescription', links.filter(entry => entry.kind === 'link')), cell('extraDescription', clauses)], verbs, { closed: true })
    }
    sentences('Going or living somewhere', [cell('verb', separate), cell('detail', where)], separate.length ? separate : group, { noPlace: true, detail: false })
    if (withWhom.length) sentences('Where and with whom', [cell('verb', separate), cell('detail', where), cell('second', withWhom)], separate.length ? separate : group, { noPlace: true, detail: false })
    const to = of('preposition').filter(entry => entry.es === 'a')
    sentences('Going somewhere', [cell('verb', separate), cell('link', to), cell('object', names.concat(nouns).filter(noun => !/^el /.test(noun.es)))], separate.length ? separate : group, { noPlace: true })
  }

  // 10. Location: el banco + está + cerca de + la plaza
  const located = entries.filter(entry => /^(?:esta|estan)$/.test(entry.es))
  add('Where something is', [cell('topic', before(nouns, located[0] ?? { id: 0 })), cell('verb', located), cell('detail', of('preposition')), cell('object', nouns.filter(noun => noun.id > (of('preposition')[0]?.id ?? Infinity)))], { priority: 5 })

  // 11. Whole clauses, alone, joined, or after a subject
  for (const group of verbGroups(primary(clauses))) {
    if (openers.length || thats.length || placeOpeners.length || cause.length || conditions.length || exclamations.length || details.length) sentences('Complete action', [cell('verb', group)], group)
    for (const joiner of [links, results]) {
      if (!joiner.length) continue
      const later = clauses.filter(entry => entry.id > joiner[0].id)
      const earlier = group.filter(entry => entry.id < joiner[0].id)
      const middle = details.filter(entry => entry.id < joiner[0].id && (entry.clock || !/^(?:a|al|del|de) /.test(entry.es)))
      sentences('Two actions', [cell('verb', earlier), cell('joinDescription', joiner), cell('extraDescription', later)], group, { closed: true })
      if (middle.length) sentences('Two actions', [cell('verb', earlier), cell('detail', middle), cell('joinDescription', joiner), cell('extraDescription', later)], group, { closed: true, detail: false })
    }
  }
  const thirdPerson = clauses.filter(entry => /^(?:are|have|has|is|shouldn|should|suffer|cause|loves?|likes?|works?|they)\b/.test(entry.en))
  for (const group of [nouns.filter(noun => noun.number === 'p'), nouns.filter(noun => noun.number === 's')]) {
    const plural = group[0]?.number === 'p'
    const fitting = thirdPerson.filter(entry => plural === /^(?:no )?\p{L}+n(?: |$)/u.test(entry.es))
    sentences('Subject + statement', [cell('topic', group), cell('verb', fitting)], fitting.length ? fitting : [group[0] ?? neutral], { agreement: group[0] })
    const verbs = of('infinitiveVerb').filter(entry => takesSubject.test(entry.es) && plural === /n(?: que| a| de)?$/.test(entry.es))
    if (verbs.length) sentences('Subject + verb + infinitive', [cell('topic', before(group, verbs[0])), cell('opinion', verbs), cell('activity', infinitives)], verbs)
  }
  // Openings that already contain a subject: en mi colegio, algunos alumnos solían + pelearse
  const someone = of('that').filter(entry => entry.someone)
  const leads = entries.filter(entry => entry.marryLead || entry.partnerLead || entry.kind === 'subjectCopula' && /(?:pareja|marido|mujer|novi[oa])/.test(entry.es) || /casarme con$/.test(entry.es))
  const traits = [...clauses.filter(entry => !ownAction.test(entry.en)), ...nouns.filter(noun => noun.bare)].filter(entry => entry.id > (someone[0]?.id ?? Infinity))
  add('Ideal person', [cell('opinion', leads), cell('object', someone), cell('extraDescription', traits.filter(entry => entry.kind === 'clause'))], { priority: 5 })
  if (!leads.length || leads.every(entry => entry.id > (someone[0]?.id ?? 0))) add('What someone is like', [cell('opinion', someone), cell('verb', clauses.filter(entry => !ownAction.test(entry.en)))], { priority: 5 })

  // 12. Hope and necessity with the subjunctive
  add('Hope or necessity', [cell('opinion', of('that').filter(entry => entry.hope)), cell('verb', source.filter(entry => entry.subjunctive))], { priority: 5 })

  // 13. Pain, with a remedy
  for (const group of byAgreement(nouns.filter(noun => bodyPart.test(noun.en)))) {
    const verbs = of('pain').filter(entry => entry.number === group[0].number)
    sentences('Pain', [cell('verb', verbs), cell('object', group)], verbs.length ? verbs : [group[0]], { agreement: group[0], closed: true })
    add('Pain and what to do', [cell('verb', verbs), cell('object', group), cell('joinDescription', of('linkInfinitive')), cell('activity', infinitives)])
    add('Pain and what to do', [cell('verb', verbs), cell('object', group), cell('joinDescription', links), cell('opinion', of('infinitiveVerb')), cell('activity', infinitives)])
  }
  // 14. In progress
  const progressive = of('state').filter(entry => entry.progressive)
  sentences('Action in progress', [cell('verb', progressive), cell('gerund', of('gerund'))], progressive.length ? progressive : [neutral])

  // 15. Names and dates
  const naming = of('naming')
  add('Giving a name', [cell('verb', naming.filter(entry => entry.es !== 'se llama')), cell('name', names)], { priority: 5 })
  add('Someone’s name', [cell('topic', people), cell('verb', naming.filter(entry => entry.es === 'se llama')), cell('name', names)], { priority: 5 })
  const date = of('dateCopula')
  const birthday = entries.filter(entry => /cumpleanos$/.test(entry.es))
  add('Date', [cell('topic', birthday), cell('verb', date), cell('degree', of('number')), cell('link', of('preposition').filter(entry => entry.es === 'de')), cell('object', of('month'))], { priority: 5 })
  const birthdayOf = entries.filter(entry => /cumpleanos de$/.test(entry.es))
  add('Someone’s birthday', [cell('topic', birthdayOf), cell('object', people), cell('verb', date), cell('degree', of('number'))])

  // 16. A reason on its own, for lists that only answer "why?"
  if (!wanting.length || !actions.length) {
    for (const end of endings([], neutral)) if (end.length > 1 && end[0].slot === 'reason') add('Reason', end, { priority: 1 })
  }
  // 17. Noun lists with a preposition: con + mi familia, además de + los regalos
  for (const joiner of entries.filter(entry => entry.es === 'ademas de')) {
    const first = nouns.filter(noun => noun.id < joiner.id)
    const second = nouns.filter(noun => noun.id > joiner.id)
    for (const verb of [...of('likeVerb').filter(entry => entry.id < joiner.id), ...of('subjectCopula').filter(entry => !entry.self)]) {
      add('Adding a second thing', [cell('verb', [verb]), cell('object', first.filter(noun => !verb.number || verb.number === noun.number)), cell('joinDescription', [joiner]), cell('extraDescription', second)])
    }
  }
  const small = of('preposition').filter(entry => /^(?:con|en)$/.test(entry.es))
  for (const word of small) {
    const second = [...nouns, ...names].filter(noun => noun.id > word.id)
    for (const verbs of verbSets.values()) {
      sentences('Verb + noun + where or with whom', [cell('verb', verbs), cell('object', nouns.filter(noun => noun.id < word.id && suits(verbs[0], noun))), cell('detail', [word]), cell('second', second)], verbs, { closed: true })
    }
    const working = [...describing.filter(entry => entry.self && entry.number !== 'p'), ...placeVerbs.filter(entry => entry.job)]
    if (working.length && jobs.length) sentences('Job and workplace', [cell('verb', working), cell('object', jobs), cell('detail', [word]), cell('second', second)], working, { closed: true })
  }
  return rows
}
