import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AlertTriangle, BookOpen, Check, ChevronDown, Columns3, Download, GripVertical, ImagePlus, Layers3, LayoutGrid, Move, PencilLine, Play, Plus, RefreshCw, Search, Upload, Rows3, Sparkles, Trash2, X } from 'lucide-react'
import { readyCards } from './activities.js'
import { imageSearch, keepImage, reducePhrase, resizeImage } from './images.js'
import { baseLanguage, germanReason, heading, languageName, languages, roleIds, roles, validLanguage } from './languages.js'
import { pairKey } from './keywords.js'
import { colors, gridTracks, loadSample, makeCard, migrateFrame, sampleText } from './model.js'
import { lessons } from './vocabulary.js'
import { buildAutomaticFrames, shapeAutomaticFrame } from './automatic-frames.js'
import { LayoutPicker, SavePatternDialog, WordBank } from './frame-suggestions.jsx'
import { canJoinCards, columnMerge, joinedText, joinFrameCards, mergeFrameColumns } from './frame-joining.js'
import { sentencePattern } from './sentence-patterns.js'
import { Credit, ExportDialog, IconButton, ImageDialog, Modal, Presentation, KeywordsDrawer } from './ui.jsx'
import './styles.css'

const storageKey = 'writing-frame-maker-v1'
const patternStorageKey = 'writing-frame-patterns'

function initialState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    if (stored?.frame?.columns?.length && Array.isArray(stored.frame.cards)) return { frame: migrateFrame(stored.frame), input: stored.input ?? '', sample: stored.sample ?? null }
  } catch {
    // Browser storage can be unavailable or contain an older payload.
  }
  const frame = loadSample(0)
  return { frame: shapeAutomaticFrame(frame), input: sampleText(frame), sample: 0 }
}

