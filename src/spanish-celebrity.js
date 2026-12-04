const favourite = /^(?:mi (?:famos[oa]|celebridad|estrella) (?:favorit[oa]|preferid[oa]) es)$/
const stance = /^(?:pienso que|creo que|diria que|opino que)$/
const placeholder = /(?:insert|nombre).*(?:celebrity|celebridad|famos)/
const masculineTitle = /^mi famoso /
const feminineTitle = /^mi famosa /
const genderOf = entry => masculineTitle.test(entry?.es) ? 'm' : feminineTitle.test(entry?.es) ? 'f' : ''

const hairColours = /^(?:rubio|negro|moreno|rojo|castano|gris|blanco)$/
const hairStyles = /^(?:largo|corto|liso|rizado|ondulado|de punta)$/
const eyeColours = /^(?:verdes|azules|marrones|grises|negros|claros|oscuros)$/
const accessories = /^(?:gafas|trenzas|(?:un )?velo|barba|bigote)$/
const appearance = /^(?:calvo|pelirrojo|alto|pequeno|joven|gordo|delgado|moreno|bajo)(?:\/a)?$/
const personality = /^(?:alegre|divertido|listo|tonto|gracioso|independiente|deportivo|simpatico|creativo|amable)(?:\/a)?$/
const comparable = /^(?:creativo|nervioso|perezoso|contento|rico|famoso|conocido|talentoso|guapo|feo|bonito|divertido|listo|independiente|alegre|deportivo|alto|joven)(?:\/a)?$/

const part = (slot, entries) => ({ slot, entries })
const form = (entry, gender) => /o\/a$/i.test(entry.target)
  ? { ...entry, target: entry.target.replace(/o\/a$/i, gender === 'f' ? 'a' : 'o') }
  : entry

export function celebrityRows(entries) {
  const rows = []
  const extended = []
  const find = rule => entries.filter(entry => rule.test(entry.es))
  const leads = find(favourite)
  const followers = find(/^(?:admiro a|sigo a|soy admirador de|soy admiradora de)$/)
  const hair = find(/^el pelo$/)
  const eyes = find(/^los ojos$/)
  if (!leads.length && !followers.length && !hair.length && !eyes.length) return { rows, extended }

  const names = entries.filter(entry => {
    if (placeholder.test(entry.es)) return true
    return !entry.noun && entry.es === entry.en && /^\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+){0,3}$/u.test(entry.target) &&
      !/^(?:hola|no|si|ok)$/.test(entry.es)
  })
  const realNames = names.filter(entry => !placeholder.test(entry.es))
  const nameSlots = names.filter(entry => placeholder.test(entry.es))
  const nameGender = name => genderOf(leads.filter(lead => lead.id < name.id).at(-1))
  const nameExample = (entry, exampleTarget) => placeholder.test(entry.es) ? { ...entry, exampleTarget } : entry
  const add = (cells, label, priority, gender) => {
    if (cells.every(cell => cell.entries.length)) rows.push({ cells, label, priority, agreement: { number: 's', gender } })
  }
  const opinions = find(stance)
  for (const gender of new Set(realNames.map(nameGender).concat(realNames.length ? [] : ''))) {
    const namesForRow = realNames.filter(name => nameGender(name) === gender)
    const usable = namesForRow.length ? namesForRow : nameSlots.map(entry => nameExample(entry, 'una persona famosa'))
    const validLeads = find(favourite).filter(lead => !genderOf(lead) || genderOf(lead) === gender || !namesForRow.length && !!nameSlots.length)
    const label = 'Favourite celebrity'
    const naming = [part('profileLead', validLeads), part('name', usable)]
    add(naming, label, 10, gender)
    add([part('opinion', opinions), ...naming], label, 11, gender)
  }

  const personGender = realNames.length === 1 ? nameGender(realNames[0]) : ''
  const descriptive = matching => find(matching).filter(entry => personGender || !/\/a$/.test(entry.es))
    .map(entry => form(entry, personGender))
  const has = find(/^tiene$/)
  const and = find(/^y$/)
  const carries = find(/^y lleva$/)
  const elaborateHair = [part('joinDescription', and), part('extraDescription', find(hairStyles))]
  const elaborateEyes = [part('joinDescription', carries), part('extraDescription', find(accessories))]
  const hairBase = [part('verb', has), part('object', hair), part('quality', find(hairColours))]
  const eyesBase = [part('verb', has), part('object', eyes), part('quality', find(eyeColours))]
  add(hairBase, 'Hair', 8, 'm')
  add([...hairBase, ...elaborateHair], 'Hair', 9, 'm')
  add(eyesBase, 'Eyes', 8, personGender)
  add([...eyesBase, ...elaborateEyes], 'Eyes and accessories', 9, personGender)

  const description = [part('verb', find(/^es$/)), part('quality', descriptive(appearance))]
  add(description, 'Physical appearance', 7, personGender)
  add([...description, part('joinDescription', find(/^y es$/)), part('extraDescription', descriptive(personality))],
    'Appearance and personality', 9, personGender)
  const readyDescription = find(/^es (?:delgad[oa]|alt[oa]|baj[oa]|joven|calv[oa])$/)
  const personalityClause = find(/^y (?:alegre|amable|independiente)$/)
  add([part('verb', readyDescription), part('extraDescription', personalityClause)], 'Short description', 9, personGender)

  const first = realNames[0]
  const secondNames = [...realNames.slice(1), ...nameSlots.map(entry => nameExample(entry, 'otra celebridad'))]
  const gender = first && nameGender(first)
  const reason = find(/^porque$/)
  const attributes = find(comparable).filter(entry => gender || !/\/a$/.test(entry.es))
    .sort((a, b) => Number(b.id > reason[0]?.id) - Number(a.id > reason[0]?.id))
    .map(entry => form(entry, gender))
  for (const [degrees, link, gloss] of [[/^(?:mas|menos)$/, 'que', /\bthan\b/], [/^tan$/, 'como', /\bas\b/]]) {
    const cells = [part('opinion', followers), part('name', first ? [first] : []), part('comparisonReason', reason),
      part('verb', find(/^es$/)), part('degree', find(degrees)), part('quality', attributes),
      part('link', entries.filter(entry => entry.es === link && gloss.test(entry.en))), part('second', secondNames)]
    if (cells.every(cell => cell.entries.length)) {
      extended.push({ cells, label: 'Celebrity comparison', priority: 12,
        agreement: { number: 's', gender }, extension: 'comparison' })
    }
  }
  return { rows, extended }
}
