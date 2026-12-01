import { useEffect, useRef, useState } from 'react'
import { CircleMinus, Coins, Gem, KeyRound, Lightbulb, RotateCcw } from 'lucide-react'
import { maskText } from './model.js'
import { battleMoves, battleResult, claimTreasure, defaultTreasureSeconds, expandWordBattle, settleTreasureAnswer, teams, tileLabel, tilePhrases, treasureRewards, treasureSeconds, treasureSizes, wordBattle } from './game-rules.js'
import { GameHeading, GameOptions, instruction, otherSide, Phrase, promptDefaults, Scoreboard, useSavedGame } from './game-controls.jsx'

function PhraseGrid({ title, rows, columns, words, owners, pending, legal, side, lang, onChoose, bottomUp, rewards }) {
  return <div className={'phrase-grid' + (bottomUp ? ' battle-grid' : ' treasure-grid')}
    style={{ '--tile-columns': columns }} aria-label={title + ' board'} role="group">
    {words.map((phrase, index) => {
      const label = tileLabel(index, columns, rows, bottomUp)
      const owner = owners[index]
      const claimed = owner !== null
      const reward = rewards?.[index]
      const contents = claimed && rewards ? rewardName(reward) : bottomUp ? '' : phrase?.[side]
      const description = [label, contents, claimed ? teams[owner] : null].filter(Boolean).join(' · ')
      return <button key={index} type="button" lang={!contents || claimed && rewards ? 'en' : side === 'target' ? lang : 'en'}
        className={'phrase-tile' + (claimed ? ' claimed team-' + owner : '') + (pending === index ? ' tile-pending' : '')}
        aria-label={description}
        disabled={!legal.has(index) || claimed} onClick={() => onChoose(index)}>
        <span className="tile-coordinate">{label}</span>
        {claimed && rewards && <RewardIcon reward={reward} />}
        {contents && <span className="tile-word">{contents}</span>}
      </button>
    })}
  </div>
}

function TilePrompt({ pending, state, lang, name, audio, turn, onReveal, onCorrect, onPass, countdown, large }) {
  const { phrase } = pending
  const answer = state.response === 'read' ? state.side : otherSide(state.side)
  const prompt = useRef(null)
  useEffect(() => {
    if (!large) return
    prompt.current.focus({ preventScroll: true })
    prompt.current.scrollIntoView({ block: 'nearest' })
  }, [large])
  return <div className={'class-game-card tile-prompt' + (large ? ' battle-prompt' : '')} ref={prompt}
    tabIndex={large ? -1 : undefined} aria-labelledby="tile-prompt-title">
    <div className="tile-prompt-header">
      <h3 id="tile-prompt-title">{pending.label} · {instruction(state.side, state.response, name)}</h3>
      {countdown}
    </div>
    <Phrase phrase={phrase} side={state.side} revealed={pending.revealed} lang={lang} name={name}
      onReveal={onReveal} onListen={audio.enabled ? () => audio.play(phrase, state.side, lang, name) : undefined} />
    {pending.clue && <p className="treasure-clue"><Lightbulb size={17} /> <span>Clue <strong lang={answer === 'target' ? lang : 'en'}>{maskText(phrase[answer], 'ends')}</strong></span></p>}
    <div className="class-game-actions">
      <button type="button" className={'btn team-button team-' + turn} onClick={onCorrect}>Correct · claim square</button>
      <button type="button" className="btn secondary" onClick={onPass}>Pass turn</button>
    </div>
  </div>
}

const newBattle = { ...promptDefaults, words: [], owners: [], turn: 1, pending: null, result: null }

