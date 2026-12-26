// Turns files and photos into text. Everything here runs on the person's own device.
export const ACCEPT = '.pdf,.docx,.txt,image/*'

const MAX_BYTES = 25 * 1024 * 1024
const MAX_SCAN_PAGES = 15
const LONG_SIDE = 2400 // enough for small print, and inside the iPhone's canvas limit

export const isPhoto = (file) => file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)

let reader
function photoReader() {
  reader ??= (async () => {
    const { createWorker, PSM } = await import('tesseract.js')
    const worker = await createWorker('eng', 1, { workerPath: '/vendor/ocr/worker.min.js', corePath: '/vendor/ocr', langPath: '/vendor/ocr', workerBlobURL: false })
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
    return worker
  })()
  reader.catch(() => { reader = undefined }) // so a dropped connection can be retried
  return reader
}

async function readCanvas(canvas) {
  const { data } = await (await photoReader()).recognize(canvas)
  return data.confidence >= 50 ? data.text.trim() : ''
}

function draw(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  return { canvas, context }
}

export async function readPhoto(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new Error('Skim can’t open that picture. Try a JPG or PNG.') })
    const scale = Math.min(1, LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const { canvas, context } = draw(img.naturalWidth * scale, img.naturalHeight * scale)
    context.drawImage(img, 0, 0, canvas.width, canvas.height)
    const text = await readCanvas(canvas)
    canvas.width = canvas.height = 0 // iPhones are slow to free this memory on their own
    return text
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function readPdf(file, onProgress) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs'
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), wasmUrl: '/vendor/pdf-wasm/', standardFontDataUrl: '/vendor/pdf-fonts/' })
  try {
    const pdf = await task.promise
    const pages = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent()
      pages.push(items.map((i) => (i.str ?? '') + (i.hasEOL ? '\n' : '')).join(''))
    }
    const text = pages.join('\n\n')
    if (text.trim().length >= 200) return text

    // Next to no text: it's a scan, so read the pages as pictures.
    const count = Math.min(pdf.numPages, MAX_SCAN_PAGES)
    const read = []
    for (let n = 1; n <= count; n++) {
      onProgress?.(`Reading scanned page ${n} of ${count}…`)
      const page = await pdf.getPage(n)
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(size.width, size.height) })
      const { canvas, context } = draw(viewport.width, viewport.height)
      await page.render({ canvas, canvasContext: context, viewport }).promise
      read.push(await readCanvas(canvas))
      canvas.width = canvas.height = 0
    }
    if (pdf.numPages > count) read.push(`[Skim read the first ${count} of ${pdf.numPages} pages of this scan.]`)
    const scanned = read.join('\n\n')
    return scanned.length > text.length ? scanned : text
  } catch (err) {
    if (err?.name === 'PasswordException') throw new Error('That PDF is locked with a password. Save an unlocked copy and try again.')
    if (err?.name === 'InvalidPDFException') throw new Error('That PDF is damaged, so Skim can’t open it.')
    throw err
  } finally {
    await task.destroy()
  }
}

export async function readDocument(file, onProgress) {
  if (file.size > MAX_BYTES) throw new Error('That file is over 25 MB, which is too big for Skim.')
  const name = file.name.toLowerCase()
  let text
  if (isPhoto(file)) {
    onProgress?.('Reading the photo…')
    text = await readPhoto(file)
  } else if (name.endsWith('.pdf')) text = await readPdf(file, onProgress)
  else if (name.endsWith('.docx')) {
    const mammoth = (await import('mammoth/mammoth.browser')).default
    text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value
  } else if (name.endsWith('.txt')) text = await file.text()
  else throw new Error('Skim can read PDF, Word (.docx), TXT and photos.')
  if (text.trim().length < 25) {
    throw new Error(isPhoto(file) ? 'Skim couldn’t read the words in that photo. Lay the page flat in good light and fill the frame with it.' : 'Skim couldn’t find any readable text in that file.')
  }
  return text
}
