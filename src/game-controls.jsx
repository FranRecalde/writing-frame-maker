import { useState } from 'react'
import { RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { maskText } from './model.js'
import { teams } from './game-rules.js'

export const promptDefaults = { side: 'target', response: 'translate' }
export const otherSide = side => side === 'target' ? 'english' : 'target'

export function useSavedGame(game, initial, migrate) {
  const key = 'writing-frame-game-' + game
  const [state, setState] = useState(() => {
    try {
      const saved = { ...initial, ...JSON.parse(localStorage.getItem(key)) }
      return migrate ? migrate(saved) : saved
    }
    catch { return initial }
  })

  function save(next) {
    setState(next)
    try { localStorage.setItem(key, JSON.stringify(next)) }
    catch { /* Keep the current game playable if browser storage is unavailable. */ }
  }

  return [state, save]
}

function RestartGame({ active, onRestart }) {
  const [confirming, setConfirming] = useState(false)
  return confirming
    ? <>
      <button type="button" className="btn secondary" onClick={() => setConfirming(false)}>Keep playing</button>
      <button type="button" className="btn primary" onClick={() => { onRestart(); setConfirming(false) }}>Clear and start again</button>
    </>
    : <button type="button" className="btn secondary" onClick={() => active ? setConfirming(true) : onRestart()}>
      <RotateCcw size={16} /> Start again
    </button>
}

export function GameHeading({ title, status, team, audio, active, onRestart }) {
  return <div className="class-game-heading">
    <div>
      <h2>{title}</h2>
      <p role="status" className={team === undefined ? '' : 'class-turn team-' + team}>{status}</p>
    </div>
    <div className="class-game-actions">
      <button type="button" className="btn secondary" aria-pressed={audio.enabled} onClick={audio.toggle}>
        {audio.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound {audio.enabled ? 'on' : 'off'}
      </button>
      <RestartGame active={active} onRestart={() => { audio.stop(); onRestart() }} />
    </div>
  </div>
}

export function GameOptions({ name, state, save, disabled, children }) {
  return <div className="class-game-settings present-controls">
    <label>Show phrases in<select value={state.side} disabled={disabled} onChange={event => save({ ...state, side: event.target.value })}>
      <option value="target">{name}</option><option value="english">English</option>
    </select></label>
    <label>Students should<select value={state.response} disabled={disabled} onChange={event => save({ ...state, response: event.target.value })}>
      <option value="read">Read aloud</option><option value="translate">Translate aloud</option>
    </select></label>
    {children}
  </div>
}

export function instruction(side, response, name) {
  const answer = response === 'read' ? side : otherSide(side)
  return (response === 'read' ? 'Read aloud in ' : 'Translate aloud into ') + (answer === 'target' ? name : 'English')
}

export function Phrase({ phrase, side, mask = 'full', revealed, lang, name, onReveal, onListen }) {
  return <>
    <p className="class-game-phrase" lang={side === 'target' ? lang : 'en'}>{maskText(phrase[side], mask)}</p>
    {revealed && <p className="class-game-answer">
      <span lang={lang}><small>{name}</small>{phrase.target}</span>
      <span lang="en"><small>English</small>{phrase.english}</span>
    </p>}
    {(onListen || onReveal && !revealed) && <div className="class-game-actions">
      {onListen && <button type="button" className="btn secondary" onClick={onListen}><Volume2 size={16} /> Hear phrase</button>}
      {onReveal && !revealed && <button type="button" className="btn secondary" onClick={onReveal}>Reveal answer</button>}
    </div>}
  </>
}

export function Scoreboard({ scores }) {
  return <div className="class-scoreboard">
    {teams.map((team, i) => <div key={team} className={'class-score team-' + i}>
      <span>{team} team</span><strong key={scores[i]} className={scores[i] ? 'score-change' : ''}>{scores[i]}</strong>
    </div>)}
  </div>
}
