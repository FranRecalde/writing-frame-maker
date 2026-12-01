import pptxgen from 'pptxgenjs'
import { sections } from './activities.js'
import { languageName, roles } from './languages.js'
import { frameLabels, pictureLabels } from './picture-activities.js'
import { arasaacCredit, resizeImage } from './images.js'

const ink = '22203A'
const muted = '58566C'
const fills = ['EBE8FF', 'DDF6E9', 'FFE8DE', 'FDF0C2', 'F7E5F2']
const accents = ['5339BE', '14604A', '9A3C32', '795808', '8E3F77']
const W = 40 / 3
const H = 7.5
const worksheets = new WeakSet()

function text(slide, value, x, y, w, h, options = {}) {
  const print = worksheets.has(slide)
  slide.addText(value, { x: x * (print ? 8.27 / W : 1), y: y * (print ? 11.69 / H : 1), w: w * (print ? 8.27 / W : 1), h: h * (print ? 11.69 / H : 1), fontFace: 'Aptos', fontSize: 18, color: ink, margin: 0, valign: 'mid',
    fit: 'shrink', breakLine: false, ...options, ...(print ? { color: '111111', fontSize: (options.fontSize ?? 18) * 0.74 } : {}) })
}

function rectangle(ppt, slide, x, y, w, h, color) {
  const print = worksheets.has(slide)
  slide.addShape(ppt.ShapeType.rect, { x: x * (print ? 8.27 / W : 1), y: y * (print ? 11.69 / H : 1),
    w: w * (print ? 8.27 / W : 1), h: h * (print ? 11.69 / H : 1),
    line: { color: print ? '969696' : color, transparency: print ? 50 : 100 }, fill: { color: print ? 'FFFFFF' : color } })
}

function chrome(ppt, slide, data, name, number) {
  const accent = data.answer ? '14604A' : '5339BE'
  slide.background = { color: worksheets.has(slide) ? 'FFFFFF' : 'F8F7FC' }
  rectangle(ppt, slide, 0, 0, W, 0.095, accent)
  text(slide, (sections.find(section => section.id === data.id)?.title ?? (data.id === 'credits' ? 'Image credits' : 'Picture activities')).toUpperCase(), 0.55, 0.24, 12.2, 0.28,
    { fontSize: 12, bold: true, color: accent, charSpacing: 1.5 })
  text(slide, data.title, 0.55, 0.59, 12.25, 0.62, { fontSize: 32, bold: true })
  if (data.subtitle) text(slide, data.subtitle, 0.57, 1.28, 12.15, 0.35, { fontSize: 16, color: muted })
  rectangle(ppt, slide, 0.55, 7.03, 12.23, 0.015, 'DED9EB')
  text(slide, name + '  ·  Writing Frame Maker', 0.55, 7.13, 5.8, 0.22, { fontSize: 10, color: muted })
  text(slide, String(number), 12.3, 7.13, 0.45, 0.22, { align: 'right', fontSize: 10, color: muted })
}

function renderFrame(ppt, slide, data, frame, images) {
  const { columns, start, bands } = data.page
  const colWidth = 12.23 / columns.length
  const total = bands.reduce((sum, band) => sum + band.size, 0)
  const labelHeight = frame.rows > 1 ? Math.min(0.24, 1.1 / bands.length) : 0
  const cardHeight = Math.min(1.25, (5.11 - labelHeight * bands.length) / total)
  let y = 1.45
  columns.forEach((column, col) => {
    const color = (start + col) % fills.length
    const x = 0.55 + col * colWidth
    rectangle(ppt, slide, x, y, colWidth - 0.09, 0.39, fills[color])
    text(slide, column.title || 'Untitled column', x + 0.1, y, colWidth - 0.28, 0.25,
      { bold: true, fontSize: 15, color: accents[color] })
    text(slide, roles[column.role]?.[0] ?? '', x + 0.1, y + 0.24, colWidth - 0.25, 0.14, { fontSize: 8 })
  })
  y += 0.47
  bands.forEach(({ row, size, cells }) => {
    if (labelHeight) {
      text(slide, 'Track ' + (row + 1), 0.58, y, 12, labelHeight, { fontSize: 10, color: muted, bold: true })
      y += labelHeight
    }
    cells.forEach((cell, col) => cell.forEach((card, i) => {
      const x = 0.55 + col * colWidth
      const top = y + cardHeight * i
      const cardWidth = colWidth - 0.09
      rectangle(ppt, slide, x, top, cardWidth, cardHeight - 0.045, 'FFFFFF')
      const image = images.get(card.image?.url)
      let inset = 0.1
      if (image) {
        if (data.picturesOnly) placePicture(slide, image, x + 0.08, top + 0.04, cardWidth - 0.16, cardHeight - 0.13)
        else {
          const side = Math.min(0.58, cardHeight - 0.11, cardWidth / 4)
          placePicture(slide, image, x + 0.06, top + 0.035, side, cardHeight - 0.12)
          inset += side + 0.04
        }
      }
      const [es, en] = frameLabels(card, data.languages, image ? data.labelMode : undefined)
      const inside = cardHeight - 0.1
      const width = cardWidth - inset - 0.09
      if (es) text(slide, es, x + inset, top + 0.015, width, en ? inside * 0.51 : inside, { fontSize: 15, bold: true })
      if (en) text(slide, en, x + inset, top + 0.015 + (es ? inside * 0.51 : 0), width, es ? inside * 0.49 : inside,
        { fontSize: es ? 12 : 15, color: es ? muted : ink, bold: !es })
    }))
    y += size * cardHeight
  })

}