export function WordBattle({ phrases, lang, name, audio }) {
  const { columns, rows } = wordBattle
  const [state, save] = useSavedGame('battle', newBattle, expandWordBattle)
  const { owners, turn, pending, result } = state
  const moves = result ? [] : battleMoves(owners, turn)
  const legal = new Set(pending ? [] : moves)

  function start() {
    if (!phrases.length) return
    save({ ...newBattle, side: state.side, response: state.response,
      words: tilePhrases(phrases, columns * rows), owners: Array(columns * rows).fill(null), lang, name })
  }

  function choose(index) {
    if (!legal.has(index)) return
    const phrase = state.words[index]
    save({ ...state, pending: { index, label: tileLabel(index, columns, rows, true), phrase } })
    audio.play(phrase, state.side, state.lang, state.name)
  }

  function resolve(correct) {
    if (!pending) return
    const next = [...owners]
    if (correct) next[pending.index] = turn
    save({ ...state, owners: next, turn: 1 - turn, pending: null,
      result: correct ? battleResult(next, turn, pending.index) : null })
  }

  const title = 'Word Battle'
  return <section className="class-game tile-game" aria-label={title}>
    <GameHeading title={title} audio={audio} active={!!state.words.length} onRestart={() => save({ ...newBattle, side: state.side, response: state.response })}
      team={result ? result.winner ?? undefined : turn}
      status={result ? result.winner === null ? 'Draw · both teams are blocked' : teams[result.winner] + ' wins!' : teams[turn] + ' team’s turn'} />
    <GameOptions name={state.name ?? name} state={state} save={save} disabled={!!pending} />
    <details className="class-game-rules">
      <summary>How to play</summary>
      <p>Blue starts on the left and Red starts on the right. Call a square on your starting edge. After your first claim, choose an open square that touches any of your squares by an edge or a corner. Answer correctly to claim it. The first team to reach the opposite edge wins.</p>
    </details>
    {state.words.length ? <>
      {pending && <TilePrompt pending={pending} state={state} lang={state.lang} name={state.name} audio={audio} turn={turn} large
        onReveal={() => save({ ...state, pending: { ...pending, revealed: true } })} onCorrect={() => resolve(true)} onPass={() => resolve(false)} />}
      <div className="battle-sides"><strong className="team-1">Blue starts here</strong><strong className="team-0">Red starts here</strong></div>
      <PhraseGrid title={title} rows={rows} columns={columns} words={state.words} owners={owners} pending={pending?.index}
        legal={legal} onChoose={choose} bottomUp />
      {!pending && !moves.length && <div className="class-game-card battle-status">
        <p>{result ? result.winner === null ? 'Neither team can extend its path.' : teams[result.winner] + ' reached the opposite edge.'
          : teams[turn] + ' has no available squares.'}</p>
        {!result && <button type="button" className="btn secondary" onClick={() => save({ ...state, turn: 1 - turn })}>Pass turn</button>}
      </div>}
    </> : <StartBoard phrases={phrases} start={start} />}
  </section>
}

const newTreasure = { ...promptDefaults, size: '6x5', seconds: defaultTreasureSeconds,
  words: [], owners: [], rewards: [], scores: [0, 0], turn: 1, pending: null, bonus: null, last: null, timedOut: null, winner: null }

function resumeTreasure(state) {
  if (!state.pending || state.pending.deadline) return state
  return { ...state, pending: { ...state.pending, deadline: Date.now() + treasureSeconds(state.seconds) * 1000 } }
}

function TreasureCountdown({ deadline, onExpire }) {
  const remaining = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  const [seconds, setSeconds] = useState(remaining)
  useEffect(() => {
    function tick() {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(left)
      if (!left) onExpire()
    }

    const timer = setInterval(tick, 100)
    tick()
    return () => clearInterval(timer)
  }, [deadline, onExpire])

  return <span className={'treasure-clock' + (seconds <= 3 ? ' clock-low' : '')} role="timer" aria-label="Seconds remaining">{seconds}s</span>
}

function StartBoard({ phrases, start }) {
  return <div className="class-game-card">
    {!phrases.length && <p>Add a translated phrase to the sentence builder to play.</p>}
    <button type="button" className="btn primary" disabled={!phrases.length} onClick={start}>Start game</button>
  </div>
}

function rewardName(reward) {
  if (Number.isInteger(reward)) return reward + (reward === 1 ? ' coin' : ' coins')
  return { free: 'Free pass', again: 'Second go', clue: 'Clue', empty: 'Empty' }[reward]
}

function RewardIcon({ reward }) {
  const Icon = Number.isInteger(reward) ? Coins : { free: KeyRound, again: RotateCcw, clue: Lightbulb, empty: CircleMinus }[reward]
  return <Icon className="reward-icon" size={23} aria-hidden="true" />
}

