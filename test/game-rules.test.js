import test from 'node:test'
import assert from 'node:assert/strict'
import { battleMoves, battleResult, boardResult, boardRules, claimTreasure, dropSlot, expandWordBattle, nextPhrase, settleTreasureAnswer, tileLabel, tilePhrases, treasureRewards, treasureSeconds, treasureSizes } from '../src/game-rules.js'

test('classroom boards enforce gravity and recognise wins and draws', () => {
  const connect = boardRules.connect
  const cells = Array(42).fill(null)
  assert.equal(dropSlot(cells, connect, 0), 35)
  cells[35] = 1
  assert.equal(dropSlot(cells, connect, 0), 28)
  for (const index of [0, 7, 14, 21, 28]) cells[index] = 0
  assert.equal(dropSlot(cells, connect, 0), -1)

  for (const line of [[35, 36, 37, 38], [14, 21, 28, 35], [14, 22, 30, 38], [17, 23, 29, 35]]) {
    const board = Array(42).fill(null)
    for (const index of line) board[index] = 1
    const result = boardResult(board, connect, line[1])
    assert.equal(result.winner, 1)
    assert.deepEqual([...result.line].sort((a, b) => a - b), line)
  }
  assert.equal(boardResult(cells, connect, 35), null)
  assert.deepEqual(boardResult([0, 1, 0, 0, 1, 1, 1, 0, 0], boardRules.noughts, 8), { winner: null, line: [] })
  assert.equal(boardResult([0, 1, null, 1, 0, null, null, null, 0], boardRules.noughts, 8).winner, 0)
})

test('classroom prompts avoid repeating the previous phrase when another is available', () => {
  const first = { target: 'hola', english: 'hello' }
  const second = { target: 'adiós', english: 'goodbye' }
  assert.equal(nextPhrase([first, second], { ...first }), second)
  assert.equal(nextPhrase([first], first), first)
})

test('Word Battle starts at opposite edges and only extends through open adjacent squares', () => {
  const cells = Array(35).fill(null)
  assert.equal(tileLabel(28, 7, 5, true), 'A1')
  assert.equal(tileLabel(6, 7, 5, true), 'E7')
  assert.deepEqual(battleMoves(cells, 1), [0, 7, 14, 21, 28])
  assert.deepEqual(battleMoves(cells, 0), [6, 13, 20, 27, 34])
  cells[28] = 1
  cells[29] = 0
  assert.deepEqual(battleMoves(cells, 1), [21, 22])
  for (const move of [22, 16, 10, 11, 19, 27]) {
    assert.ok(battleMoves(cells, 1).includes(move))
    cells[move] = 1
    assert.equal(battleResult(cells, 1, move)?.winner ?? null, move === 27 ? 1 : null)
  }
  const blocked = Array.from({ length: 35 }, (_, i) => i % 7 <= 2 ? 1 : 0)
  assert.deepEqual(battleResult(blocked, 1, 2), { winner: null })
})

test('Treasure boards repeat phrases and always contain an odd coin total with all rewards represented', () => {
  for (const [width, height] of treasureSizes) {
    const count = width * height
    const phrases = [{ target: 'hola' }, { target: 'adiós' }]
    const words = tilePhrases(phrases, count)
    assert.equal(words.length, count)
    assert.deepEqual(new Set(words), new Set(phrases))
    for (let attempt = 0; attempt < 30; attempt++) {
      const rewards = treasureRewards(count)
      assert.equal(rewards.length, count)
      assert.deepEqual(new Set(rewards), new Set(['free', 'again', 'clue', 'empty', 1, 2, 3]))
      assert.ok(rewards.filter(reward => reward === 'empty').length >= 2)
      assert.equal(rewards.filter(Number.isInteger).reduce((a, b) => a + b, 0) % 2, 1)
    }
  }
})

test('Treasure bonuses keep the turn, coins alternate it, and the last square declares the winner', () => {
  let state = { owners: Array(5).fill(null), rewards: ['free', 'again', 'clue', 2, 3], turn: 1, scores: [0, 0] }
  for (const [index, bonus] of ['free', 'again', 'clue'].entries()) {
    state = claimTreasure(state, index)
    assert.equal(state.bonus, bonus)
    assert.equal(state.turn, 1)
    assert.equal(state.owners[index], 1)
  }
  state = claimTreasure(state, 3)
  assert.deepEqual(state.scores, [0, 2])
  assert.equal(state.turn, 0)
  assert.equal(state.bonus, null)
  assert.equal(state.winner, null)
  state = claimTreasure(state, 4)
  assert.deepEqual(state.scores, [3, 2])
  assert.equal(state.winner, 0)
})

test('a saved Word Battle keeps its coordinates and pending prompt when the fifth row is added', () => {
  const words = Array.from({ length: 28 }, (_, i) => ({ target: String(i) }))
  const owners = Array(28).fill(null)
  owners[21] = 1
  const saved = { words, owners, pending: { index: 15, label: 'B2', phrase: words[15] } }
  const expanded = expandWordBattle(saved)
  assert.equal(expanded.words.length, 35)
  assert.equal(expanded.owners[28], 1)
  assert.equal(expanded.pending.index, 22)
  assert.equal(tileLabel(expanded.pending.index, 7, 5, true), expanded.pending.label)
  assert.equal(expanded.words[22], saved.pending.phrase)
  assert.equal(expandWordBattle(expanded), expanded)
})

test('Treasure empty squares yield no coins and timed-out answers cannot claim a square', () => {
  const board = { owners: [null, null], rewards: ['empty', 1], scores: [0, 0], turn: 1, bonus: 'free' }
  const empty = claimTreasure(board, 0)
  assert.deepEqual(empty.scores, [0, 0])
  assert.equal(empty.turn, 0)
  assert.equal(empty.bonus, null)
  assert.equal(empty.last.reward, 'empty')

  const timed = { ...empty, pending: { index: 1, label: 'A2', deadline: 11000 } }
  assert.equal(settleTreasureAnswer(timed, true, 10999).winner, 0)
  const expired = settleTreasureAnswer(timed, true, 11000)
  assert.equal(expired.timedOut, 'A2')
  assert.equal(expired.owners[1], null)
  assert.equal(expired.turn, 1)
  assert.equal(expired.pending, null)
  assert.equal(settleTreasureAnswer(timed, false, 10000).timedOut, null)
  assert.equal(treasureSeconds(''), 10)
  assert.equal(treasureSeconds('7'), 7)
})
