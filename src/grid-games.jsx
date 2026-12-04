import { useEffect, useRef, useState } from 'react'
import { CircleMinus, Coins, Gem, KeyRound, Lightbulb, RotateCcw, Swords } from 'lucide-react'
import { generateSentences } from './activities.js'
import { maskText } from './model.js'
import { battleOptions, claimTreasure, defaultTreasureSeconds, expandWordBattle, nextPhrase, settleBattleAnswer, settleTreasureAnswer, teams, tileLabel, tilePhrases, treasureRewards, treasureSeconds, treasureSizes, wordBattle } from './game-rules.js'
import { GameHeading, GameOptions, instruction, otherSide, Phrase, promptDefaults, Scoreboard, useSavedGame } from './game-controls.jsx'

function PhraseGrid({ title, rows, columns, words, owners, pending, legal, side, lang, onChoose, bottomUp, rewards,
  challenging = false, winningLine, connected }) {
  return <div className={'phrase-grid' + (bottomUp ? ' battle-grid' : ' treasure-grid')}
    style={{ '--tile-columns': columns, '--tile-rows': rows }} aria-label={title + ' board'} role="group">
    {words.map((phrase, index) => {
      const label = tileLabel(index, columns, rows, bottomUp)
      const owner = owners[index]
      const claimed = owner !== null
      const reward = rewards?.[index]
      const contents = claimed && rewards ? rewardName(reward) : bottomUp ? '' : phrase?.[side]
      const challengeable = challenging && legal.has(index)
      const cutOff = claimed && connected && !connected[owner].has(index)
      const winning = winningLine?.includes(index)
      const description = [label, contents, claimed ? teams[owner] : null, cutOff ? 'cut off from its starting edge' : null,
        challengeable ? 'available to challenge' : null, winning ? 'winning route' : null].filter(Boolean).join(' · ')
      return <button key={index} type="button" lang={!contents || claimed && rewards ? 'en' : side === 'target' ? lang : 'en'}
        className={'phrase-tile' + (claimed ? ' claimed team-' + owner : '') + (pending === index ? ' tile-pending' : '') +
          (challengeable ? ' battle-challengeable' : '') + (cutOff ? ' battle-cut-off' : '') + (winning ? ' battle-winning-tile' : '')}
        aria-label={description}
        disabled={!legal.has(index) || (claimed && !challengeable)} onClick={() => onChoose(index)}>
        <span className="tile-coordinate">{label}</span>
        {challengeable && <Swords className="battle-tile-swords" size={16} aria-hidden="true" />}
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
      <h3 id="tile-prompt-title">{pending.challenge ? 'Challenge ' : ''}{pending.label} · {instruction(state.side, state.response, name)}</h3>
      {countdown}
    </div>
    <Phrase phrase={phrase} side={state.side} revealed={pending.revealed} lang={lang} name={name}
      onReveal={onReveal} onListen={audio.enabled ? () => audio.play(phrase, state.side, lang, name) : undefined} />
    {pending.clue && <p className="treasure-clue"><Lightbulb size={17} /> <span>Clue <strong lang={answer === 'target' ? lang : 'en'}>{maskText(phrase[answer], 'ends')}</strong></span></p>}
    <div className="class-game-actions">
      <button type="button" className={'btn team-button team-' + turn} onClick={onCorrect}>
        {pending.challenge ? 'Correct · flip tile' : 'Correct · claim square'}
      </button>
      <button type="button" className="btn secondary" onClick={onPass}>{pending.challenge ? 'Incorrect · use challenge' : 'Pass turn'}</button>
    </div>
  </div>
}

const newBattle = { ...promptDefaults, words: [], owners: [], turn: 1, pending: null, result: null,
  challenges: [true, true], challengePhrases: [] }

export function WordBattle({ frame, phrases, lang, name, audio }) {
  const { columns, rows } = wordBattle
  const [state, save] = useSavedGame('battle', newBattle, expandWordBattle)
  const [challengeMode, setChallengeMode] = useState(false)
  const { owners, turn, pending, result, challenges } = state
  const options = teams.map((_, side) => battleOptions(owners, side, challenges[side]))
  const { claims, challenges: targets } = options[turn]
  const connected = options.map(option => option.connected)
  const challenging = challengeMode && targets.length > 0
  const legal = new Set(pending || result ? [] : challenging ? targets : claims)

  function start() {
    if (!phrases.length) return
    const challengePhrases = generateSentences(frame, 41, 12)
      .filter(({ chunks }) => chunks.length > 1).map(({ target, english }) => ({ target, english }))
    save({ ...newBattle, side: state.side, response: state.response,
      words: tilePhrases(phrases, columns * rows), owners: Array(columns * rows).fill(null), lang, name, challengePhrases })
  }

  function choose(index) {
    if (!legal.has(index)) return
    const original = state.words[index]
    let phrase = original
    if (challenging) {
      const pool = state.challengePhrases.length ? state.challengePhrases : state.words
      const alternatives = pool.filter(phrase => phrase.target !== original.target || phrase.english !== original.english)
      phrase = nextPhrase(alternatives.length ? alternatives : pool, state.previousChallenge)
    }
    save({ ...state, pending: { index, label: tileLabel(index, columns, rows, true), phrase, challenge: challenging } })
    setChallengeMode(false)
    audio.play(phrase, state.side, state.lang, state.name)
  }

  function resolve(correct) {
    const settled = settleBattleAnswer(state, correct)
    if (settled !== state) save(settled)
  }

  const title = 'Word Battle'
  return <section className="class-game tile-game" aria-label={title}>
    <GameHeading title={title} audio={audio} active={!!state.words.length} onRestart={() => {
      setChallengeMode(false)
      save({ ...newBattle, side: state.side, response: state.response })
    }}
      team={result ? result.winner ?? undefined : turn}
      status={result ? result.winner === null ? 'Draw · both teams are blocked' : teams[result.winner] + ' wins!' : teams[turn] + ' team’s turn'} />
    <GameOptions name={state.name ?? name} state={state} save={save} disabled={!!pending} />
    <details className="class-game-rules">
      <summary>How to play</summary>
      <ol className="battle-rules-list">
        <li><strong>Cross the board.</strong> Blue goes from left to right. Red goes from right to left. Claim your first tile on your starting edge. Then answer correctly to claim an open tile touching your connected route. Edges and corners both count.</li>
        <li><strong>Challenge once per team.</strong> Choose <em>Challenge a tile</em> and pick a highlighted opponent tile touching your route. Translate the new prompt to flip the tile. Either answer uses your challenge and ends your turn.</li>
        <li><strong>Stay connected.</strong> Only tiles linked to your starting edge can extend your route. Reach the far edge to win. If neither team can move or challenge, the furthest connected route wins. Equal progress is a draw.</li>
      </ol>
      <div className="battle-rule-example" aria-hidden="true">
        <span className="team-1">B1</span><span className="team-1">B2</span>
        <span className="team-0 battle-example-target">B3 <Swords size={13} /></span><span>B4</span>
      </div>
      <p className="battle-rule-caption">Example: Blue’s route reaches B2, so Blue can challenge Red on B3.</p>
    </details>
    {state.words.length ? <>
      {pending && <TilePrompt pending={pending} state={pending.challenge ? { ...state, response: 'translate' } : state}
        lang={state.lang} name={state.name} audio={audio} turn={turn} large
        onReveal={() => save({ ...state, pending: { ...pending, revealed: true } })} onCorrect={() => resolve(true)} onPass={() => resolve(false)} />}
      <div className="battle-toolbar">
        <div className="battle-team team-1"><strong>Blue → right edge</strong><span>{challenges[1] ? '1 challenge left' : 'Challenge used'}</span></div>
        {!pending && !result && <button type="button" className={'btn ' + (challenging ? 'primary' : 'secondary')}
          aria-pressed={challenging} disabled={!targets.length} onClick={() => setChallengeMode(mode => !mode)}>
          <Swords size={17} /> {challenging ? 'Cancel challenge' : 'Challenge a tile'}
        </button>}
        <div className="battle-team team-0"><strong>← Red heads left</strong><span>{challenges[0] ? '1 challenge left' : 'Challenge used'}</span></div>
      </div>
      {!pending && !result && <p className="battle-move-hint" role="status">{challenging ? 'Choose a highlighted opponent tile.'
        : !challenges[turn] ? teams[turn] + ' has used its challenge.'
        : targets.length ? 'Challenge a tile now, or save it for later.' : 'Reach an opponent tile to use your challenge.'}</p>}
      <PhraseGrid title={title} rows={rows} columns={columns} words={state.words} owners={owners} pending={pending?.index}
        legal={legal} onChoose={choose} bottomUp challenging={challenging} winningLine={result?.line} connected={connected} />
      {!pending && (result || !claims.length) && <div className="class-game-card battle-status">
        <p>{result ? result.winner === null ? 'Both teams are blocked with equal progress.'
          : teams[result.winner] + (result.byProgress ? ' made it furthest across the board.' : ' connected both edges.')
          : targets.length ? 'There are no open moves. Use your challenge to try to extend your route.'
            : teams[turn] + ' has no available tiles.'}</p>
        {!result && !targets.length && <button type="button" className="btn secondary"
          onClick={() => save({ ...state, turn: 1 - turn })}>Pass turn</button>}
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
