import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Check, ChevronDown, Download, ImageOff, ImagePlus, Maximize, Minimize, RotateCcw, ScanLine, Search, Shuffle, Volume2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { allChoices, buildDeck, generateSentences, lessonSections, sentence } from './activities.js'
import { colors, gridTracks, masks, maskText, matchingVoices, parseVocabulary, speak } from './model.js'
import { arasaacCredit, imageSearch, providers, usedProviders } from './images.js'
import { baseLanguage, germanReason, languageName, roles } from './languages.js'
import { keywordsFromList, matchesPair, pairKey, suggestions } from './keywords.js'
import { frameLabels, pictureActivities, pictureChoices, pictureLabels } from './picture-activities.js'
import { ClassroomGame, classroomGames } from './classroom-games.jsx'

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

export function Credit({ cards }) {
  const [open, setOpen] = useState(false)
  const names = usedProviders(cards)
  if (!names.length) return null
  const other = names.filter(name => name !== 'ARASAAC')
  return <div className="credit-line">
    {names.includes('ARASAAC') && <span>{arasaacCredit}</span>}
    {other.length > 0 && <span>Pictures from {other.join(', ')}</span>}
    <button type="button" className="image-credit" onClick={() => setOpen(true)}>Credits</button>
    {open && <Modal title="Credits" onClose={() => setOpen(false)}>
      <ul className="credit-list">{cards.filter(card => card.image).map(({ id, target, english, image }) => {
        const detail = [image.provider, image.author, image.license].filter(Boolean).join(' · ')
        return <li key={id}><strong>{target || english || 'Untitled card'}</strong><br />
          {image.sourceUrl ? <a className="image-credit" href={image.sourceUrl} target="_blank" rel="noreferrer">{detail}</a> : detail}</li>
      })}</ul>
    </Modal>}
  </div>
}

export function KeywordsDrawer({ frame, input, col, row, own, onAdd, onOwn, onClose }) {
  const column = frame.columns[col]
  const label = languageName(frame.lang, frame.langName)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState('')
  const [english, setEnglish] = useState('')
  const pairs = parseVocabulary(input, frame.lang, frame.langName, { partial: true })
  const fromList = keywordsFromList(frame, pairs, own, col, row)
  const suggested = suggestions(frame.lang, column.role)
  const inColumn = new Set(frame.cards.filter(card => card.col === col && card.row === row).map(pairKey))
  const render = entries => {
    const results = entries.filter(pair => matchesPair(pair, query))
    return results.length > 0 && results.map(pair => {
      const key = pairKey(pair)
      const added = inColumn.has(key)
      return <button type="button" className="phrase" key={key} disabled={added} onClick={() => onAdd(pair.target, pair.english)}>
        <span><strong lang={frame.lang}>{pair.target}</strong><small>{pair.english}</small></span>
        <span className="phrase-add">{added ? 'In column' : 'Add'}</span>
      </button>
    })
  }
  const ownInColumn = own.filter(pair => pair.role === column.role)
  const nothing = ![fromList, suggested, ownInColumn].some(entries => entries.some(pair => matchesPair(pair, query)))
  return <Modal title="Key words" subtitle={(column.title || 'Untitled column') + ' · Track ' + (row + 1)} onClose={onClose} className="drawer">
    <label className="search-field"><Search size={18} /><input autoFocus value={query} onChange={e => setQuery(e.target.value)}
      placeholder={'Search in ' + label + ' or English'} aria-label="Search key words" /></label>
    <div className="drawer-scroll">
      <section className="phrase-group"><h3>From your list</h3>{render(fromList)}</section>
      <section className="phrase-group"><h3>Suggested</h3>{render(suggested)}</section>
      <section className="phrase-group"><h3>Add your own</h3>
        <form className="stacked-fields" onSubmit={e => {
          e.preventDefault()
          const pair = { target: target.trim(), english: english.trim() }
          if (!pair.target || !pair.english) return
          onOwn(pair, column.role)
          if (!inColumn.has(pairKey(pair))) onAdd(pair.target, pair.english)
          setTarget('')
          setEnglish('')
        }}>
          <label>{label}<input required maxLength={500} value={target} onChange={e => setTarget(e.target.value)} /></label>
          <label>English<input required maxLength={500} value={english} onChange={e => setEnglish(e.target.value)} /></label>
          <button className="btn primary">Save and add</button>
        </form>
        {render(ownInColumn)}
      </section>
      {nothing && <p className="empty">No matching words.</p>}
    </div>
  </Modal>
}