function renderActivity(ppt, slide, data, frame) {
  if (data.letter) {
    rectangle(ppt, slide, 0.59, 1.8, 12.14, 4.97, 'FFFFFF')
    text(slide, data.letter, 0.92, 2.03, 11.48, 4.46, { fontSize: 23, valign: 'top' })
    return
  }
  let y = 1.8
  if (data.bank?.length) {
    rectangle(ppt, slide, 0.6, y, 12.12, 0.76, 'EBE8FF')
    text(slide, data.bank.join('   /   '), 0.82, y + 0.06, 11.7, 0.64, { fontSize: 16, bold: true, align: 'center', color: '503698' })
    y += 0.87
  }
  if (data.cloud?.length) {
    rectangle(ppt, slide, 0.6, y, 12.12, 2.5, 'EBE8FF')
    const runs = data.cloud.map((word, i) => ({
      text: word + '   ',
      options: { bold: i % 3 !== 0, fontSize: data.cloud.length > 40 ? 17 + i % 3 * 2 : 21 + i % 4 * 3, color: accents[i % accents.length] },
    }))
    text(slide, runs, 0.84, y + 0.13, 11.64, 2.24, { align: 'center' })
    y += 2.64
  }
  const rowHeight = Math.min(1.38, (6.84 - y) / Math.max(1, data.rows.length))
  data.rows.forEach((entry, index) => {
    const top = y + index * rowHeight
    rectangle(ppt, slide, 0.61, top, 12.1, rowHeight - 0.08, data.answer ? 'EAF7EE' : 'FFFFFF')
    text(slide, String(index + 1).padStart(2, '0'), 0.79, top + 0.03, 0.46, rowHeight - 0.14,
      { fontSize: 14, bold: true, color: data.answer ? '14604A' : '5339BE' })
    const [primary, secondary] = Array.isArray(entry) ? entry : [entry]
    const h = rowHeight - 0.16
    text(slide, primary, 1.38, top + 0.04, 11.1, secondary ? h * 0.49 : h, { fontSize: 19, bold: true })
    if (secondary) text(slide, secondary, 1.38, top + 0.04 + h * 0.49, 11.1, h * 0.51,
      { fontSize: 17, color: data.answer ? '14604A' : muted })
  })
  if (data.script?.length) slide.addNotes('Teacher script — read aloud in ' + languageName(frame.lang, frame.langName) + '.\n\n' + data.script.join('\n'))
}

function placePicture(slide, image, x, y, w, h) {
  if (!image) return
  if (worksheets.has(slide)) {
    x *= 8.27 / W
    w *= 8.27 / W
    y *= 11.69 / H
    h *= 11.69 / H
  }
  const scale = Math.min(w / image.width, h / image.height)
  const width = image.width * scale
  const height = image.height * scale
  slide.addImage({ data: image.data, x: x + (w - width) / 2, y: y + (h - height) / 2, w: width, h: height })
}

function renderPictures(ppt, slide, data, images, frame) {
  let y = 1.8
  const bank = data.bank?.join('   ·   ')
  if (bank) {
    text(slide, bank, 0.6, y, 12.12, 0.52, { fontSize: 17, bold: true })
    y += 0.62
  }
  if (data.puzzle) text(slide, data.puzzle.join('\n'), 0.65, y, 5.5, 4.95, { fontFace: 'Courier New', fontSize: 19 })
  const x0 = data.puzzle ? 6.45 : 0.62
  const width = data.puzzle ? 6.27 : 12.09
  const columns = data.wide ? 1 : 3
  const showLabels = data.answer || data.showLabels
  const tileWidth = width / columns
  const height = (6.85 - y) / Math.ceil(data.pictures.length / columns)
  data.pictures.forEach(({ cards, caption }, i) => {
    const x = x0 + (i % columns) * tileWidth
    const top = y + Math.floor(i / columns) * height
    rectangle(ppt, slide, x, top, tileWidth - 0.08, height - 0.08, 'FFFFFF')
    if (data.activity === 'match' || data.activity === 'listen' || data.activity === 'label') {
      text(slide, String(i + 1), x + 0.11, top + 0.08, 0.28, 0.26, { fontSize: 11, bold: true })
    }
    const pictureWidth = (tileWidth - 0.22) / cards.length
    const imageHeight = height - 0.37 - (caption ? 0.3 : 0) - (showLabels ? 0.3 : 0)
    cards.forEach((card, j) => {
      const left = x + 0.09 + j * pictureWidth
      placePicture(slide, images.get(card.image?.url), left, top + 0.08, pictureWidth, Math.max(0.2, imageHeight))
      if (showLabels) {
        const [target, english] = pictureLabels(card, data.labelMode)
        if (target) text(slide, target, left, top + imageHeight + 0.1, pictureWidth, 0.23, { bold: true, fontSize: 14, align: 'center' })
        if (english) text(slide, english, left, top + imageHeight + (target ? 0.32 : 0.1), pictureWidth, 0.18, { fontSize: target ? 10 : 14, align: 'center' })
      }
    })
    if (caption) text(slide, caption, x + 0.1, top + height - 0.35, tileWidth - 0.28, 0.25, { fontSize: 16, align: 'center' })
  })
  if (data.script?.length) slide.addNotes('Teacher script — read aloud in ' + languageName(frame.lang, frame.langName) + '.\n\n' + data.script.join('\n'))
}

