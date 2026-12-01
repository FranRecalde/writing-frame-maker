export const boardRules = {
  connect: { columns: 7, rows: 6, length: 4 },
  noughts: { columns: 3, rows: 3, length: 3 },
}

export const teams = ['Red', 'Blue']

export function boardResult(cells, { columns, rows, length }, index) {
  const team = cells[index]
  const row = Math.floor(index / columns)
  const column = index % columns
  for (const [dy, dx] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [index]
    for (const direction of [-1, 1]) {
      for (let step = 1; step < length; step++) {
        const y = row + dy * step * direction
        const x = column + dx * step * direction
        if (y < 0 || y >= rows || x < 0 || x >= columns || cells[y * columns + x] !== team) break
        line.push(y * columns + x)
      }
    }
    if (line.length >= length) return { winner: team, line }
  }
  return cells.every(cell => cell !== null) ? { winner: null, line: [] } : null
}

export function dropSlot(cells, { columns, rows }, column) {
  for (let row = rows - 1; row >= 0; row--) {
    const index = row * columns + column
    if (cells[index] === null) return index
  }
  return -1
}

export function nextPhrase(phrases, previous) {
  const others = phrases.filter(phrase => phrase.target !== previous?.target || phrase.english !== previous?.english)
  const pool = others.length ? others : phrases
  return pool[Math.floor(Math.random() * pool.length)]
}

export const wordBattle = { columns: 7, rows: 5 }
export const treasureSizes = [[6, 5], [4, 3], [5, 5]]

export function shuffle(items) {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = item
  }
  return shuffled
}

export function tilePhrases(phrases, count) {
  if (!phrases.length) return []
  const tiles = []
  while (tiles.length < count) tiles.push(...shuffle(phrases).slice(0, count - tiles.length))
  return tiles
}

export function tileLabel(index, columns, rows, bottomUp = false) {
  const row = Math.floor(index / columns)
  return String.fromCharCode(65 + (bottomUp ? rows - 1 - row : row)) + (index % columns + 1)
}

export function expandWordBattle(state) {
  const { columns, rows } = wordBattle
  if (state.owners.length !== columns * (rows - 1)) return state

  // Insert the new top row so the existing squares keep their original coordinates.
  return {
    ...state,
    words: [...state.words.slice(0, columns), ...state.words],
    owners: [...Array(columns).fill(null), ...state.owners],
    pending: state.pending && { ...state.pending, index: state.pending.index + columns },
  }
}

export function battleMoves(cells, team) {
  const { columns } = wordBattle
  const owned = cells.flatMap((owner, index) => owner === team ? [index] : [])
  const edge = team === 1 ? 0 : columns - 1
  return cells.flatMap((owner, index) => {
    if (owner !== null) return []
    const column = index % columns
    const row = Math.floor(index / columns)
    const adjacent = owned.some(tile => Math.abs(tile % columns - column) <= 1 &&
      Math.abs(Math.floor(tile / columns) - row) <= 1)
    return (owned.length ? adjacent : column === edge) ? [index] : []
  })
}

export function battleResult(cells, team, index) {
  const { columns } = wordBattle
  if (index % columns === (team === 1 ? columns - 1 : 0)) return { winner: team }
  if (!battleMoves(cells, 0).length && !battleMoves(cells, 1).length) return { winner: null }
  return null
}

const specialRewards = ['free', 'again', 'clue']

export function treasureRewards(count) {
  const emptyTiles = Math.max(2, Math.floor(count / 7))
  const rewards = [...specialRewards, 1, 2, 3, ...Array(emptyTiles).fill('empty')]
  const guaranteed = rewards.length
  for (let i = rewards.length; i < count; i++) {
    rewards.push(Math.random() < 0.24 ? specialRewards[i % specialRewards.length] : 1 + Math.floor(Math.random() * 3))
  }
  if (rewards.filter(Number.isInteger).reduce((sum, value) => sum + value, 0) % 2 === 0) {
    const index = rewards.findIndex((reward, i) => i >= guaranteed && Number.isInteger(reward))
    if (index >= 0) rewards[index] = rewards[index] === 3 ? 2 : rewards[index] + 1
    else rewards[rewards.length - 1] = 1
  }
  return shuffle(rewards)
}

export function claimTreasure(state, index) {
  const { turn, rewards } = state
  const reward = rewards[index]
  const bonus = specialRewards.includes(reward) ? reward : null
  const owners = [...state.owners]
  const scores = [...state.scores]
  owners[index] = turn
  if (Number.isInteger(reward)) scores[turn] += reward
  const complete = owners.every(owner => owner !== null)
  return {
    ...state, owners, scores, pending: null, timedOut: null, last: { index, reward, team: turn },
    turn: bonus ? turn : 1 - turn,
    bonus: complete ? null : bonus,
    winner: complete ? Number(scores[1] > scores[0]) : null,
  }
}

export const defaultTreasureSeconds = 10

export function treasureSeconds(value) {
  return value === '' || !Number.isFinite(Number(value))
    ? defaultTreasureSeconds
    : Math.max(1, Math.min(120, Math.round(Number(value))))
}

export function settleTreasureAnswer(state, correct, now) {
  const { pending } = state
  if (!pending) return state
  const expired = now >= pending.deadline
  if (correct && !expired) return claimTreasure(state, pending.index)
  return { ...state, turn: 1 - state.turn, pending: null, bonus: null, timedOut: expired ? pending.label : null }
}
