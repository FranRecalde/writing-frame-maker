import { framePages, generateSentences, shuffler } from './activities.js'
import { baseLanguage } from './languages.js'
import { gridTracks, maskText } from './model.js'

const definitions = [
  ['label', 'Etiqueta los dibujos', 'Écris le mot', 'Schreib das Wort', 'Write the word or chunk for each picture.'],
  ['match', 'Empareja', 'Relie', 'Verbinde', 'Match each picture to a word. Write the letter in the box.'],
  ['gapfill', 'Completa las frases', 'Complète les phrases', 'Ergänze die Sätze', 'Use the picture to fill the gap in the sentence.'],
  ['bingo', 'Bingo', 'Loto', 'Bingo', 'Listen and cross out each picture you hear. The teacher reads from the notes.'],
  ['listen', 'Escucha y numera', 'Écoute et numérote', 'Hör zu und nummeriere', 'Number the pictures in the order you hear them.'],
  ['anagram', 'Ordena las letras', 'Remets les lettres dans l’ordre', 'Ordne die Buchstaben', 'Use the picture and put the letters in order.'],
  ['wordsearch', 'Sopa de letras', 'Mots cachés', 'Wortsuchrätsel', 'Find each word and tick its picture. Spaces and punctuation are omitted.'],
  ['truefalse', '¿Verdadero o falso?', 'Vrai ou faux ?', 'Richtig oder falsch?', 'Check each label against the picture and correct the false ones.'],
  ['translate', 'Traduce', 'Traduis', 'Übersetze', 'Translate the given words under each picture.'],
  ['dominoes', 'Dominó', 'Dominos', 'Domino', 'Cut out the pieces and link each picture to its matching word in a loop.'],
  ['sentence', 'Frase con imágenes', 'Phrase en images', 'Bildersatz', 'Use one picture from each column to write a sentence in the target language.'],
  ['frame', 'Frases en imágenes', 'Grille en images', 'Satzbaukasten mit Bildern', 'Choose one picture per column in one track and say or write a sentence.'],
]
const english = ['Label the pictures', 'Match', 'Gap fill', 'Bingo', 'Listen and number', 'Anagrams', 'Word search', 'True or false', 'Translate', 'Dominoes', 'Picture sentence', 'Picture frame']

export function pictureActivities(lang) {
  const index = ['es', 'fr', 'de'].indexOf(baseLanguage(lang)) + 1
  return definitions.map(([id, es, fr, de, description], i) => ({
    id, title: [english[i], es, fr, de][index], name: english[i], description,
  }))
}

export const pictureChoices = definitions.map(([id]) => 'pictures:' + id)
export const pictureLabels = (card, mode) => [mode === 'english' ? '' : card.target, mode === 'target' ? '' : card.english]
export function frameLabels(card, languages, mode) {
  const [target, english] = card.image && mode ? pictureLabels(card, mode) : [card.target, card.english]
  return [maskText(target, languages[0]), maskText(english, languages[1])]
}

function wordSearch(cards, shuffle) {
  const words = cards.slice(0, 8).map(card => card.target.toUpperCase().replace(/[^\p{L}]/gu, ''))
    .filter(word => word.length > 0 && word.length <= 24)
  if (!words.length) return null
  const width = Math.max(8, ...words.map(word => word.length))
  const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ' + words.join('')]
  const height = Math.max(8, words.length + 1)
  const rows = shuffle(Array.from({ length: height }, (_, i) => i)).slice(0, words.length)
  const grid = Array.from({ length: height }, () => shuffle(alphabet).slice(0, width))
  const solution = grid.map(row => row.map(() => '·'))
  words.forEach((word, i) => {
    const letters = [...word]
    if (i % 2) letters.reverse()
    const start = shuffle(Array.from({ length: width - letters.length + 1 }, (_, j) => j))[0]
    grid[rows[i]].splice(start, letters.length, ...letters)
    solution[rows[i]].splice(start, letters.length, ...letters)
  })
  return { grid: grid.map(row => row.join(' ')), solution: solution.map(row => row.join(' ')) }
}

