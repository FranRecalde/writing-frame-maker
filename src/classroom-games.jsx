import { useEffect, useState } from 'react'
import { masks } from './model.js'
import { GameHeading, GameOptions, instruction, Phrase, promptDefaults, Scoreboard, useSavedGame } from './game-controls.jsx'
import { FindTreasure, WordBattle } from './grid-games.jsx'
import { boardResult, boardRules, dropSlot, nextPhrase, teams } from './game-rules.js'

export const classroomGames = [
  ['connect', 'Connect Four'], ['noughts', 'Noughts and Crosses'], ['bobup', 'Bobup'],
  ['battle', 'Word Battle'], ['treasure', 'Find the Treasure'],
]

function BoardGame({ game, title, phrases, lang, name, audio }) {
  const rules = boardRules[game]
  const connect = game === 'connect'
  const initial = { ...promptDefaults, cells: Array(rules.columns * rules.rows).fill(null), turn: 0, pending: null, result: null }
  const [state, save] = useSavedGame(game, initial)
  const { cells, turn, pending, result } = state
  const locked = !!pending || !!result || !phrases.length

  function choose(index) {
    if (locked || index < 0 || cells[index] !== null) return
    const phrase = nextPhrase(phrases, state.previous)
    save({ ...state, pending: { index, phrase, lang, name, revealed: false } })
    audio.play(phrase, state.side, lang, name)
  }

  function resolve(correct) {
    const next = [...cells]
    if (correct) next[pending.index] = turn
    save({
      ...state, cells: next, turn: 1 - turn, pending: null, previous: pending.phrase,
      result: correct ? boardResult(next, rules, pending.index) : null,
    })
  }

  return <section className="class-game" aria-label={title}>
    <GameHeading title={title} audio={audio} active={!!(state.previous || pending)}
      onRestart={() => save({ ...initial, side: state.side, response: state.response })}
      team={result ? result.winner ?? undefined : turn}
      status={result ? result.winner === null ? 'Draw' : teams[result.winner] + ' wins!' : teams[turn] + ' team’s turn'} />
    <GameOptions name={name} state={state} save={save} disabled={!!pending} />
    <div className={'class-board-layout' + (connect ? ' connect-layout' : '')}>
      <div className={'class-board ' + (connect ? 'connect-board' : 'noughts-board')} aria-label={title + ' board'}>
        {connect && Array.from({ length: rules.columns }, (_, col) => {
          const index = dropSlot(cells, rules, col)
          return <button key={col} type="button" className="class-drop" aria-label={'Drop in column ' + (col + 1)}
            disabled={locked || index < 0} onClick={() => choose(index)}>{col + 1} <span aria-hidden="true">↓</span></button>
        })}
        {cells.map((team, index) => {
          const label = 'Row ' + (Math.floor(index / rules.columns) + 1) + ', column ' + (index % rules.columns + 1)
          const classes = ['class-slot', team !== null ? 'team-' + team : '', pending?.index === index ? 'slot-pending' : '',
            result?.line.includes(index) ? 'slot-win' : ''].join(' ')
          const description = label + (team === null ? ', empty' : ', ' + teams[team])
          return connect
            ? <span key={index} className={classes} title={description} aria-label={description} role="img" />
            : <button key={index} type="button" className={classes} aria-label={description}
              disabled={locked || team !== null} onClick={() => choose(index)}>{team === 0 ? '×' : team === 1 ? '○' : ''}</button>
        })}
      </div>
      <div className="class-game-card">
        {pending ? <>
          <h3>{instruction(state.side, state.response, pending.name)}</h3>
          <Phrase phrase={pending.phrase} side={state.side} lang={pending.lang} name={pending.name}
            revealed={pending.revealed} onReveal={() => save({ ...state, pending: { ...pending, revealed: true } })}
            onListen={audio.enabled ? () => audio.play(pending.phrase, state.side, pending.lang, pending.name) : undefined} />
          <div className="class-game-actions">
            <button type="button" className={'btn team-button team-' + turn} onClick={() => resolve(true)}>Correct · claim {connect ? 'counter' : 'square'}</button>
            <button type="button" className="btn secondary" onClick={() => resolve(false)}>Pass turn</button>
          </div>
        </> : <p>{result ? 'Start again to clear the board.'
          : !phrases.length ? 'Add a translated phrase to the sentence builder to play.'
          : connect ? 'Choose a column and answer to drop a counter.' : 'Choose a square and answer to claim it.'}</p>}
      </div>
    </div>
  </section>
}

