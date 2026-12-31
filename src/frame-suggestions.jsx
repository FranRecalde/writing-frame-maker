import { useState } from 'react'
import { BookOpen, ChevronDown, GripVertical, Plus, Trash2 } from 'lucide-react'
import { sentence } from './activities.js'
import { languageName } from './languages.js'
import { colors, gridTracks } from './model.js'
import { IconButton, Modal } from './ui.jsx'

const names = {
  quick: ['Quick Pick', 'A short, single-row frame.'],
  paths: ['Pick a Path', 'Separate rows for different sentence patterns.'],
  stretch: ['Stretch It', 'A longer frame with a reason, contrast or comparison.'],
  full: ['Full Frame', 'Uses as many of your phrases as it can, with a row for each sentence pattern.'],
  manual: ['Start with the Word bank', 'Create a blank frame and place the phrases yourself.'],
}

const amount = (count, noun) => count + ' ' + noun + (count === 1 ? '' : 's')

export function LayoutPicker({ layouts, detected, onChoose, onClose }) {
  const preview = 'Preview each row before choosing a layout.'
  const subtitle = detected ? languageName(layouts[0].frame.lang) + ' vocabulary detected. ' + preview : preview
  return <Modal title="Choose a sentence frame" subtitle={subtitle}
    className="suggestions-modal" onClose={onClose}>
    <div className="layout-suggestions">
      {layouts.map(({ id, frame, labels, used, title: savedTitle, description: savedDescription }) => {
        const [title, description] = names[id] ?? [savedTitle, savedDescription]
        return <section key={id} className="layout-option" aria-label={title}>
          <div className="layout-option-header">
            <div><h3>{title}</h3><p>{description}</p></div>
            <button type="button" className="btn primary" onClick={() => onChoose(frame)}>Use {title}</button>
          </div>
          {used > 0 && <div className="layout-rows">
            {gridTracks(frame).map((track, row) => {
              const chunks = track.flatMap(cards => cards.length ? [cards[0]] : []).map(card =>
                card.exampleTarget ? { ...card, target: card.exampleTarget } : card)
              return <div className="layout-row" key={row}>
                <h4 lang="en">{frame.rows > 1 ? 'Row ' + (row + 1) + ' · ' : ''}{labels[row]}</h4>
                <ul aria-label="Columns">
                  {track.map((cards, col) => <li key={col} className={colors[col % colors.length]}>
                    <strong lang="en">{frame.columns[col].title}</strong>
                    {cards.length ? <span lang={frame.lang}>{cards[0].target}{cards.length > 1 && <small> +{cards.length - 1}</small>}</span> :
                      <span aria-label="Empty column">—</span>}
                  </li>)}
                </ul>
                <p className="layout-example"><span>Example</span> <strong lang={frame.lang}>{sentence(chunks, frame.lang).target}</strong></p>
              </div>
            })}
          </div>}
          {frame.cards.some(card => card.exampleTarget) && <p className="layout-count">Replace the name placeholder in the editor before using this row.</p>}
          <p className="layout-count">{amount(used, 'phrase')} in the frame · {frame.wordBank.length} in the Word bank</p>
          {frame.wordBank.length > 0 && <details className="layout-unused">
            <summary>See unused phrases</summary>
            <ul>{frame.wordBank.map(({ target, english }) => <li key={JSON.stringify([target, english])}><strong lang={frame.lang}>{target}</strong> <span>{english}</span></li>)}</ul>
          </details>}
        </section>
      })}
    </div>
  </Modal>
}

export function WordBank({ phrases, lang, open, onToggle, onPlace, onDrag, dragging }) {
  return <aside className={'frame-word-bank' + (dragging ? ' bank-dragging' : '')} aria-label="Word bank">
    <button type="button" className="word-bank-toggle" aria-expanded={open} aria-controls="word-bank-phrases" onClick={onToggle}>
      <BookOpen size={17} /> <strong>Word bank</strong><span>{amount(phrases.length, 'unused phrase')}</span>
      <ChevronDown size={16} />
    </button>
    <div id="word-bank-phrases" hidden={!open}>
      <p>Drag a phrase into any column, or choose Place.</p>
      <ul>
        {phrases.map(phrase => <li key={JSON.stringify([phrase.target, phrase.english])} draggable onDragStart={event => {
          event.dataTransfer.setData('text/plain', phrase.target)
          event.dataTransfer.effectAllowed = 'move'
          onDrag({ phrase })
        }} onDragEnd={() => onDrag(null)}>
          <GripVertical size={16} aria-hidden="true" />
          <div><strong lang={lang}>{phrase.target}</strong><small>{phrase.english}</small></div>
          <button type="button" className="btn secondary" aria-label={'Place ' + phrase.target}
            onClick={() => onPlace(phrase)}><Plus size={15} /> Place</button>
        </li>)}
      </ul>
    </div>
  </aside>
}

export function SavePatternDialog({ tracks, patterns, onSave, onRemove, onClose }) {
  const [row, setRow] = useState(tracks[0]?.row ?? 0)
  const [name, setName] = useState('')
  const track = tracks.find(track => track.row === row)
  return <Modal title="Sentence patterns" subtitle="Save the column order of a track for future builds with matching vocabulary." onClose={onClose}>
    {track ? <form className="pattern-form" onSubmit={event => {
      event.preventDefault()
      if (name.trim()) onSave(name.trim(), track.slots)
    }}>
      {tracks.length > 1 && <label>Track<select value={row} onChange={event => setRow(Number(event.target.value))}>
        {tracks.map(({ row }) => <option key={row} value={row}>Track {row + 1}</option>)}
      </select></label>}
      <label>Pattern name<input value={name} onChange={event => setName(event.target.value)} maxLength={80} required
        placeholder="e.g. Time, action and reason" /></label>
      <ol className="pattern-order">{track.slots.map(({ title }, col) => <li key={col}>{title || 'Column ' + (col + 1)}</li>)}</ol>
      <button type="submit" className="btn primary" disabled={!name.trim()}>Save pattern</button>
    </form> : <p className="field-hint">Add translated phrases to at least two columns in a track to save a pattern.</p>}
    {patterns.length > 0 && <div className="saved-patterns"><h3>Saved for this language</h3><ul>
      {patterns.map(pattern => <li key={pattern.id}><span>{pattern.name}</span>
        <IconButton label={'Remove pattern ' + pattern.name} onClick={() => onRemove(pattern)}><Trash2 size={16} /></IconButton>
      </li>)}
    </ul></div>}
  </Modal>
}
