import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AlertTriangle, BookOpen, Check, ChevronDown, Columns3, Download, GripVertical, ImagePlus, Layers3, LayoutGrid, Move, PencilLine, Play, Plus, Rows3, Sparkles, Trash2, X } from 'lucide-react'
import { readyCards } from './activities.js'
import { imageProvider } from './images.js'
import { colors, gridTracks, keyword, loadSample, makeCard, organiseLocally, parseVocabulary } from './model.js'
import { lessons } from './vocabulary.js'
import { Credit, ExportDialog, IconButton, ImageDialog, Modal, Presentation, UniversalDrawer } from './ui.jsx'
import './styles.css'

const storageKey = 'writing-frame-maker-v1'
const sampleText = index => lessons[index].groups.flatMap(([, , pairs]) => pairs.map(([es, en]) => es + ' = ' + en)).join('\n')

function initialState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    if (stored?.frame?.columns?.length && Array.isArray(stored.frame.cards)) return stored
  } catch {
    // Browser storage can be unavailable or contain an older payload.
  }
  return { frame: loadSample(0), input: sampleText(0), sample: 0, setupTense: 'Present' }
}

function Pictogram({ card, onEdit, update }) {
  const { id, searchKeyword, image } = card
  const [unavailable, setUnavailable] = useState('')
  useEffect(() => {
    if (image !== undefined || !searchKeyword) return
    let active = true
    imageProvider.search(searchKeyword).then(results => {
      if (active && results.length) update(id, current => current.searchKeyword === searchKeyword && current.image === undefined ? { ...current, image: results[0] } : current)
    }).catch(() => {})
    return () => { active = false }
  }, [id, image, searchKeyword, update])
  const hasImage = image && unavailable !== image.url
  return <button type="button" className={'card-image ' + (hasImage ? 'has-image' : '')}
    title={hasImage ? 'Change pictogram' : 'Add pictogram'} aria-label={hasImage ? 'Change pictogram' : 'Add pictogram'} onClick={onEdit}>
    {hasImage ? <img src={image.url} alt="" onError={() => setUnavailable(image.url)} /> : <ImagePlus size={19} strokeWidth={1.55} />}
  </button>
}

function Card({ card, update, remove, onDrag, onMove, onImage }) {
  return <article className="word-card">
    <Pictogram card={card} update={update} onEdit={onImage} />
    <div className="word-text">
      <textarea rows={1} lang="es" className="spanish" aria-label="Spanish phrase" placeholder="Spanish phrase"
        value={card.spanish} onChange={e => update(card.id, { spanish: e.target.value })}
        onFocus={e => { e.target.dataset.original = e.target.value }} onBlur={e => {
          const newKeyword = keyword(e.target.value)
          if (e.target.dataset.original !== e.target.value && newKeyword !== card.searchKeyword && !card.imageChosen) {
            update(card.id, { searchKeyword: newKeyword, image: undefined })
          }
        }} />
      <textarea rows={1} className="english" aria-label="English translation" placeholder="English translation"
        value={card.english} onChange={e => update(card.id, { english: e.target.value })} />
    </div>
    <div className="card-tools">
      <IconButton label="Move card" onClick={onMove} draggable onDragStart={event => {
        event.dataTransfer.setData('text/plain', card.id)
        event.dataTransfer.effectAllowed = 'move'
        onDrag(card.id)
      }} onDragEnd={() => onDrag(null)}><GripVertical size={15} /></IconButton>
      <IconButton label="Delete card" onClick={remove}><X size={13} /></IconButton>
    </div>
  </article>
}