function Card({ card, lang, langName, update, remove, onDrag, onMove, onImage, onNext, onUpload }) {
  const [unavailable, setUnavailable] = useState('')
  const [loading, setLoading] = useState(false)
  const upload = useRef(null)
  const image = card.image
  const hasImage = image && unavailable !== image.url
  return <article className="word-card">
    <div className="card-picture">
      <button type="button" className={'card-image ' + (hasImage ? 'has-image' : '')}
        aria-label="See pictures from every source and pick one" onClick={onImage}>
        {hasImage ? <img src={image.url} alt="" onError={() => setUnavailable(image.url)} /> : <ImagePlus size={19} strokeWidth={1.55} />}
      </button>
      <div className="picture-tools">
        <IconButton label="Try next image from providers" disabled={loading || !card.searchKeyword} onClick={async () => {
          setLoading(true)
          try { await onNext() } finally { setLoading(false) }
        }}><RefreshCw size={13} /></IconButton>
        <IconButton label="See pictures from every source and pick one" onClick={onImage}><Search size={13} /></IconButton>
        <IconButton label="Upload image" onClick={() => upload.current.click()}><Upload size={13} /></IconButton>
        <input type="file" accept="image/*" ref={upload} hidden aria-label="Choose an image file" onChange={e => {
          const file = e.target.files[0]
          e.target.value = ''
          if (file) onUpload(file)
        }} />
      </div>
    </div>
    <div className="word-text">
      <textarea rows={1} lang={lang} className="target" aria-label={langName + ' phrase'} placeholder={langName + ' phrase'}
        value={card.target} onChange={e => update(card.id, { target: e.target.value })} />
      <textarea rows={1} className="english" aria-label="English translation" placeholder="English translation"
        value={card.english} onChange={e => {
          const english = e.target.value
          update(card.id, current => ({ ...current, english,
            searchKeyword: current.searchEdited ? current.searchKeyword : reducePhrase(english) }))
        }} />
      {image && <small className="provider-badge">{image.provider} · {image.license}</small>}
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

function PlacementDialog({ frame, phrase, adding = false, onPlace, onJoin, onClose }) {
  const [col, setCol] = useState(phrase.col ?? 0)
  const [row, setRow] = useState(phrase.row ?? 0)
  const [destination, setDestination] = useState('')
  const partners = onJoin ? frame.cards.filter(card => card.col === col && card.row === row && canJoinCards(phrase, card)) : []
  const joinTarget = partners.find(card => card.id === destination)
  return <Modal title={adding ? 'Place phrase' : 'Move card'} subtitle={phrase.target} onClose={onClose}>
    <div className="move-fields">
      <label>Column<select aria-label="Column" value={col} onChange={e => setCol(Number(e.target.value))}>
        {frame.columns.map((column, i) => <option value={i} key={i}>{column.title || 'Column ' + (i + 1)}</option>)}
      </select></label>
      <label>Track<select aria-label="Track" value={row} onChange={e => setRow(Number(e.target.value))}>
        {Array.from({ length: frame.rows }, (_, i) => <option value={i} key={i}>Track {i + 1}</option>)}
      </select></label>
    </div>
    {partners.length > 0 && <label className="join-partner">Join with a card in this cell
      <select value={joinTarget?.id ?? ''} onChange={event => setDestination(event.target.value)}>
        <option value="">Choose a card</option>
        {partners.map(card => <option key={card.id} value={card.id}>{card.target} · {card.english}</option>)}
      </select>
    </label>}
    <div className="modal-footer">
      {joinTarget && <button type="button" className="btn secondary" onClick={() => onJoin(joinTarget)}>Review join</button>}
      <button type="button" className="btn primary" onClick={() => onPlace(col, row)}>
      {adding ? <><Plus size={16} /> Add to frame</> : <><Move size={16} /> Move card</>}</button></div>
  </Modal>
}

function JoinCardsDialog({ frame, source, destination, onMove, onJoin, onClose }) {
  const preview = joinedText(source, destination, frame.lang)
  const plan = columnMerge(frame, source, destination)
  return <Modal title="Move or join chunks" subtitle="Choose what to do with these cards." onClose={onClose}>
    <div className="join-preview"><strong lang={frame.lang}>{preview.target}</strong><span>{preview.english}</span></div>
    {plan && <p className="join-note">Merge columns combines the choices within each track into {plan.count} {plan.count === 1 ? 'card' : 'cards'} and saves one column.</p>}
    <div className="modal-footer join-actions">
      <button type="button" className="btn secondary" onClick={onMove}>Move only</button>
      <button type="button" className={'btn ' + (plan ? 'secondary' : 'primary')} onClick={() => onJoin(false)}>Join these chunks</button>
      {plan && <button type="button" className="btn primary" onClick={() => onJoin(true)}>Merge columns</button>}
    </div>
  </Modal>
}

function App() {
  const [initial] = useState(initialState)
  const [frame, setFrame] = useState(initial.frame)
  const [input, setInput] = useState(initial.input)
  const [sample, setSample] = useState(initial.sample)
  const [configured, setConfigured] = useState({})
  const [finding, setFinding] = useState(false)
  const [bulkResult, setBulkResult] = useState('')
  const [custom, setCustom] = useState(!Object.hasOwn(languages, initial.frame.lang) || Boolean(initial.frame.langName))
  const [draftCode, setDraftCode] = useState(custom ? initial.frame.lang : '')
  const [draftName, setDraftName] = useState(custom ? languageName(initial.frame.lang, initial.frame.langName) : '')
  const langName = languageName(frame.lang, frame.langName)
  const supportsSamples = ['es', 'fr', 'de'].includes(baseLanguage(frame.lang))
  const [own, setOwn] = useState(() => {
    try { return JSON.parse(localStorage.getItem('writing-frame-keywords')) ?? {} } catch { return {} }
  })
  const [patterns, setPatterns] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(patternStorageKey))
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  const [importError, setImportError] = useState('')
  const [saveError, setSaveError] = useState(false)
  const [modal, setModal] = useState(null)
  const [dragging, setDragging] = useState(null)
  const [dropCell, setDropCell] = useState('')
  const [bankOpen, setBankOpen] = useState(true)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const workspace = useRef(null)
  const title = useRef(null)
  const closeModal = useCallback(() => setModal(null), [])

  useEffect(() => {
    fetch('/api/status', { signal: AbortSignal.timeout(3000) }).then(response => response.json())
      .then(setConfigured).catch(() => {})
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ frame, input, sample }))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [frame, input, sample])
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
  function changeLanguage(lang, langName) {
    setSample(null)
    setFrame(current => ({ ...current, lang, langName }))
    setImportError('')
  }
  function chooseSample(index) {
    const previous = { frame, input, sample }
    const next = loadSample(index, frame.lang, frame.langName)
    setFrame(shapeAutomaticFrame(next))
    setInput(sampleText(next))
    setSample(index)
    setImportError('')
    notify('Loaded ' + next.name + '.', () => {
      setFrame(previous.frame)
      setInput(previous.input)
      setSample(previous.sample)
    })
  }
  function useLayout(layout) {
    const previous = frame
    const next = sample === null ? layout : { ...layout, name: lessons[sample].name }
    setFrame(next)
    setBankOpen(true)
    closeModal()
    notify('Sentence builder created. Review the columns before presenting.', () => setFrame(previous))
    requestAnimationFrame(() => {
      if (window.innerWidth < 880) workspace.current?.scrollIntoView({ block: 'start' })
      title.current?.focus({ preventScroll: true })
    })
  }
  function build(event) {
    event.preventDefault()
    setImportError('')
    try {
      const { lang, langName } = frame
      if (custom && (!validLanguage(draftCode.trim()) || !draftName.trim())) throw new Error('Enter a language name and a valid BCP-47 code.')
      const result = buildAutomaticFrames(input, lang, langName, patterns)
      if (result.layouts) setModal({ type: 'layouts', ...result })
      else useLayout(result.frame)
    } catch (error) {
      setImportError(error.message)
    }
  }
  function storePatterns(next) {
    try { localStorage.setItem(patternStorageKey, JSON.stringify(next)) }
    catch {
      notify('Sentence patterns could not be saved on this device.')
      return false
    }
    setPatterns(next)
    return true
  }
  function savePattern(name, slots) {
    const pattern = { id: crypto.randomUUID(), name, lang: frame.lang, slots }
    const next = patterns.filter(item => item.lang !== pattern.lang || item.name.toLowerCase() !== name.toLowerCase())
    if (storePatterns([...next, pattern])) {
      closeModal()
      notify('Pattern saved. It will appear when you build with matching vocabulary.')
    }
  }
  async function findPicture(card, cycle, quiet = false) {
    let result = await imageSearch.next(card, frame.lang, configured, undefined, cycle)
    if (result) result = { ...result, image: await keepImage(result.image).catch(() => result.image) }
    if (result) updateCard(card.id, current => current.image === card.image && current.searchKeyword === card.searchKeyword &&
      current.target === card.target && current.imageFilter === card.imageFilter ? { ...current, ...result } : current)
    else if (!quiet) notify('No other pictures found for ' + (card.searchKeyword || card.english || 'this card') + '.')
    return Boolean(result)
  }
  async function findAll() {
    setFinding(true)
    const missing = frame.cards.filter(card => !card.image)
    try {
      const results = await Promise.all(missing.map(card => findPicture(card, false, true)))
      const found = results.filter(Boolean).length
      setBulkResult(found + ' found · ' + (missing.length - found) + ' with no picture')
      notify(found + ' picture(s) found. ' + (missing.length - found) + ' card(s) found none.')
    } finally { setFinding(false) }
  }
  async function uploadPicture(card, file) {
    try {
      const { data } = await resizeImage(file)
      const stored = localStorage.getItem(storageKey)?.length ?? 0
      if (stored + data.length > 4_000_000) notify('Local storage is nearly full. The uploaded picture may not be saved.')
      updateCard(card.id, { image: { url: data, provider: 'Upload', providerKey: 'upload', author: '',
        license: 'User-supplied', attribution: file.name, sourceUrl: '' }, imagePage: 1 })
    } catch { notify('This image could not be uploaded.') }
  }
  function addCard(col, row, target, english) {
    const card = makeCard(target, english, col, row)
    setFrame(current => ({
      ...current, cards: [...current.cards, card],
      ...(current.wordBank ? { wordBank: current.wordBank.filter(phrase => pairKey(phrase) !== pairKey(card)) } : {}),
    }))
    if (target && english) void findPicture(card, false, true)
    else requestAnimationFrame(() => document.getElementById('card-' + card.id)?.querySelector('textarea')?.focus())
  }
  function saveKeyword(pair, role) {
    const key = frame.lang.toLowerCase()
    const next = { ...own, [key]: [...(own[key] ?? []).filter(item => pairKey(item) !== pairKey(pair) || item.role !== role), { ...pair, role }] }
    setOwn(next)
    try { localStorage.setItem('writing-frame-keywords', JSON.stringify(next)) }
    catch { notify('Your key words could not be saved on this device.') }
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
  function dropIntoCell(col, row) {
    if (dragging?.phrase) addCard(col, row, dragging.phrase.target, dragging.phrase.english)
    else if (dragging?.card) moveCard(dragging.card, col, row)
    setDragging(null)
    setDropCell('')
  }

  function reviewJoin(source, destination) {
    setDragging(null)
    setDropCell('')
    setModal({ type: 'join', card: source.id, destination: destination.id })
  }

  function joinCards(source, destination, wholeColumns) {
    const next = wholeColumns ? mergeFrameColumns(frame, source, destination) : joinFrameCards(frame, source, destination)
    if (next === frame) return
    setFrame(next)
    closeModal()
    notify(wholeColumns ? 'Columns merged.' : 'Chunks joined.', () => setFrame(frame))
  }

  const tracks = gridTracks(frame)
  const joinDestination = frame.cards.find(card => card.id === modal?.destination)
  const activeCard = frame.cards.find(card => card.id === modal?.card)
  const exportable = readyCards(frame).length > 0
  const step = modal?.type === 'present' ? 'present' : modal?.type === 'export' ? 'export' : 'edit'

  return <>
    <div className="app" inert={modal?.type === 'present' || undefined}>
      <header className="topbar">
        <a className="brand" href="./"><span className="brand-mark"><Layers3 size={22} strokeWidth={2.3} /></span><span>Framer<small>Language classroom tools</small></span></a>
        <div className="top-actions">
          <button type="button" className="btn secondary" onClick={() => setModal({ type: 'present' })} disabled={!exportable}><Play size={17} /> Present</button>
          <button type="button" className="btn primary" onClick={() => setModal({ type: 'export' })} disabled={!exportable}><Download size={17} /> Export PowerPoint</button>
        </div>
      </header>
      <main className="app-main">
        <section className="masthead">
          <div className="masthead-copy">
            <span className="eyebrow"><span className="language-mark" aria-hidden="true">{baseLanguage(frame.lang).toUpperCase()}</span> {langName} lesson builder</span>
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
            <div className="setup-heading"><span className="setup-icon"><PencilLine size={19} /></span><div><h2>Vocabulary</h2><p>{langName} and English pairs</p></div></div>
            <form onSubmit={build} className="setup-form">
              <label className="label" htmlFor="language">Language you teach</label>
              <div className="select-wrap"><select id="language" aria-describedby="language-hint" value={custom ? 'other' : frame.lang} onChange={e => {
                const code = e.target.value
                setCustom(code === 'other')
                if (code !== 'other') changeLanguage(code)
                else if (validLanguage(draftCode.trim()) && draftName.trim()) changeLanguage(draftCode.trim(), draftName.trim())
              }}>
                {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                <option value="other">Other</option>
              </select><ChevronDown size={15} /></div>
              <p id="language-hint" className="field-hint">Framer is designed for Spanish, French and German. You can try other languages, though you may need to adjust your sentence builders manually.</p>
              {custom && <div className="custom-language">
                <label>Language name<input value={draftName} required maxLength={80} onChange={e => {
                  setDraftName(e.target.value)
                  if (validLanguage(draftCode.trim()) && e.target.value.trim()) changeLanguage(draftCode.trim(), e.target.value.trim())
                }} /></label>
                <label>BCP-47 code<input value={draftCode} required maxLength={50} placeholder="e.g. cy" onChange={e => {
                  setDraftCode(e.target.value)
                  if (validLanguage(e.target.value.trim()) && draftName.trim()) changeLanguage(e.target.value.trim(), draftName.trim())
                }} /></label>
              </div>}
              <label className="label" htmlFor="vocabulary">Paste your list</label>
              <textarea id="vocabulary" value={input} rows={8} maxLength={26000}
                placeholder={langName + ' phrase = English translation'}
                onChange={e => { setInput(e.target.value); setSample(null); setImportError('') }} />
              <p className="field-hint">{baseLanguage(frame.lang) === 'es'
                ? 'Use Spanish = English, or use == to paste either order. Commas, tabs, spaced dashes and alternating lines also work for Spanish-first pairs.'
                : ['fr', 'de'].includes(baseLanguage(frame.lang)) ? 'Use ' + langName + ' = English or ' + langName + ' == English. Commas, tabs, spaced dashes and alternating lines also work.'
                : 'Separate pairs with =, a comma, a tab, a spaced dash, or alternating lines.'}</p>
              <button type="submit" className="btn primary build-button" disabled={!input.trim()}><Sparkles size={17} /> Build sentence frame</button>
              {importError && <p className="error" role="alert">{importError}</p>}
            </form>
            <div className="sample-list"><h3>Try a sample</h3>
              {!supportsSamples && <p className="field-hint">Samples are available in Spanish, French and German.</p>}
              {lessons.map((lesson, i) => <button type="button" className="sample" key={lesson.name} disabled={!supportsSamples} aria-pressed={sample === i} onClick={() => chooseSample(i)}>
                <span className={'sample-icon ' + colors[i]}><BookOpen size={15} /></span><span><strong>{lesson.name}</strong></span>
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
                <button type="button" className="btn secondary" onClick={() => setModal({ type: 'patterns' })}><BookOpen size={16} /> Save pattern</button>
                <button type="button" className="btn secondary" disabled={finding || !frame.cards.some(card => !card.image && card.searchKeyword)} onClick={findAll}><ImagePlus size={16} />{finding ? 'Finding pictures…' : 'Find pictures for all cards'}</button>
                <button type="button" className="btn secondary" onClick={() => setFrame(current => ({ ...current, rows: current.rows + 1 }))}><Rows3 size={16} /> Add row</button>
                <button type="button" className="btn soft" onClick={() => {
                  const index = frame.columns.length
                  setFrame(current => ({ ...current, columns: [...current.columns, { title: 'New column', role: 'custom' }] }))
                  requestAnimationFrame(() => { const field = document.getElementById('column-' + index); field?.focus(); field?.select() })
                }}><Columns3 size={16} /> Add column</button>
              </div>
            </div>
            <div className="workspace-meta">
              <span>{frame.cards.length} {frame.cards.length === 1 ? 'phrase' : 'phrases'}</span><span className="meta-dot">·</span><span>{frame.columns.length} {frame.columns.length === 1 ? 'column' : 'columns'}</span>
              {bulkResult && <span role="status">{bulkResult}</span>}
              <span className="save-status" role="status">{saveError ? 'Local saving unavailable' : <><Check size={14} /> Saved on this device</>}</span>
            </div>
            {frame.rows > 1 && <div className="notice"><AlertTriangle size={17} /><span><strong>Rows are locked sentence tracks.</strong> Sentence generation combines cards from the same row only.</span></div>}
            {frame.columns.length > 5 && <div className="notice"><AlertTriangle size={17} /><span>More than five columns can be harder to read on a classroom screen.</span></div>}
            {frame.wordBank?.length > 0 && modal?.type !== 'present' && <WordBank phrases={frame.wordBank} lang={frame.lang}
              open={bankOpen} onToggle={() => setBankOpen(open => !open)} onDrag={setDragging} dragging={Boolean(dragging?.phrase)}
              onPlace={phrase => setModal({ type: 'place', phrase })} />}
            <div className="grid-scroll">
              <div className="frame-grid" style={{ gridTemplateColumns: 'repeat(' + frame.columns.length + ', minmax(150px, 1fr))' }}>
                {frame.columns.map((column, col) => <div key={col} className={'column-title ' + colors[col % colors.length]}>
                  <div className="column-heading">
                  <textarea id={'column-' + col} rows={1} aria-label={'Column ' + (col + 1) + ' title'} value={column.title} lang="en" maxLength={100}
                    onChange={e => setFrame(current => ({ ...current, columns: current.columns.map((item, index) => index === col ? { ...item, title: e.target.value } : item) }))} />
                    <small>{roles[column.role][0]}</small>
                    {baseLanguage(frame.lang) === 'de' && column.role === 'reason-clause' && <small>{germanReason}</small>}
                    <select className="role-select" aria-label={'Grammar role for column ' + (col + 1)} value={column.role} onChange={e => {
                      const role = e.target.value
                      setFrame(current => ({ ...current, columns: current.columns.map((item, index) => index !== col ? item : {
                        ...item, role, title: item.title === heading(item.role) || item.title === 'New column' ? heading(role) : item.title,
                      }) }))
                    }}>
                      {roleIds.map(role => <option value={role} key={role}>{roles[role][0]}</option>)}
                    </select>
                  </div>
                  <IconButton label={'Delete column ' + (column.title || col + 1)} disabled={frame.columns.length === 1} onClick={() => removeColumn(col)}><X size={14} /></IconButton>
                </div>)}
                {tracks.map((track, row) => <div className="track" key={row}>
                  {frame.rows > 1 && <div className="track-label"><span><Rows3 size={15} /> Track {row + 1}</span>
                    <IconButton label={'Delete track ' + (row + 1)} onClick={() => removeRow(row)}><Trash2 size={15} /></IconButton></div>}
                  {track.map((cell, col) => {
                    const key = row + ':' + col
                    return <div key={col} className={'grid-cell ' + colors[col % colors.length] + (dropCell === key && dragging ? ' drop-zone' : '')}
                      onDragOver={e => { if (dragging) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDropCell(key) } }}
                      onDragLeave={e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDropCell(current => current === key ? '' : current) }}
                      onDrop={e => { if (dragging) { e.preventDefault(); dropIntoCell(col, row) } }}>
                      <div className="cell-cards">
                        {cell.map(card => <div key={card.id} id={'card-' + card.id} className={dragging?.card && dragging.card !== card.id ? 'join-drop-target' : undefined}
                          onDrop={event => {
                            const source = dragging?.card && frame.cards.find(item => item.id === dragging.card)
                            if (!canJoinCards(source, card)) return
                            event.preventDefault()
                            event.stopPropagation()
                            reviewJoin(source, card)
                          }}><Card card={card} lang={frame.lang} langName={langName} update={updateCard}
                          onNext={() => findPicture(card, true)} onUpload={file => uploadPicture(card, file)}
                          remove={() => removeCard(card)} onDrag={id => setDragging(id ? { card: id } : null)}
                          onImage={() => setModal({ type: 'image', card: card.id })} onMove={() => setModal({ type: 'move', card: card.id })} /></div>)}
                      </div>
                      <div className="cell-actions">
                        <button type="button" className="keywords-btn" onClick={() => setModal({ type: 'keywords', col, row })}><Sparkles size={14} /> Key words</button>
                        <IconButton label={'Add blank card to ' + (frame.columns[col].title || 'column ' + (col + 1)) + ', track ' + (row + 1)} onClick={() => addCard(col, row)}><Plus size={16} /></IconButton>
                      </div>
                    </div>
                  })}
                </div>)}
              </div>
            </div>
            <div className="workspace-footer"><p><GripVertical size={16} /> Drag into a cell to move a card, or onto another card to join them.</p>
              <Credit cards={frame.cards} /></div>
          </section>
        </div>
      </main>
    </div>

    {modal?.type === 'layouts' && <LayoutPicker layouts={modal.layouts} detected={modal.detected} onChoose={useLayout} onClose={closeModal} />}
    {modal?.type === 'patterns' && <SavePatternDialog
      tracks={tracks.map((_, row) => ({ row, slots: sentencePattern(frame, row) })).filter(track => track.slots.length >= 2)}
      patterns={patterns.filter(pattern => pattern.lang === frame.lang)}
      onSave={savePattern} onRemove={pattern => {
        if (storePatterns(patterns.filter(item => item.id !== pattern.id))) notify('Pattern removed.', () => storePatterns([...patterns]))
      }} onClose={closeModal} />}
    {modal?.type === 'present' && <Presentation frame={frame} onClose={closeModal} />}
    {modal?.type === 'export' && <ExportDialog frame={frame} onClose={closeModal} onNotify={notify} />}
    {modal?.type === 'keywords' && <KeywordsDrawer frame={frame} input={input} col={modal.col} row={modal.row}
      own={own[frame.lang.toLowerCase()] ?? []}
      onAdd={(target, english) => addCard(modal.col, modal.row, target, english)} onOwn={saveKeyword} onClose={closeModal} />}
    {modal?.type === 'image' && activeCard && <ImageDialog card={activeCard} lang={frame.lang} configured={configured}
      onClose={closeModal} onQuery={patch => updateCard(activeCard.id, patch)} onSave={async patch => {
        const id = activeCard.id
        closeModal()
        if (!patch.image) return updateCard(id, patch)
        try { updateCard(id, { ...patch, image: await keepImage(patch.image) }) }
        catch { notify('This picture could not be saved. Try another one.') }
      }} />}
    {modal?.type === 'move' && activeCard && <PlacementDialog phrase={activeCard} frame={frame} onClose={closeModal}
      onJoin={destination => reviewJoin(activeCard, destination)} onPlace={(col, row) => {
        moveCard(activeCard.id, col, row)
        closeModal()
      }} />}
    {modal?.type === 'join' && canJoinCards(activeCard, joinDestination) && <JoinCardsDialog
      frame={frame} source={activeCard} destination={joinDestination} onClose={closeModal}
      onMove={() => { moveCard(activeCard.id, joinDestination.col, joinDestination.row); closeModal() }}
      onJoin={wholeColumns => joinCards(activeCard, joinDestination, wholeColumns)} />}
    {modal?.type === 'place' && <PlacementDialog phrase={modal.phrase} frame={frame} adding onClose={closeModal} onPlace={(col, row) => {
      addCard(col, row, modal.phrase.target, modal.phrase.english)
      closeModal()
    }} />}
    {toast && <div className="toast" role="status"><Check size={17} /><span>{toast.message}</span>
      {toast.undo && <button type="button" onClick={() => { toast.undo(); setToast(null) }}>Undo</button>}
      <IconButton label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></IconButton></div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