const bonusInstructions = {
  free: 'Free pass · choose any open square without answering.',
  again: 'Second go · choose another square and answer it.',
  clue: 'Clue · choose another square to see a letter clue.',
}

export function FindTreasure({ phrases, lang, name, audio }) {
  const [state, save] = useSavedGame('treasure', newTreasure, resumeTreasure)
  const [columns, rows] = state.size.split('x').map(Number)
  const { words, owners, turn, pending, winner, last, bonus } = state
  const legal = new Set(pending || winner !== null ? [] : owners.flatMap((owner, index) => owner === null ? [index] : []))

  function start() {
    if (!phrases.length) return
    const count = columns * rows
    const rewards = treasureRewards(count)
    const prompts = tilePhrases(phrases, rewards.filter(reward => reward !== 'empty').length)
    let next = 0
    const tiles = rewards.map(reward => reward === 'empty' ? null : prompts[next++])
    save({ ...state, words: tiles, owners: Array(count).fill(null), rewards, lang, name })
  }

  function choose(index) {
    if (!legal.has(index)) return
    const phrase = words[index]
    if (!phrase || bonus === 'free') {
      save(claimTreasure(state, index))
    } else {
      const deadline = Date.now() + treasureSeconds(state.seconds) * 1000
      save({ ...state, timedOut: null, pending: { index, label: tileLabel(index, columns, rows), phrase, clue: bonus === 'clue', deadline } })
    }
    if (phrase) audio.play(phrase, state.side, state.lang, state.name)
  }

  function resolve(correct) {
    const settled = settleTreasureAnswer(state, correct, Date.now())
    if (settled !== state) save(settled)
  }

  const title = 'Find the Treasure'
  return <section className="class-game tile-game" aria-label={title}>
    <GameHeading title={title} audio={audio} active={!!words.length}
      onRestart={() => save({ ...newTreasure, size: state.size, seconds: treasureSeconds(state.seconds), side: state.side, response: state.response })}
      team={winner ?? turn} status={winner === null ? teams[turn] + ' team’s turn' : teams[winner] + ' wins with ' + state.scores[winner] + ' coins!'} />
    <GameOptions name={state.name ?? name} state={state} save={save} disabled={!!pending}>
      <label>Board size<select value={state.size} disabled={!!words.length} onChange={event => save({ ...state, size: event.target.value })}>
        {treasureSizes.map(([width, height]) => <option key={width + 'x' + height} value={width + 'x' + height}>{width} × {height}</option>)}
      </select></label>
      <label>Time limit (seconds)<input type="number" min="1" max="120" step="1" value={state.seconds} disabled={!!pending}
        onChange={event => save({ ...state, seconds: event.target.value })}
        onBlur={() => save({ ...state, seconds: treasureSeconds(state.seconds) })} /></label>
    </GameOptions>
    <Scoreboard scores={state.scores} />
    {words.length ? <div className="tile-game-layout">
      <PhraseGrid title={title} rows={rows} columns={columns} words={words} owners={owners} pending={pending?.index}
        legal={legal} side={state.side} lang={state.lang} onChoose={choose} rewards={state.rewards} />
      {pending ? <TilePrompt pending={pending} state={state} lang={state.lang} name={state.name} audio={audio} turn={turn}
        onReveal={() => save({ ...state, pending: { ...pending, revealed: true } })}
        onCorrect={() => resolve(true)} onPass={() => resolve(false)}
        countdown={<TreasureCountdown deadline={pending.deadline} onExpire={() => resolve(false)} />} />
        : <div className="class-game-card treasure-status" aria-live="polite">
          {state.timedOut ? <strong>Time’s up on {state.timedOut}. The turn passes.</strong>
            : last ? <div className="treasure-reward" key={last.index}>
              <RewardIcon reward={last.reward} />
              <strong>{teams[last.team]} found {last.reward === 'empty' ? 'an empty square' : rewardName(last.reward).toLowerCase()}</strong>
            </div> : <Gem className="reward-icon" size={25} aria-hidden="true" />}
          <p>{winner !== null ? 'All squares have been opened.' : bonus ? bonusInstructions[bonus] : 'Call a square and answer to uncover what is underneath.'}</p>
        </div>}
    </div> : <StartBoard phrases={phrases} start={start} />}
  </section>
}
