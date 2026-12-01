import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BookOpen, Check, ChevronDown, Download, ImageOff, ImagePlus, Maximize, Minimize, ScanLine, Search, Shuffle, Volume2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { allChoices, buildDeck, sections } from './activities.js'
import { colors, gridTracks, masks, maskText, speak, universalPhrases } from './model.js'
import { imageProvider } from './images.js'

export function IconButton({ label, children, className = '', ...props }) {
  return <button type="button" title={label} aria-label={label} className={'icon-btn ' + className} {...props}>{children}</button>
}

export function Modal({ title, subtitle, onClose, children, className = '' }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={'modal ' + className} aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="modal-inner">
      <div className="modal-heading">
        <div><h2 id="dialog-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <IconButton label="Close dialog" onClick={onClose}><X size={19} /></IconButton>
      </div>
      {children}
    </div>
  </dialog>
}

export function Credit() {
  return <a className="image-credit" href="https://arasaac.org/terms-of-use" target="_blank" rel="noreferrer">
    Pictograms by Sergio Palao · ARASAAC · Government of Aragón · CC BY-NC-SA
  </a>
}

export function UniversalDrawer({ tense, column, row, onAdd, onClose }) {
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState([])
  const results = universalPhrases(tense, query, column.kind)
  return <Modal title="Add universal phrases" subtitle={tense + ' tense · ' + (column.title || 'Untitled column') + ' · Track ' + (row + 1)} onClose={onClose} className="drawer">
    <label className="search-field"><Search size={18} /><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search in Spanish or English" aria-label="Search universal phrases" /></label>
    <div className="drawer-scroll">
      {results.length === 0 && <p className="empty">No phrases match your search.</p>}
      {results.map(([category, items]) => <section key={category} className="phrase-group">
        <h3>{category}</h3>
        {items.map(([es, en]) => <button type="button" className="phrase" key={es} disabled={added.includes(es)} onClick={() => {
          onAdd(es, en)
          setAdded(previous => [...previous, es])
        }}>
          <span><strong lang="es">{es}</strong><small>{en}</small></span>
          {added.includes(es) ? <Check size={17} /> : <span className="phrase-add">Add</span>}
        </button>)}
      </section>)}
    </div>
  </Modal>
}

export function ImageDialog({ card, onSave, onClose }) {
  const [query, setQuery] = useState(card.searchKeyword)
  const [submitted, setSubmitted] = useState(query)
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    if (!submitted.trim()) return
    imageProvider.search(submitted)
      .then(items => { if (active) { setResults(items); setStatus(items.length ? '' : 'No pictograms found. Try a shorter Spanish keyword.') } })
      .catch(() => { if (active) setStatus('ARASAAC is temporarily unavailable. Try searching again.') })
    return () => { active = false }
  }, [submitted, retry])
  return <Modal title="Choose a pictogram" subtitle={card.spanish || 'Search ARASAAC using a Spanish keyword.'} onClose={onClose}>
    <form className="image-search" onSubmit={event => {
      event.preventDefault()
      setStatus('Searching ARASAAC…')
      setResults([])
      setSubmitted(query.trim())
      setRetry(n => n + 1)
    }}>
      <label className="search-field"><Search size={18} /><input autoFocus aria-label="Spanish image keyword" value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. fútbol" required /></label>
      <button className="btn primary" disabled={!query.trim()}>Search</button>
    </form>
    {status && <p className="empty" role="status">{status}</p>}
    <div className="image-results">
      {results.map(image => <button type="button" key={image.id} className="image-result" title={image.label}
        aria-label={'Use pictogram: ' + image.label} onClick={() => onSave(image, submitted)}>
        <img src={image.url} alt="" /><span>{image.label}</span>
      </button>)}
    </div>
    <div className="modal-footer"><Credit /><button type="button" className="btn secondary" onClick={() => onSave(null, card.searchKeyword)}><ImageOff size={17} /> Remove image</button></div>
  </Modal>
}