function renderCredits(slide, cards, images) {
  const used = cards.filter(card => images.has(card.image.url))
  let y = 1.52
  if (used.some(card => card.image.providerKey === 'arasaac')) {
    text(slide, arasaacCredit, 0.62, y, 12, 0.35, { fontSize: 15, bold: true })
    y += 0.45
  }
  const rows = Math.min(20, Math.max(1, used.length))
  const columns = Math.max(1, Math.ceil(used.length / rows))
  const h = Math.min(0.43, (6.95 - y) / rows)
  const w = 12 / columns
  used.forEach(({ target, english, image }, i) => {
    const link = image.sourceUrl ? { hyperlink: { url: image.sourceUrl } } : {}
    const label = [target || english, image.provider, image.author, image.license].filter(Boolean).join(' · ')
    text(slide, label, 0.62 + Math.floor(i / rows) * w, y + (i % rows) * h, w - 0.14, h, { fontSize: columns > 1 ? 11 : 14, ...link })
  })
  if (!used.length) text(slide, 'No pictures could be embedded.', 0.62, y, 12, 0.4, { fontSize: 16 })
}

export async function fetchImageAsBase64(url) {
  const isUpload = url.startsWith('data:')
  const sources = isUpload ? [url] : [url, '/api/images/file?url=' + encodeURIComponent(url)]
  for (const source of sources) {
    try {
      const response = await fetch(source, { mode: 'cors', signal: AbortSignal.timeout(6500) })
      if (!response.ok) continue
      const blob = await response.blob()
      if (isUpload) {
        const bitmap = await createImageBitmap(blob)
        const { width, height } = bitmap
        bitmap.close()
        return { data: url, width, height }
      }
      return await resizeImage(blob, 800)
    } catch { /* Try the same-origin fallback. */ }
  }
  return null
}

async function loadImages(cards) {
  const urls = [...new Set(cards.map(card => card.image.url))]
  const images = new Map()
  let next = 0
  await Promise.all(Array.from({ length: Math.min(3, urls.length) }, async () => {
    while (next < urls.length) {
      const url = urls[next++]
      const result = await fetchImageAsBase64(url)
      if (result) images.set(url, result)
    }
  }))
  return { images, missed: urls.length - images.size }
}

export async function createPowerPoint(frame, slides, options = {}, load = loadImages) {
  const credits = slides.find(slide => slide.id === 'credits')?.credits ?? []
  const { images, missed } = options.images ? await load(credits) : { images: new Map(), missed: 0 }
  const worksheet = options.format === 'worksheet'
  const ppt = new pptxgen()
  ppt.defineLayout({ name: 'Classroom', width: worksheet ? 8.27 : W, height: worksheet ? 11.69 : H })
  ppt.layout = 'Classroom'
  ppt.title = frame.name
  ppt.author = 'Writing Frame Maker'
  ppt.subject = languageName(frame.lang, frame.langName) + ' sentence builder and classroom activities'
  ppt.lang = frame.lang

  slides.forEach((data, i) => {
    const slide = ppt.addSlide()
    if (worksheet) worksheets.add(slide)
    chrome(ppt, slide, data, frame.name, i + 1)
    if (data.page) renderFrame(ppt, slide, options.images ? { ...data, labelMode: options.labelMode } : data, frame, images)
    else if (data.pictures) renderPictures(ppt, slide, data, images, frame)
    else if (data.credits) renderCredits(slide, data.credits, images)
    else renderActivity(ppt, slide, data, frame)
  })
  return { ppt, missed }
}

export async function exportPowerPoint(frame, slides, options = {}) {
  const { ppt, missed } = await createPowerPoint(frame, slides, options)
  const name = frame.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').slice(0, 80) || 'writing-frame'
  const format = options.format === 'worksheet' ? 'Worksheet' : 'Slides'
  await ppt.writeFile({ fileName: [name, frame.lang, options.images ? 'with-images' : 'text-only', format].join('-') + '.pptx' })
  return missed
}
