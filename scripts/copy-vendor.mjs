// Copies the document and photo readers into public/, so they run on the person's own device.
import { cpSync, mkdirSync, rmSync } from 'node:fs'

const to = 'public/vendor'
rmSync(to, { recursive: true, force: true })
mkdirSync(`${to}/ocr`, { recursive: true })
cpSync('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs', `${to}/pdf.worker.min.mjs`)
cpSync('node_modules/pdfjs-dist/wasm', `${to}/pdf-wasm`, { recursive: true })
cpSync('node_modules/pdfjs-dist/standard_fonts', `${to}/pdf-fonts`, { recursive: true })
cpSync('node_modules/tesseract.js/dist/worker.min.js', `${to}/ocr/worker.min.js`)
for (const kind of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) {
  cpSync(`node_modules/tesseract.js-core/tesseract-core-${kind}.wasm.js`, `${to}/ocr/tesseract-core-${kind}.wasm.js`)
}
cpSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', `${to}/ocr/eng.traineddata.gz`)