export function ExportDialog({ frame, onClose, onNotify }) {
  const [selected, setSelected] = useState(new Set(allChoices))
  const [seed, setSeed] = useState(1)
  const [open, setOpen] = useState('frames')
  const [images, setImages] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const { slides, sentences } = buildDeck(frame, seed, selected)
  const readingTasks = sections[3].tasks.slice(1).some((_, i) => selected.has('reading:' + (i + 1)))
  function toggle(keys, checked) {
    setSelected(previous => {
      const next = new Set(previous)
      keys.forEach(key => checked ? next.add(key) : next.delete(key))
      if (checked && keys.some(key => key.startsWith('reading:'))) next.add('reading:0')
      return next
    })
  }
  async function download() {
    setWorking(true)
    setError('')
    try {
      const { exportPowerPoint } = await import('./powerpoint.js')
      const missed = await exportPowerPoint(frame, slides, images)
      onClose()
      onNotify(missed ? 'PowerPoint downloaded. ' + missed + ' pictogram(s) were temporarily unavailable.' : 'PowerPoint downloaded.')
    } catch (err) {
      console.error(err)
      setError('PowerPoint could not be downloaded. Try again.')
    } finally {
      setWorking(false)
    }
  }
  return <Modal title="Export PowerPoint" subtitle="Choose what to include in your 16:9 classroom deck." onClose={() => { if (!working) onClose() }} className="export-modal">
    <div className="export-layout">
      <div className="export-sections">
        {sections.map(({ id, title, tasks }) => {
          const keys = tasks.map((_, i) => id + ':' + i)
          const count = keys.filter(key => selected.has(key)).length
          return <section className="export-section" key={id}>
            <div className="export-section-head">
              <input type="checkbox" checked={count === keys.length} aria-label={'Include all ' + title}
                ref={element => { if (element) element.indeterminate = count > 0 && count < keys.length }}
                onChange={() => toggle(keys, count !== keys.length)} />
              <button type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? '' : id)}>
                <strong>{title}</strong><span>{count}/{tasks.length}</span><ChevronDown size={15} className={open === id ? 'flip' : ''} />
              </button>
            </div>
            {open === id && <div className="export-tasks">{tasks.map((task, i) => <label key={task}>
              <input type="checkbox" checked={selected.has(keys[i])} disabled={id === 'reading' && i === 0 && readingTasks}
                onChange={event => toggle([keys[i]], event.target.checked)} />{id === 'translation' ? (i + 1) + '. ' : ''}{task}
            </label>)}</div>}
          </section>
        })}
      </div>
      <aside className="export-preview">
        <div className="preview-heading"><h3>Sample sentences</h3><IconButton label="Reshuffle" onClick={() => setSeed(n => n + 1)}><Shuffle size={17} /></IconButton></div>
        <p>Reshuffle to make a different set of activities from the grid.</p>
        {sentences.map(item => <div className="sentence-preview" key={item.spanish + item.english}>
          <p lang="es">{item.spanish}</p><IconButton label="Play Spanish sentence" onClick={() => speak(item.spanish, setSpeechError)}><Volume2 size={16} /></IconButton>
        </div>)}
        {speechError && <p role="status">{speechError}</p>}
        <label className="image-checkbox"><input type="checkbox" checked={images} onChange={e => setImages(e.target.checked)} /> Include pictograms on frames</label>
      </aside>
    </div>
    <div className="modal-footer export-footer">
      <div><strong>{slides.length} {slides.length === 1 ? 'slide' : 'slides'}</strong><small>Answer slides are included with each activity.</small>{error && <p className="error" role="alert">{error}</p>}</div>
      <button type="button" className="btn primary" disabled={working || !slides.length} onClick={download}><Download size={17} />{working ? 'Building PowerPoint…' : 'Download .pptx'}</button>
    </div>
  </Modal>
}