export function ImageDialog({ card, lang, configured, onSave, onQuery, onClose }) {
  const [query, setQuery] = useState(card.searchKeyword)
  const [search, setSearch] = useState({ query: card.searchKeyword, filter: 'any' })
  const [groups, setGroups] = useState({})
  const filtered = providers.filter(provider => search.filter === 'any' || provider.kind === search.filter)
  useEffect(() => {
    let active = true
    for (const provider of providers) {
      if ((search.filter !== 'any' && search.filter !== provider.kind) || provider.config && !configured[provider.config]) continue
      imageSearch.list(provider, { query: search.query.trim().toLowerCase(), target: card.target, lang }).then(items => {
        if (active) setGroups(previous => ({ ...previous, [provider.key]: { items } }))
      }).catch(() => {
        if (active) setGroups(previous => ({ ...previous, [provider.key]: { unavailable: true } }))
      })
    }
    return () => { active = false }
  }, [search, lang, card.target, configured])
  function submit(filter) {
    const next = query.trim()
    setGroups({})
    setSearch({ query: next, filter })
    onQuery({ searchKeyword: next, searchEdited: true, imageFilter: filter, imagePage: 1 })
  }
  return <Modal title="Choose a picture" subtitle={card.target} onClose={onClose} className="picture-modal">
    <form className="image-search" onSubmit={event => { event.preventDefault(); submit(search.filter) }}>
      <label className="search-field"><Search size={18} /><input autoFocus aria-label="English image keyword"
        value={query} onChange={e => setQuery(e.target.value)} maxLength={100} placeholder="e.g. football" required /></label>
      <button className="btn primary" disabled={!query.trim()}>Search</button>
    </form>
    {filtered.map(provider => {
      const group = groups[provider.key]
      const message = provider.config && !configured[provider.config] ? 'Not configured' : !search.query ? 'Enter an English keyword' :
        !group ? 'Searching…' : group.unavailable ? 'Temporarily unavailable' : !group.items.length ? 'No pictures found' : ''
      return <section className="phrase-group" key={provider.key}>
        <h3>{provider.name}</h3>
        {message ? <p className="field-hint" role="status">{message}</p> : <div className="image-results">
          {group.items.map((image, i) => <button type="button" key={image.url} className="image-result" title={image.attribution}
            aria-label={'Use ' + provider.name + ' picture ' + (i + 1) + ' by ' + image.author} onClick={() => onSave({
              image, searchKeyword: search.query, searchEdited: true, imageFilter: search.filter, imagePage: 1,
            })}><img src={image.url} alt="" loading="lazy" /><span>{image.author}</span></button>)}
        </div>}
      </section>
    })}
    <div className="modal-footer"><button type="button" className="btn secondary" onClick={() => onSave({ image: null })}><ImageOff size={17} /> Remove picture</button></div>
  </Modal>
}