export function pictureSlides(frame, seed, choices, mode) {
  const shuffle = shuffler(seed + 317)
  const illustrated = frame.cards.filter(card => card.image)
  const cards = shuffle(illustrated.filter(card => card.target.trim() && card.english.trim()))
  const pool = [...new Map(cards.map(card => [card.target.toLocaleLowerCase(), card])).values()]
  const set = pool.slice(0, 6)
  const locale = baseLanguage(frame.lang)
  const [yes, no] = locale === 'de' ? ['R', 'F'] : ['V', 'F']
  const withAnswers = { es: 'Soluciones', fr: 'Corrigé', de: 'Lösungen' }[locale] ?? 'Answers'
  const items = (entries, captions = []) => entries.map((card, i) => ({ cards: [card], caption: captions[i] }))
  const definitions = pictureActivities(frame.lang)
  const output = []
  function add(id, data, answer, suffix = '') {
    const { title, description } = definitions.find(item => item.id === id)
    const common = { id: 'pictures', activity: id, labelMode: mode }
    output.push({ ...common, title: title + suffix, subtitle: description, ...data })
    output.push({ ...common, title: title + suffix + ' — ' + withAnswers, answer: true, ...answer })
  }
  const answerRows = entries => items(entries, entries.map(card => card.target))
  for (const { id } of definitions.filter(item => choices.has('pictures:' + item.id))) {
    if (!set.length && id !== 'frame') {
      add(id, { rows: ['Add labelled pictures to the grid to create this activity.'] }, { rows: ['No pictured chunks.'] })
      continue
    }
    if (id === 'label') add(id, { pictures: items(set, set.map(() => '________________')) }, { pictures: answerRows(set) })
    if (id === 'match') {
      const mixed = shuffle(set)
      const letter = card => 'ABCDEF'[mixed.indexOf(card)]
      add(id, { pictures: items(set, set.map(() => '□')), bank: mixed.map(card => letter(card) + '. ' + card.target) },
        { pictures: items(set, set.map(card => letter(card) + '. ' + card.target)) })
    }
    if (id === 'gapfill' || id === 'sentence') {
      const tracks = gridTracks(frame, frame.cards.filter(card => card.target.trim() && card.english.trim()))
      const allowed = new Map()
      tracks.forEach((track, row) => {
        const occupied = track.filter(cell => cell.length)
        const firstPicture = track.findIndex(cell => cell.some(card => card.image))
        if (firstPicture < 0) return
        if (id === 'sentence' && occupied.some(cell => !cell.some(card => card.image))) return
        allowed.set(row, firstPicture)
      })
      const source = { ...frame, cards: frame.cards.filter(card => allowed.has(card.row) &&
        (card.image || id === 'gapfill' && card.col !== allowed.get(card.row))) }
      const examples = generateSentences(source, seed, 3)
      const pictures = examples.map(item => {
        const clue = item.chunks.find(card => card.image)
        return id === 'sentence' ? { cards: item.chunks, caption: '________________________________' } :
          { cards: [clue], caption: item.chunks.map(card => card === clue ? '__________' : card.target).join(' ') }
      })
      const missing = id === 'sentence' ? 'Add at least one labelled picture to every occupied column in the same track.' :
        'Add a picture to a sentence track to make clues.'
      add(id, pictures.length ? { pictures, wide: true } : { rows: [missing] },
        pictures.length ? { wide: true, pictures: examples.map((item, index) => ({ cards: pictures[index].cards, caption: item.target })) } :
          { rows: ['No pictured sentence could be made.'] })
    }
    if (id === 'bingo') {
      const calls = shuffle(pool.slice(0, 12))
      const size = Math.min(9, Math.max(1, calls.length - 1))
      const first = calls.slice(0, size)
      const count = Math.min(3, calls.length)
      for (let i = 0; i < count; i++) {
        const board = first.map((_, j) => calls[(i + j) % calls.length])
        add(id, { pictures: items(board), showLabels: true, script: calls.map(card => card.target) },
          { pictures: items(board, board.map(card => String(calls.indexOf(card) + 1))), script: calls.map(card => card.target) }, ' · ' + (i + 1))
      }
    }
    if (id === 'listen') {
      const order = shuffle(set)
      add(id, { pictures: items(set, set.map(() => '□')), script: order.map(card => card.target) },
        { pictures: items(set, set.map(card => String(order.indexOf(card) + 1))) })
    }
    if (id === 'anagram') {
      const scrambled = card => card.target.split(/\s+/).map(word => {
        const letters = [...word]
        const mixed = shuffle(letters)
        if (mixed.join('') === word) mixed.push(mixed.shift())
        return mixed.join('')
      }).join(' / ')
      add(id, { pictures: items(set, set.map(scrambled)) }, { pictures: answerRows(set) })
    }
    if (id === 'wordsearch') {
      const chosen = set.filter(card => {
        const word = card.target.replace(/[^\p{L}]/gu, '')
        return word.length && word.length <= 24
      })
      const puzzle = wordSearch(chosen, shuffle)
      add(id, puzzle ? { puzzle: puzzle.grid, pictures: items(chosen, chosen.map(() => '□')) } : { rows: ['Add shorter target-language chunks.'] },
        puzzle ? { puzzle: puzzle.solution, pictures: answerRows(chosen) } : { rows: ['No words fit the puzzle.'] })
    }
    if (id === 'truefalse') {
      const shown = set.map((card, i) => i % 2 ? set[(i + 1) % set.length] : card)
      add(id, { pictures: items(set, shown.map(card => card.target + '   ' + yes + ' / ' + no)) },
        { pictures: items(set, set.map((card, i) => (card === shown[i] ? yes : no) + ' · ' + card.target)) })
    }
    if (id === 'translate') add(id, { pictures: items(set, set.map(card => (mode === 'target' ? card.target : card.english) + '  __________')) },
      { pictures: items(set, set.map(card => mode === 'target' ? card.english : card.target)) })
    if (id === 'dominoes') add(id, { pictures: shuffle(items(set, set.map((_, i) => '│ ' + set[(i + 1) % set.length].target))) },
      { rows: [set.map(card => card.target).concat(set[0].target).join('  →  ')] })
    if (id === 'frame') {
      const pages = framePages(frame)
      const examples = generateSentences({ ...frame, cards: illustrated }, seed, 4).map(item => item.target)
      for (const [i, page] of pages.entries()) add(id, { page, picturesOnly: true, languages: ['hidden', 'hidden'] },
        { rows: examples }, pages.length > 1 ? ' · ' + (i + 1) : '')
    }
  }
  return output
}