export function Presentation({ frame, onClose }) {
  const [es, setEs] = useState('full')
  const [en, setEn] = useState('full')
  const [images, setImages] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState({ scale: 1, width: 0, height: 0 })
  const [fullscreen, setFullscreen] = useState(false)
  const [audioError, setAudioError] = useState('')
  const wrap = useRef(null)
  const stage = useRef(null)
  const board = useRef(null)
  useLayoutEffect(() => {
    const measure = () => {
      const width = board.current.offsetWidth
      const height = board.current.offsetHeight
      const scale = Math.min((stage.current.clientWidth - 38) / width, (stage.current.clientHeight - 36) / height, 1.65)
      setFit({ scale: Math.max(0.03, scale), width, height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage.current)
    observer.observe(board.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const change = () => setFullscreen(document.fullscreenElement === wrap.current)
    const key = event => { if (event.key === 'Escape' && !document.fullscreenElement) onClose() }
    document.addEventListener('fullscreenchange', change)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('fullscreenchange', change)
      document.removeEventListener('keydown', key)
      if (document.fullscreenElement === wrap.current) document.exitFullscreen().catch(() => {})
      window.speechSynthesis?.cancel()
    }
  }, [onClose])
  const scale = fit.scale * zoom
  const settings = [['Spanish', es, setEs], ['English', en, setEn]]
  return <div className="presentation" ref={wrap} role="dialog" aria-modal="true" aria-labelledby="presentation-title">
    <header className="present-header">
      <div><span className="present-label"><BookOpen size={15} /> Classroom view</span><h1 id="presentation-title">{frame.name || 'My sentence builder'}</h1></div>
      <div className="present-controls">
        {settings.map(([label, value, setValue]) => <label key={label}>{label}<select aria-label={label} value={value} onChange={e => setValue(e.target.value)}>
          {masks.map(([mode, description]) => <option key={mode} value={mode}>{description}</option>)}
        </select></label>)}
        <button type="button" className="btn secondary" aria-pressed={images} onClick={() => setImages(!images)}><ImagePlus size={17} />{images ? 'Hide images' : 'Show images'}</button>
        <div className="zoom-tools">
          <IconButton label="Zoom out" onClick={() => setZoom(n => Math.max(0.4, n - 0.2))}><ZoomOut size={17} /></IconButton>
          <IconButton label="Auto fit" onClick={() => setZoom(1)}><ScanLine size={17} /></IconButton>
          <IconButton label="Zoom in" onClick={() => setZoom(n => Math.min(3, n + 0.2))}><ZoomIn size={17} /></IconButton>
        </div>
        {document.fullscreenEnabled && <IconButton label={fullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={() => {
          const request = fullscreen ? document.exitFullscreen() : wrap.current.requestFullscreen()
          request.catch(() => {})
        }}>{fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}</IconButton>}
        <IconButton autoFocus label="Close presentation" onClick={onClose}><X size={19} /></IconButton>
      </div>
    </header>
    {audioError && <div className="present-error" role="status">{audioError} <IconButton label="Dismiss audio message" onClick={() => setAudioError('')}><X size={14} /></IconButton></div>}
    <div className="present-stage" ref={stage}>
      <div className="present-size" style={{ width: fit.width * scale, height: fit.height * scale }}>
        <div className="present-board" ref={board} style={{ width: frame.columns.length * 238, transform: 'scale(' + scale + ')' }}>
          <div className="present-grid" style={{ gridTemplateColumns: 'repeat(' + frame.columns.length + ', minmax(0, 1fr))' }}>
            {frame.columns.map((col, index) => <h2 key={index} className={colors[index % colors.length]}>{col.title || 'Untitled column'}</h2>)}
            {gridTracks(frame).map((track, row) => <div className="present-track" key={row}>
              {frame.rows > 1 && <div className="present-track-label">Track {row + 1}</div>}
              {track.map((cell, col) => <div className={'present-cell ' + colors[col % colors.length]} key={col}>
                {cell.map(card => <button type="button" className="present-card" key={card.id} title="Play Spanish audio"
                  aria-label={es === 'hidden' ? 'Play Spanish audio' : 'Play Spanish audio for this card'}
                  onClick={() => speak(card.spanish, setAudioError)} disabled={!card.spanish.trim()}>
                  {images && card.image && <img alt="" src={card.image.url} />}
                  <span>{es !== 'hidden' && <strong lang="es">{maskText(card.spanish, es)}</strong>}
                    {en !== 'hidden' && <small>{maskText(card.english, en)}</small>}</span>
                </button>)}
              </div>)}
            </div>)}
          </div>
        </div>
      </div>
    </div>
    {images && frame.cards.some(card => card.image) && <footer className="present-credit"><Credit /></footer>}
  </div>
}
