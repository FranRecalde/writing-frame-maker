import pptxgen from 'pptxgenjs'
import { maskText } from './model.js'
import { sections } from './activities.js'

const ink = '22203A'
const muted = '58566C'
const fills = ['EBE8FF', 'DDF6E9', 'FFE8DE', 'FDF0C2', 'F7E5F2']
const accents = ['5339BE', '14604A', '9A3C32', '795808', '8E3F77']
const W = 40 / 3
const H = 7.5
const credit = 'Pictograms by Sergio Palao · ARASAAC · Government of Aragón · CC BY-NC-SA'

function text(slide, value, x, y, w, h, options = {}) {
  slide.addText(value, { x, y, w, h, fontFace: 'Aptos', fontSize: 18, color: ink, margin: 0, valign: 'mid',
    fit: 'shrink', breakLine: false, ...options })
}

function rectangle(ppt, slide, x, y, w, h, color) {
  slide.addShape(ppt.ShapeType.rect, { x, y, w, h, line: { color, transparency: 100 }, fill: { color } })
}

function chrome(ppt, slide, data, name, number) {
  const accent = data.answer ? '14604A' : '5339BE'
  slide.background = { color: 'F8F7FC' }
  rectangle(ppt, slide, 0, 0, W, 0.095, accent)
  text(slide, sections.find(section => section.id === data.id).title.toUpperCase(), 0.55, 0.24, 12.2, 0.28,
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
    text(slide, column.title || 'Untitled column', x + 0.1, y, colWidth - 0.28, 0.39,
      { bold: true, fontSize: 15, color: accents[color] })
  })
  y += 0.47
  let credited = false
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
        const side = Math.min(0.53, cardHeight - 0.11, cardWidth / 4)
        const scale = side / Math.max(image.width, image.height)
        const w = image.width * scale
        const h = image.height * scale
        slide.addImage({ data: image.data, x: x + 0.08 + (side - w) / 2, y: top + (cardHeight - h) / 2, w, h })
        inset += side + 0.04
        credited = true
      }
      const es = maskText(card.spanish, data.languages[0])
      const en = maskText(card.english, data.languages[1])
      const inside = cardHeight - 0.1
      const width = cardWidth - inset - 0.09
      if (es) text(slide, es, x + inset, top + 0.015, width, en ? inside * 0.51 : inside, { fontSize: 15, bold: true })
      if (en) text(slide, en, x + inset, top + 0.015 + (es ? inside * 0.51 : 0), width, es ? inside * 0.49 : inside,
        { fontSize: es ? 12 : 15, color: es ? muted : ink, bold: !es })
    }))
    y += size * cardHeight
  })
  if (credited) text(slide, credit, 6.15, 7.13, 6.05, 0.22, { align: 'right', fontSize: 9, color: muted,
    hyperlink: { url: 'https://arasaac.org/terms-of-use' } })
}

function renderActivity(ppt, slide, data) {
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
  if (data.script?.length) slide.addNotes('Teacher script — read aloud in Spanish.\n\n' + data.script.join('\n'))
}

async function loadImages(cards) {
  const urls = [...new Set(cards.map(card => card.image?.url).filter(Boolean))]
  const images = new Map()
  await Promise.all(urls.map(async url => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(6500) })
      if (!response.ok) return
      const blob = await response.blob()
      const bitmap = await createImageBitmap(blob)
      const { width, height } = bitmap
      bitmap.close()
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
      images.set(url, { data, width, height })
    } catch {
      // The card text remains usable when the remote image is unavailable.
    }
  }))
  return { images, missed: urls.length - images.size }
}

export async function exportPowerPoint(frame, slides, useImages) {
  const hasFrame = slides.some(slide => slide.page)
  const { images, missed } = useImages && hasFrame ? await loadImages(frame.cards) : { images: new Map(), missed: 0 }
  const ppt = new pptxgen()
  ppt.defineLayout({ name: 'Classroom16x9', width: W, height: H })
  ppt.layout = 'Classroom16x9'
  ppt.title = frame.name
  ppt.author = 'Writing Frame Maker'
  ppt.subject = 'Spanish sentence builder and classroom activities'
  ppt.lang = 'es-ES'
  slides.forEach((data, i) => {
    const slide = ppt.addSlide()
    chrome(ppt, slide, data, frame.name, i + 1)
    if (data.page) renderFrame(ppt, slide, data, frame, images)
    else renderActivity(ppt, slide, data)
  })
  const name = frame.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').slice(0, 80) || 'writing-frame'
  await ppt.writeFile({ fileName: name + '.pptx' })
  return missed
}