function MoveDialog({ frame, card, onMove, onClose }) {
  const [col, setCol] = useState(card.col)
  const [row, setRow] = useState(card.row)
  return <Modal title="Move card" subtitle={card.spanish} onClose={onClose}>
    <div className="move-fields">
      <label>Column<select aria-label="Column" value={col} onChange={e => setCol(Number(e.target.value))}>
        {frame.columns.map((column, i) => <option value={i} key={i}>{column.title || 'Column ' + (i + 1)}</option>)}
      </select></label>
      <label>Track<select aria-label="Track" value={row} onChange={e => setRow(Number(e.target.value))}>
        {Array.from({ length: frame.rows }, (_, i) => <option value={i} key={i}>Track {i + 1}</option>)}
      </select></label>
    </div>
    <div className="modal-footer"><button type="button" className="btn primary" onClick={() => onMove(col, row)}><Move size={16} /> Move card</button></div>
  </Modal>
}

function App() {
  const [initial] = useState(initialState)
  const [frame, setFrame] = useState(initial.frame)
  const [input, setInput] = useState(initial.input)
  const [sample, setSample] = useState(initial.sample)
  const [setupTense, setSetupTense] = useState(initial.setupTense)
  const [gemini, setGemini] = useState(false)
  const [busy, setBusy] = useState(false)
  const [importNote, setImportNote] = useState('')
  const [importError, setImportError] = useState('')
  const [saveError, setSaveError] = useState(false)
  const [modal, setModal] = useState(null)
  const [dragging, setDragging] = useState(null)
  const [dropCell, setDropCell] = useState('')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const workspace = useRef(null)
  const title = useRef(null)
  const closeModal = useCallback(() => setModal(null), [])

  useEffect(() => {
    fetch('/api/status', { signal: AbortSignal.timeout(3000) }).then(response => response.json())
      .then(status => setGemini(Boolean(status.gemini))).catch(() => {})
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ frame, input, sample, setupTense }))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [frame, input, sample, setupTense])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const updateCard = useCallback((id, patch) => {
    setFrame(current => ({
      ...current,
      cards: current.cards.map(card => card.id !== id ? card : typeof patch === 'function' ? patch(card) : { ...card, ...patch }),
    }))
  }, [])
  function notify(message, undo) {
    setToast({ message, undo })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), undo ? 8500 : 4400)
  }
  function setTense(tense) {
    setSetupTense(tense)
    setFrame(current => ({ ...current, tense }))
  }
  function chooseSample(index) {
    const previous = { frame, input, sample, setupTense }
    const next = loadSample(index)
    setFrame(next)
    setInput(sampleText(index))
    setSample(index)
    setSetupTense(next.tense)
    setImportNote('')
    setImportError('')
    notify('Loaded ' + next.name + '.', () => {
      setFrame(previous.frame)
      setInput(previous.input)
      setSample(previous.sample)
      setSetupTense(previous.setupTense)
    })
  }
  async function build(event) {
    event.preventDefault()
    setImportNote('')
    setImportError('')
    setBusy(true)
    const previous = frame
    try {
      let next
      if (sample !== null && input === sampleText(sample) && setupTense === lessons[sample].tense && !gemini) {
        next = loadSample(sample)
      } else {
        if (gemini) {
          try {
            const response = await fetch('/api/categorise', { method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: input, tense: setupTense }), signal: AbortSignal.timeout(39_000) })
            if (!response.ok) throw new Error('Gemini unavailable')
            const { pattern, columns, items } = await response.json()
            next = { name: sample !== null ? lessons[sample].name : 'My sentence builder', tense: setupTense, pattern, columns, rows: 1,
              cards: items.map(item => makeCard(item.spanish, item.english, item.columnIndex, 0, item.searchKeyword)) }
          } catch {
            setImportNote('Gemini was unavailable. The local organiser was used.')
          }
        }
        next ??= organiseLocally(parseVocabulary(input), setupTense)
      }
      setFrame(next)
      notify('Sentence builder created. Review the columns before presenting.', () => setFrame(previous))
      if (window.innerWidth < 880) workspace.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (error) {
      setImportError(error.message)
    } finally {
      setBusy(false)
    }
  }
  function addCard(col, row, spanish, english) {
    const card = makeCard(spanish, english, col, row)
    setFrame(current => ({ ...current, cards: [...current.cards, card] }))
    if (!spanish) requestAnimationFrame(() => document.getElementById('card-' + card.id)?.querySelector('textarea')?.focus())
  }
  function removeCard(card) {
    const index = frame.cards.findIndex(item => item.id === card.id)
    setFrame(current => ({ ...current, cards: current.cards.filter(item => item.id !== card.id) }))
    notify('Card deleted.', () => setFrame(current => ({
      ...current, cards: current.columns[card.col] && current.rows > card.row ? current.cards.toSpliced(index, 0, card) : current.cards,
    })))
  }
  function removeColumn(index) {
    if (frame.columns.length === 1) return
    setFrame(current => ({
      ...current, columns: current.columns.filter((_, i) => i !== index),
      cards: current.cards.filter(card => card.col !== index).map(card => card.col > index ? { ...card, col: card.col - 1 } : card),
    }))
    notify('Column deleted.', () => setFrame(frame))
  }
  function removeRow(index) {
    if (frame.rows === 1) return
    setFrame(current => ({
      ...current, rows: current.rows - 1,
      cards: current.cards.filter(card => card.row !== index).map(card => card.row > index ? { ...card, row: card.row - 1 } : card),
    }))
    notify('Row deleted.', () => setFrame(frame))
  }
  function moveCard(id, col, row) {
    if (!frame.cards.some(card => card.id === id)) return
    updateCard(id, { col, row })
    setDragging(null)
    setDropCell('')
  }

  const tracks = gridTracks(frame)
  const activeCard = frame.cards.find(card => card.id === modal?.card)
  const exportable = readyCards(frame).length > 0
  const step = modal?.type === 'present' ? 'present' : modal?.type === 'export' ? 'export' : 'edit'

  return <>
    <div className="app" inert={modal?.type === 'present' || undefined}>
      <header className="topbar">
        <a className="brand" href="./"><span className="brand-mark"><Layers3 size={22} strokeWidth={2.3} /></span><span>Writing Frame Maker<small>Spanish classroom tools</small></span></a>
        <div className="top-actions">
          <button type="button" className="btn secondary" onClick={() => setModal({ type: 'present' })} disabled={!exportable}><Play size={17} /> Present</button>
          <button type="button" className="btn primary" onClick={() => setModal({ type: 'export' })} disabled={!exportable}><Download size={17} /> Export PowerPoint</button>
        </div>
      </header>
      <main className="app-main">
        <section className="masthead">
          <div className="masthead-copy">
            <span className="eyebrow"><span className="language-mark" aria-hidden="true">ES</span> Spanish lesson builder</span>
            <h1>Build a sentence frame<span>.</span></h1>
            <p>Turn your vocabulary into a sentence builder, a classroom display, and a PowerPoint lesson.</p>
          </div>
          <div className="masthead-steps">
            <button type="button" aria-current={step === 'edit' ? 'step' : undefined} onClick={() => workspace.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><LayoutGrid size={16} /> Build</button>
            <button type="button" aria-current={step === 'present' ? 'step' : undefined} disabled={!exportable} onClick={() => setModal({ type: 'present' })}><Play size={16} /> Present</button>
            <button type="button" aria-current={step === 'export' ? 'step' : undefined} disabled={!exportable} onClick={() => setModal({ type: 'export' })}><Download size={16} /> Export</button>
          </div>
        </section>

        <div className="workbench">
          <aside className="setup">
            <div className="setup-heading"><span className="setup-icon"><PencilLine size={19} /></span><div><h2>Vocabulary</h2><p>Spanish and English pairs</p></div></div>
            <form onSubmit={build} className="setup-form">
              <label className="label" htmlFor="vocabulary">Paste your list</label>
              <textarea id="vocabulary" value={input} disabled={busy} rows={8} maxLength={26000}
                placeholder={'Me gusta = I like\njugar al fútbol = playing football'}
                onChange={e => { setInput(e.target.value); setSample(null); setImportError(''); setImportNote('') }} />
              <p className="field-hint">Separate pairs with =, a comma, a tab, or alternating lines.</p>
              <label className="label tense-label" htmlFor="tense">Tense</label>
              <div className="select-wrap"><select id="tense" value={setupTense} disabled={busy} onChange={e => setTense(e.target.value)}>
                <option>Present</option><option>Past</option><option>Future</option>
              </select><ChevronDown size={15} /></div>
              <button type="submit" className="btn primary build-button" disabled={busy || !input.trim()}><Sparkles size={17} /> {busy ? 'Organising vocabulary…' : 'Build sentence frame'}</button>
              <p className="engine"><span className={gemini ? 'online' : ''} />{gemini ? 'Gemini connected' : 'Local organiser'}</p>
              {importNote && <p className="field-hint" role="status">{importNote}</p>}
              {importError && <p className="error" role="alert">{importError}</p>}
            </form>
            <div className="sample-list"><h3>Try a sample</h3>
              {lessons.map((lesson, i) => <button type="button" className="sample" key={lesson.name} disabled={busy} aria-pressed={sample === i} onClick={() => chooseSample(i)}>
                <span className={'sample-icon ' + colors[i]}><BookOpen size={15} /></span><span><strong>{lesson.name}</strong><small>{lesson.description}</small></span>
                {sample === i && <Check size={15} className="sample-check" />}
              </button>)}
            </div>
          </aside>

          <section className="workspace" ref={workspace} aria-labelledby="workspace-heading">
            <div className="workspace-header">
              <div className="workspace-intro">
                <p className="workspace-kicker" id="workspace-heading"><LayoutGrid size={15} /> Sentence builder</p>
                <div className="workspace-name"><input ref={title} aria-label="Sentence builder title" size={Math.max(10, Math.min(42, (frame.name || 'My sentence builder').length))}
                  className="frame-name" value={frame.name} placeholder="My sentence builder" maxLength={100}
                  onChange={e => setFrame(current => ({ ...current, name: e.target.value }))} />
                  <IconButton label="Rename sentence builder" onClick={() => { title.current.focus(); title.current.select() }}><PencilLine size={15} /></IconButton>
                </div>
              </div>
              <div className="workspace-actions">
                <button type="button" className="btn secondary" onClick={() => setFrame(current => ({ ...current, rows: current.rows + 1 }))}><Rows3 size={16} /> Add row</button>
                <button type="button" className="btn soft" onClick={() => {
                  const index = frame.columns.length
                  setFrame(current => ({ ...current, columns: [...current.columns, { title: 'New column', kind: 'Custom' }] }))
                  requestAnimationFrame(() => { const field = document.getElementById('column-' + index); field?.focus(); field?.select() })
                }}><Columns3 size={16} /> Add column</button>
              </div>
            </div>
            <div className="workspace-meta">
              <span className="pattern-pill">{frame.pattern}</span><span>{frame.tense} tense</span><span className="meta-dot">·</span><span>{frame.cards.length} {frame.cards.length === 1 ? 'phrase' : 'phrases'}</span><span className="meta-dot">·</span><span>{frame.columns.length} {frame.columns.length === 1 ? 'column' : 'columns'}</span>
              <span className="save-status" role="status">{saveError ? 'Local saving unavailable' : <><Check size={14} /> Saved on this device</>}</span>
            </div>
            {frame.rows > 1 && <div className="notice"><AlertTriangle size={17} /><span><strong>Rows are locked sentence tracks.</strong> Sentence generation combines cards from the same row only.</span></div>}
            {frame.columns.length > 5 && <div className="notice"><AlertTriangle size={17} /><span>More than five columns can be harder to read on a classroom screen.</span></div>}
            <div className="grid-scroll">
              <div className="frame-grid" style={{ gridTemplateColumns: 'repeat(' + frame.columns.length + ', minmax(150px, 1fr))' }}>
                {frame.columns.map((column, col) => <div key={col} className={'column-title ' + colors[col % colors.length]}>
                  <span className="column-dot" />
                  <textarea id={'column-' + col} rows={1} aria-label={'Column ' + (col + 1) + ' title'} value={column.title} maxLength={70}
                    onChange={e => setFrame(current => ({ ...current, columns: current.columns.map((item, index) => index === col ? { ...item, title: e.target.value } : item) }))} />
                  <IconButton label={'Delete column ' + (column.title || col + 1)} disabled={frame.columns.length === 1} onClick={() => removeColumn(col)}><X size={14} /></IconButton>
                </div>)}
                {tracks.map((track, row) => <div className="track" key={row}>
                  {frame.rows > 1 && <div className="track-label"><span><Rows3 size={15} /> Track {row + 1}</span>
                    <IconButton label={'Delete track ' + (row + 1)} onClick={() => removeRow(row)}><Trash2 size={15} /></IconButton></div>}
                  {track.map((cell, col) => {
                    const key = row + ':' + col
                    return <div key={col} className={'grid-cell ' + colors[col % colors.length] + (dropCell === key && dragging ? ' drop-zone' : '')}
                      onDragOver={e => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropCell(key) } }}
                      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropCell(current => current === key ? '' : current) }}
                      onDrop={e => { if (dragging) { e.preventDefault(); moveCard(e.dataTransfer.getData('text/plain'), col, row) } }}>
                      <div className="cell-cards">
                        {cell.map(card => <div key={card.id} id={'card-' + card.id}><Card card={card} update={updateCard}
                          remove={() => removeCard(card)} onDrag={setDragging}
                          onImage={() => setModal({ type: 'image', card: card.id })} onMove={() => setModal({ type: 'move', card: card.id })} /></div>)}
                      </div>
                      <div className="cell-actions">
                        <button type="button" className="universal-btn" onClick={() => setModal({ type: 'universal', col, row })}><Sparkles size={14} /> Add universal</button>
                        <IconButton label={'Add blank card to ' + (frame.columns[col].title || 'column ' + (col + 1)) + ', track ' + (row + 1)} onClick={() => addCard(col, row)}><Plus size={16} /></IconButton>
                      </div>
                    </div>
                  })}
                </div>)}
              </div>
            </div>
            <div className="workspace-footer"><p><GripVertical size={16} /> Drag cards to move them. Click any phrase to edit it.</p>
              {frame.cards.some(card => card.image) && <Credit />}</div>
          </section>
        </div>
      </main>
    </div>

    {modal?.type === 'present' && <Presentation frame={frame} onClose={closeModal} />}
    {modal?.type === 'export' && <ExportDialog frame={frame} onClose={closeModal} onNotify={notify} />}
    {modal?.type === 'universal' && <UniversalDrawer tense={frame.tense} column={frame.columns[modal.col]} row={modal.row}
      onAdd={(es, en) => addCard(modal.col, modal.row, es, en)} onClose={closeModal} />}
    {modal?.type === 'image' && activeCard && <ImageDialog card={activeCard} onClose={closeModal} onSave={(image, searchKeyword) => {
      updateCard(activeCard.id, { image, searchKeyword, imageChosen: true })
      closeModal()
    }} />}
    {modal?.type === 'move' && activeCard && <MoveDialog card={activeCard} frame={frame} onClose={closeModal} onMove={(col, row) => {
      moveCard(activeCard.id, col, row)
      closeModal()
    }} />}
    {toast && <div className="toast" role="status"><Check size={17} /><span>{toast.message}</span>
      {toast.undo && <button type="button" onClick={() => { toast.undo(); setToast(null) }}>Undo</button>}
      <IconButton label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></IconButton></div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