export function ExportDialog({ frame, onClose, onNotify }) {
  const [selected, setSelected] = useState(new Set(allChoices))
  const [seed, setSeed] = useState(1)
  const [open, setOpen] = useState('frames')
  const [step, setStep] = useState(1)
  const [images, setImages] = useState(false)
  const [labelMode, setLabelMode] = useState('both')
  const [format, setFormat] = useState('slides')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [speechError, setSpeechError] = useState('')
  const [previewIndex, setPreviewIndex] = useState(0)
  const name = languageName(frame.lang, frame.langName)
  const hasImages = frame.cards.some(card => card.image)
  const options = { images, labelMode, format }
  const { slides, sentences } = useMemo(() => buildDeck(frame, seed, selected, { images, labelMode }), [frame, seed, selected, images, labelMode])
  const sections = lessonSections(frame)
  const readingTasks = sections[3].tasks.slice(1).some((_, i) => selected.has('reading:' + (i + 1)))
  const preview = slides[Math.min(previewIndex, slides.length - 1)]
  const logError = message => setSpeechError(message)
  function toggle(keys, checked) {
    setSelected(previous => {
      const next = new Set(previous)
      keys.forEach(key => checked ? next.add(key) : next.delete(key))
      if (checked && keys.some(key => key.startsWith('reading:'))) next.add('reading:0')
      if ([...next].some(key => /^reading:[1-5]$/.test(key))) next.add('reading:0')
      return next
    })
  }
  async function download() {
    setWorking(true)
    setError('')
    try {
      const { exportPowerPoint } = await import('./powerpoint.js')
      const missed = await exportPowerPoint(frame, slides, options)
      onClose()
      onNotify(missed ? 'PowerPoint downloaded. ' + missed + ' picture(s) could not be embedded.' : 'PowerPoint downloaded.')
    } catch {
      setError('PowerPoint could not be downloaded. Try again.')
    } finally { setWorking(false) }
  }
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  return <Modal title="Export PowerPoint" subtitle={step === 1 ? 'Step 1 · Images' : step === 2 ? 'Step 2 · Labels on pictures' :
    (images ? 'Step 3 · Activities' : 'Step 2 · Activities')} onClose={() => { if (!working) onClose() }} className="export-modal">
    {step === 1 && <>
      <div className="export-choices">
        <button type="button" className="btn secondary" onClick={() => { setImages(false); setStep(3) }}>Without images</button>
        <button type="button" className="btn secondary" disabled={!hasImages} onClick={() => { setImages(true); setSelected(previous => new Set([...previous, ...pictureChoices])); setStep(2) }}>With images</button>
      </div>
      {!hasImages && <p className="field-hint">Add a picture to at least one card to export with images.</p>}
    </>}
    {step === 2 && <>
      <div className="export-choices">{[['target', 'Target language only'], ['english', 'English only'], ['both', 'Both']].map(([mode, title]) =>
        <button type="button" className="btn secondary" key={mode} onClick={() => { setLabelMode(mode); setStep(3) }}>{title}</button>)}</div>
      <button type="button" className="btn secondary" onClick={() => setStep(1)}>Back</button>
    </>}
    {step === 3 && <>
      <div className="export-settings">
        <label>Format<select value={format} onChange={e => setFormat(e.target.value)}><option value="slides">Slides (16:9)</option>
          <option value="worksheet">Worksheet (A4 portrait)</option></select></label>
      </div>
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
          {images && <section className="export-section">
            <div className="export-section-head"><strong>Picture activities</strong>
              <button type="button" onClick={() => toggle(pictureChoices, true)} aria-label="Select all picture activities">All</button>
              <button type="button" onClick={() => toggle(pictureChoices, false)} aria-label="Clear all picture activities">None</button>
            </div>
            <div className="export-tasks">{pictureActivities(frame.lang).map(activity => {
              const key = 'pictures:' + activity.id
              return <label key={key}><input type="checkbox" checked={selected.has(key)} onChange={e => toggle([key], e.target.checked)} />
                <span><strong>{activity.name}</strong><small>{activity.description}</small></span></label>
            })}</div>
          </section>}
        </div>
        <aside className="export-preview">
          <div className="preview-heading"><h3>Sample sentences</h3><IconButton label="Reshuffle" onClick={() => setSeed(n => n + 1)}><Shuffle size={17} /></IconButton></div>
          {sentences.map(item => <div className="sentence-preview" key={item.target + item.english}>
            <p lang={frame.lang}>{item.target}</p><IconButton label={'Play ' + name + ' sentence'} onClick={() => {
              window.speechSynthesis?.cancel()
              speak(item.target, frame.lang, { name: frame.langName, onError: logError })
            }}><Volume2 size={16} /></IconButton>
          </div>)}
          {speechError && <p role="status">{speechError}</p>}
          {preview && <div className="slide-preview">
            <label>Preview<select value={Math.min(previewIndex, slides.length - 1)} onChange={e => setPreviewIndex(Number(e.target.value))}>
              {slides.map((slide, i) => <option value={i} key={i}>{i + 1}. {slide.title}</option>)}
            </select></label>
            <strong>{preview.title}</strong>
            {preview.subtitle && <p>{preview.subtitle}</p>}
            {preview.letter && <p style={{ whiteSpace: 'pre-line' }}>{preview.letter}</p>}
            {preview.puzzle && <pre>{preview.puzzle.join('\n')}</pre>}
            {preview.bank && <p>{preview.bank.join(' · ')}</p>}
            {preview.rows?.map((item, i) => <p key={i}>{Array.isArray(item) ? item.join(' · ') : item}</p>)}
            {preview.credits?.map(card => <p key={card.id}>{card.target} · {card.image.provider} · {card.image.author} · {card.image.license}</p>)}
            {preview.pictures?.map(({ cards, caption }, i) => <div className="preview-pictures" key={i}>
              {cards.map(card => {
                const [target, english] = preview.answer || preview.showLabels ? pictureLabels(card, labelMode) : []
                return <span key={card.id}><img src={card.image.url} alt="" />
                  {target && <strong lang={frame.lang}>{target}</strong>}{english && <small>{english}</small>}</span>
              })}
              {caption && <small>{caption}</small>}
            </div>)}
            {preview.page && <div className="preview-grid" style={{ gridTemplateColumns: 'repeat(' + preview.page.columns.length + ', minmax(0, 1fr))' }}>
              {preview.page.columns.map((col, i) => <div key={i}><strong>{col.title}</strong>
                {preview.page.bands.flatMap(band => band.cells[i]).slice(0, 8).map(card => {
                  const show = images && card.image
                  const [target, english] = frameLabels(card, preview.languages, show ? labelMode : undefined)
                  return <div key={card.id} className="preview-card">{show && <img src={card.image.url} alt="" />}
                    {target && <strong>{target}</strong>}{english && <small>{english}</small>}</div>
                })}</div>)}
            </div>}
          </div>}
        </aside>
      </div>
      <div className="modal-footer export-footer">
        <button type="button" className="btn secondary" disabled={working} onClick={() => setStep(images ? 2 : 1)}>Back</button>
        <div><strong>{slides.length} {slides.length === 1 ? 'page' : 'pages'}</strong><small>Answer pages follow their activities.</small>{error && <p className="error" role="alert">{error}</p>}</div>
        <button type="button" className="btn primary" disabled={working || !slides.length} onClick={download}><Download size={17} />{working ? 'Building PowerPoint…' : 'Download .pptx'}</button>
      </div>
    </>}
  </Modal>
}