const bobupDefaults = { side: 'target', response: 'read', mask: 'full', scores: [0, 0], round: null }

function Bobup({ phrases, lang, name, audio }) {
  const [state, save] = useSavedGame('bobup', bobupDefaults)
  const [roll, setRoll] = useState(null)
  const { round } = state
  const prompt = roll?.phrase ?? round?.phrase
  const side = round?.side ?? state.side
  const response = round?.response ?? state.response
  const roundName = round?.name ?? name
  const awaitingPoint = !!round && !round.scored

  function stop(phrase) {
    save({ ...state, round: { ...round, phrase } })
    setRoll(null)
  }

  useEffect(() => {
    if (!roll) return
    const timer = setTimeout(() => {
      if (roll.remaining === 1) stop(roll.phrase)
      else setRoll({ phrase: nextPhrase(phrases, roll.phrase), remaining: roll.remaining - 1 })
    }, 360)
    return () => clearTimeout(timer)
  }, [roll, phrases, state])

  function start() {
    const phrase = nextPhrase(phrases, round?.phrase)
    if (!phrase) return
    save({ ...state, round: { phrase, side: state.side, mask: state.mask, response: state.response, lang, name } })
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && phrases.length > 1) {
      setRoll({ phrase, remaining: 14 })
    }
  }

  function award(team) {
    const scores = state.scores.map((score, i) => score + Number(i === team))
    save({ ...state, scores, round: { ...round, scored: true, point: team } })
  }

  return <section className="class-game bobup-game" aria-label="Bobup">
    <GameHeading title="Bobup" status="First correct answer earns a point." audio={audio} active={!!round}
      onRestart={() => { setRoll(null); save({ ...state, scores: [0, 0], round: null }) }} />
    <GameOptions name={name} state={state} save={save} disabled={awaitingPoint}>
      <label>Letter clues<select value={state.mask} disabled={awaitingPoint} onChange={event => save({ ...state, mask: event.target.value })}>
        {masks.filter(([value]) => value !== 'hidden').map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </GameOptions>
    <Scoreboard scores={state.scores} />
    <div className="class-game-card bobup-card">
      <h3 role="status">{roll ? 'Shuffling phrases…' : round
        ? round.scored ? round.point === null ? 'No point this round' : teams[round.point] + ' team scores'
          : instruction(side, response, roundName)
        : phrases.length ? 'Choose your settings and start a round.' : 'Add a translated phrase to the sentence builder to play.'}</h3>
      {prompt && <div aria-live={roll ? 'off' : 'polite'}>
        <Phrase phrase={prompt} side={side} mask={round.mask} lang={round.lang} name={round.name}
          revealed={!roll && round.revealed} onReveal={!roll ? () => save({ ...state, round: { ...round, revealed: true } }) : undefined}
          onListen={!roll && audio.enabled ? () => audio.play(prompt, side, round.lang, round.name) : undefined} />
      </div>}
      <div className="class-game-actions">
        {roll ? <button type="button" className="btn primary" onClick={() => stop(roll.phrase)}>Stop</button>
          : awaitingPoint ? <>
            {teams.map((team, i) => <button key={team} type="button" className={'btn team-button team-' + i} onClick={() => award(i)}>Point to {team}</button>)}
            <button type="button" className="btn secondary" onClick={() => award(null)}>No point</button>
          </> : <button type="button" className="btn primary" disabled={!phrases.length} onClick={start}>{round ? 'Next round' : 'Start round'}</button>}
      </div>
    </div>
  </section>
}

export function ClassroomGame({ game, frame, name, audio }) {
  const pairs = new Map()
  for (const card of frame.cards) {
    const target = card.target.trim()
    const english = card.english.trim()
    if (target && english) pairs.set(JSON.stringify([target, english]), { target, english })
  }
  const props = { phrases: [...pairs.values()], lang: frame.lang, name, audio }
  if (game === 'bobup') return <Bobup {...props} />
  if (game === 'battle') return <WordBattle {...props} frame={frame} />
  if (game === 'treasure') return <FindTreasure {...props} />
  return <BoardGame {...props} game={game} title={classroomGames.find(([id]) => id === game)[1]} />
}