function soundSettings() {
  const defaults = { enabled: true, english: false, rate: 0.88, voices: {} }
  try { return { ...defaults, ...JSON.parse(localStorage.getItem('writing-frame-sound')) } } catch { return defaults }
}

function fitPresentation(stage, grid, columnCount) {
  const cells = Array.from(grid.querySelectorAll('.present-cell'))
  const headings = Array.from(grid.querySelectorAll('.present-column'))
  const columns = headings.map((heading, col) => ({
    heading, cells: cells.filter((_, index) => index % columnCount === col), lanes: 1, width: 1,
  }))
  const height = () => grid.offsetHeight
  const { paddingTop, paddingBottom } = getComputedStyle(stage)
  const available = stage.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)
  const fontSize = parseFloat(getComputedStyle(grid.querySelector('h2')).fontSize)
  const apply = () => {
    grid.style.gridTemplateColumns = columns.map(column => `minmax(0, ${column.width}fr)`).join(' ')
    columns.forEach((column, col) => grid.style.setProperty(`--fit-lanes-${col}`, column.lanes))
  }
  const contentHeight = () => cells.reduce((total, cell) => {
    if (!cell.firstElementChild) return total
    return total + cell.lastElementChild.getBoundingClientRect().bottom - cell.firstElementChild.getBoundingClientRect().top
  }, headings.reduce((total, heading) => total + heading.scrollHeight, 0))

  apply()
  let bestHeight = height()
  while (bestHeight > available) {
    let next
    let nextHeight = bestHeight
    let nextContentHeight = contentHeight()

    for (const column of columns) {
      const { lanes, width } = column
      // Widen long chunks independently of splitting a stack of short chunks.
      const trials = [{ width: width + 0.5, lanes }]
      if (column.cells.some(cell => cell.children.length > lanes)) trials.push({ width: width + 1, lanes: lanes + 1 })
      for (const trial of trials) {
        Object.assign(column, trial)
        apply()
        if (trial.lanes > lanes && column.heading.clientWidth / trial.lanes < fontSize * 4.5) continue
        const trialHeight = height()
        if (trialHeight > nextHeight) continue
        const trialContentHeight = contentHeight()
        if (trialHeight === nextHeight && trialContentHeight >= nextContentHeight) continue
        next = { column, trial }
        nextHeight = trialHeight
        nextContentHeight = trialContentHeight
      }
      Object.assign(column, { lanes, width })
    }
    if (!next) break
    Object.assign(next.column, next.trial)
    bestHeight = nextHeight
    apply()
  }
  apply()
  return bestHeight <= available
}

export function Presentation({ frame, onClose }) {
  const [targetMask, setTargetMask] = useState('full')
  const [englishMask, setEnglishMask] = useState('full')
  const [images, setImages] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [fitAll, setFitAll] = useState(false)
  const [fitOverflow, setFitOverflow] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [sound, setSound] = useState(soundSettings)
  const [voices, setVoices] = useState(() => matchingVoices(frame.lang))
  const [mode, setMode] = useState('normal')
  const [classroomGame, setClassroomGame] = useState(null)
  const [chosen, setChosen] = useState([])
  const [speaking, setSpeaking] = useState([])
  const [exercise, setExercise] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [hiddenColumns, setHiddenColumns] = useState([])
  const [repeat, setRepeat] = useState(2)
  const [listenType, setListenType] = useState('chunk')
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const wrap = useRef(null)
  const stageRef = useRef(null)
  const gridRef = useRef(null)
  const playback = useRef(null)
  const name = languageName(frame.lang, frame.langName)
  const synth = window.speechSynthesis
  const trackSelection = chosen.length ? sentence(chosen, frame.lang) : null
  const game = mode === 'listen' || mode === 'dictation'
  const hasImages = frame.cards.some(card => card.image)
  const revealIds = new Set(revealed ? exercise?.chunks.map(card => card.id) : [])
  useLayoutEffect(() => {
    if (!fitAll || classroomGame || !frame.columns.length) return
    const stage = stageRef.current
    const grid = gridRef.current
    const fit = () => setFitOverflow(!fitPresentation(stage, grid, frame.columns.length))
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => {
      observer.disconnect()
      grid.style.removeProperty('grid-template-columns')
      frame.columns.forEach((_, col) => grid.style.removeProperty(`--fit-lanes-${col}`))
    }
  }, [fitAll, classroomGame, frame, zoom, targetMask, englishMask, images, hiddenColumns, revealed, exercise])
  useEffect(() => {
    const change = () => setFullscreen(document.fullscreenElement === wrap.current)
    const voiceChange = () => setVoices(matchingVoices(frame.lang))
    const root = wrap.current
    root.focus()
    synth?.addEventListener('voiceschanged', voiceChange)
    document.addEventListener('fullscreenchange', change)
    return () => {
      synth?.removeEventListener('voiceschanged', voiceChange)
      document.removeEventListener('fullscreenchange', change)
      if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {})
      const active = playback.current
      playback.current = null
      active?.finish?.()
      synth?.cancel()
    }
  }, [frame.lang, synth])
  useEffect(() => {
    try { localStorage.setItem('writing-frame-sound', JSON.stringify(sound)) } catch { /* Storage may be unavailable. */ }
  }, [sound])

  function setSetting(key, value) {
    setSound(current => ({ ...current, [key]: value }))
  }
  function stop() {
    const active = playback.current
    playback.current = null
    active?.finish?.()
    synth?.cancel()
    setSpeaking([])
    setPlaying(false)
    setPaused(false)
  }
  function toggleSound() {
    if (sound.enabled) stop()
    setAudioError('')
    setSetting('enabled', !sound.enabled)
  }
  function playGamePhrase(phrase, side, lang, name) {
    if (!sound.enabled) return
    synth?.cancel()
    setAudioError('')
    speak(phrase[side], side === 'target' ? lang : 'en', {
      rate: sound.rate, voiceURI: side === 'target' ? sound.voices[lang] : undefined,
      name: side === 'target' ? name : undefined, onError: setAudioError,
    })
  }
  async function play(items, { hide = false, times = 1 } = {}) {
    stop()
    if (!sound.enabled || !items.length) return
    setAudioError('')
    const current = { finish: null }
    playback.current = current
    setPlaying(true)
    function utter(text, lang, item) {
      return new Promise(resolve => {
        if (playback.current !== current || !text.trim()) return resolve(false)
        current.finish = () => resolve(false)
        if (!speak(text, lang, {
          rate: sound.rate, voiceURI: lang === frame.lang ? sound.voices[lang] : undefined,
          name: lang === frame.lang ? frame.langName : undefined,
          onStart: () => { if (!hide && playback.current === current) setSpeaking(item.chunks.map(card => card.id)) },
          onEnd: () => resolve(true), onError: message => { setAudioError(message); resolve(false) },
        })) resolve(false)
      })
    }
    try {
      for (let pass = 0; pass < times && playback.current === current; pass++) {
        for (const item of items) {
          // Without a voice for the taught language, still read the English when it is switched on.
          const target = await utter(item.target, frame.lang, item)
          if (!target && (!sound.english || playback.current !== current)) return
          if (sound.english && item.english && !await utter(item.english, 'en', item)) return
        }
        if (pass + 1 < times && playback.current === current) {
          await new Promise(resolve => {
            const timer = setTimeout(resolve, 1800)
            current.finish = () => { clearTimeout(timer); resolve() }
          })
        }
      }
    } finally {
      if (playback.current === current) {
        playback.current = null
        setSpeaking([])
        setPlaying(false)
        setPaused(false)
      }
    }
  }
  const asChunk = card => ({ target: card.target, english: card.english, chunks: [card] })
  function prompt(item) {
    setExercise(item)
    setRevealed(false)
    void play([item], { hide: true, times: mode === 'dictation' ? repeat : 1 })
  }
  function randomSentence() {
    const item = generateSentences(frame, Math.floor(Math.random() * 2 ** 31), 1)[0]
    if (!item) return
    if (game) prompt(item)
    else {
      setMode('build')
      setChosen(item.chunks)
      void play([item])
    }
  }
  function startGame() {
    if (mode === 'dictation' || listenType === 'sentence') return randomSentence()
    const cards = frame.cards.filter(card => card.target.trim())
    const card = cards[Math.floor(Math.random() * cards.length)]
    if (card) prompt(asChunk(card))
  }
  function clickCard(card) {
    if (mode === 'build') {
      setChosen(previous => {
        const sameTrack = previous.filter(item => item.row === card.row && item.col !== card.col)
        return (previous.includes(card) ? sameTrack : [...sameTrack, card]).sort((a, b) => a.col - b.col)
      })
    }
    void play([asChunk(card)])
  }
  function space() {
    if (!sound.enabled) return
    if (playing && synth?.speaking) {
      if (paused) synth.resume()
      else synth.pause()
      setPaused(!paused)
    } else if (game && exercise) {
      void play([exercise], { hide: !revealed, times: mode === 'dictation' ? repeat : 1 })
    } else if (game) startGame()
    else if (trackSelection) void play([trackSelection])
    else randomSentence()
  }
  function shortcuts(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      if (classroomGame) {
        stop()
        setAudioError('')
        setClassroomGame(null)
        wrap.current.focus()
      } else onClose()
      return
    }
    if (classroomGame) return
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input,select,textarea')) return
    if (event.key.toLowerCase() === 'r') {
      event.preventDefault()
      randomSentence()
    } else if (event.code === 'Space' && !event.target.closest('button,a')) {
      event.preventDefault()
      space()
    }
  }
  const masksForTarget = hasImages ? [...masks, ['pictures', 'Pictures only']] : masks
  return <div className="presentation" ref={wrap} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="presentation-title" onKeyDown={shortcuts}>
    <header className="present-header">
      <div><span className="present-label"><BookOpen size={15} /> Classroom view</span><h1 id="presentation-title">{frame.name || 'My sentence builder'}</h1></div>
      <div className="present-controls">
        {!classroomGame && <>
        {[[name, targetMask, setTargetMask, masksForTarget], ['English', englishMask, setEnglishMask, masks]].map(([label, value, update, choices], i) =>
          <label key={i}>{label}<select value={value} onChange={e => update(e.target.value)}>
            {choices.map(([value, description]) => <option key={value} value={value}>{description}</option>)}
          </select></label>)}
        <button type="button" className="btn secondary" aria-pressed={images} onClick={() => {
          if (images && targetMask === 'pictures') setTargetMask('full')
          setImages(!images)
        }}><ImagePlus size={16} />{images ? 'Hide images' : 'Show images'}</button>
        <div className="zoom-tools">
          <IconButton label="Zoom out" onClick={() => setZoom(n => Math.max(0.4, n - 0.2))}><ZoomOut size={17} /></IconButton>
          <IconButton label="Reset zoom" onClick={() => setZoom(1)}><RotateCcw size={17} /></IconButton>
          <IconButton label="Zoom in" onClick={() => setZoom(n => Math.min(3, n + 0.2))}><ZoomIn size={17} /></IconButton>
        </div>
        <button type="button" className={'btn ' + (fitAll ? 'primary' : 'secondary')} aria-pressed={fitAll}
          onClick={() => { stageRef.current.scrollTop = 0; setFitAll(!fitAll) }}><ScanLine size={16} />Fit all tracks</button>
        </>}
        {document.fullscreenEnabled && <IconButton label={fullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={() => {
          const request = fullscreen ? document.exitFullscreen() : wrap.current.requestFullscreen()
          request.catch(() => {})
        }}>{fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}</IconButton>}
        <IconButton label="Close presentation" onClick={onClose}><X size={19} /></IconButton>
      </div>
    </header>
    <nav className="class-game-nav" aria-label="Classroom activities">
      {[[null, 'Sentence builder'], ...classroomGames].map(([id, label]) => <button key={label} type="button"
        className={'btn ' + (classroomGame === id ? 'primary' : 'secondary')} aria-pressed={classroomGame === id}
        onClick={() => { stop(); setAudioError(''); setClassroomGame(id) }}>{label}</button>)}
    </nav>
    {audioError && <div className="present-error" role="status">{audioError} <IconButton label="Dismiss audio message" onClick={() => setAudioError('')}><X size={14} /></IconButton></div>}
    {classroomGame ? <ClassroomGame key={classroomGame} game={classroomGame} frame={frame} name={name}
      audio={{ enabled: sound.enabled, toggle: toggleSound, play: playGamePhrase, stop: () => { stop(); setAudioError('') } }} /> : <>
    <div className="present-toolbar present-controls">
      <button type="button" className="btn secondary" aria-pressed={sound.enabled} onClick={toggleSound}>
        <Volume2 size={17} /> Sound {sound.enabled ? 'on' : 'off'}</button>
      <label>{name} voice<select value={voices.some(voice => voice.voiceURI === sound.voices[frame.lang]) ? sound.voices[frame.lang] : ''}
        onChange={e => setSetting('voices', { ...sound.voices, [frame.lang]: e.target.value })}>
        <option value="">{voices.length ? 'Automatic' : 'No installed voice'}</option>
        {voices.map(voice => <option value={voice.voiceURI} key={voice.voiceURI}>{voice.name}</option>)}
      </select></label>
      <label>Speed {Number(sound.rate).toFixed(2)}<input type="range" min="0.6" max="1.2" step="0.01" value={sound.rate}
        onChange={e => setSetting('rate', Number(e.target.value))} /></label>
      <label className="inline-control"><input type="checkbox" checked={sound.english} onChange={e => setSetting('english', e.target.checked)} /> Also read English</label>
      <label>Activity<select value={mode} onChange={e => { stop(); setMode(e.target.value); setChosen([]); setExercise(null); setRevealed(false) }}>
        <option value="normal">Read chunks</option><option value="build">Build a sentence</option>
        <option value="listen">Listen and point</option><option value="dictation">Dictation</option>
      </select></label>
      {mode === 'listen' && <label>Listen for<select value={listenType} onChange={e => setListenType(e.target.value)}>
        <option value="chunk">Chunk</option><option value="sentence">Sentence</option></select></label>}
      {mode === 'dictation' && <label>Repetitions<select value={repeat} onChange={e => setRepeat(Number(e.target.value))}>
        {[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>}
      {game && <>
        <button type="button" className="btn primary" disabled={!sound.enabled} onClick={startGame}>New prompt</button>
        <button type="button" className="btn secondary" disabled={!exercise} onClick={() => setRevealed(true)}>Reveal</button>
      </>}
      <button type="button" className="btn secondary" onClick={randomSentence}>Random sentence</button>
      {playing && <button type="button" className="btn secondary" onClick={space}>{paused ? 'Resume' : 'Pause'}</button>}
    </div>
    <div ref={stageRef} className={'present-stage' + (fitAll ? ' fit-tracks' : '')}>
      {fitAll && fitOverflow && <p className="present-fit-note" role="status">Scroll to see more at this text size.</p>}
      <div ref={gridRef} className="present-grid" style={{ '--present-columns': frame.columns.length, '--present-zoom': zoom }}>
            {frame.columns.map((col, index) => <div key={index} className={'present-column ' + colors[index % colors.length]}>
              <h2 lang="en">{col.title || 'Untitled column'}</h2>
              <small>{roles[col.role][0]}</small>
              {baseLanguage(frame.lang) === 'de' && col.role === 'reason-clause' && <small>{germanReason}</small>}
              <button type="button" className="btn secondary" aria-label={'Read column ' + (index + 1)} disabled={!sound.enabled}
                onClick={() => play(frame.cards.filter(card => card.col === index && card.target.trim())
                  .sort((a, b) => a.row - b.row).map(asChunk))}>Read column</button>
              <button type="button" className="btn secondary" aria-label={'Toggle visibility of column ' + (index + 1)}
                aria-pressed={hiddenColumns.includes(index)} onClick={() => setHiddenColumns(previous => previous.includes(index) ?
                  previous.filter(item => item !== index) : [...previous, index])}>{hiddenColumns.includes(index) ? 'Show' : 'Hide'}</button>
            </div>)}
            {gridTracks(frame).map((track, row) => <div className="present-track" key={row}>
              {frame.rows > 1 && <div className="present-track-label">Track {row + 1}</div>}
              {track.map((cell, col) => <div className={'present-cell ' + colors[col % colors.length]} key={col}
                style={fitAll ? { '--cell-lanes': `var(--fit-lanes-${col}, 1)` } : undefined}>
                {cell.map(card => {
                  const answer = revealIds.has(card.id)
                  const hidden = hiddenColumns.includes(col) && !answer
                  const selected = chosen.includes(card)
                  const highlighted = selected || speaking.includes(card.id) || answer
                  return <button type="button" className={'present-card' + (highlighted ? ' highlighted' : '')} key={card.id}
                    aria-pressed={mode === 'build' ? selected : undefined}
                    aria-label={(mode === 'build' ? 'Select ' : 'Play ') + (!hidden && targetMask === 'full' ? card.target : name + ' chunk')}
                    onClick={() => clickCard(card)} disabled={!card.target.trim()}>
                    {!hidden && (images || targetMask === 'pictures') && card.image && <img alt="" src={card.image.url} />}
                    <span>{!hidden && (answer || !['hidden', 'pictures'].includes(targetMask)) && <strong lang={frame.lang}>{maskText(card.target, answer ? 'full' : targetMask)}</strong>}
                      {!hidden && englishMask !== 'hidden' && <small>{maskText(card.english, englishMask)}</small>}</span>
                  </button>
                })}
              </div>)}
            </div>)}
      </div>
    </div>
    {(mode === 'build' || revealed && exercise) && <div className="sentence-strip" aria-live="polite">
      <strong lang={frame.lang}>{mode === 'build' ? trackSelection?.target || 'Choose chunks from one track.' : exercise.target}</strong>
      {mode === 'build' && <button type="button" className="btn primary" disabled={!trackSelection || !sound.enabled} onClick={() => play([trackSelection])}>Play sentence</button>}
    </div>}
    {(images || targetMask === 'pictures') && hasImages && <footer className="present-credit"><Credit cards={frame.cards} /></footer>}
    </>}
  </div>
}
