import fs from 'node:fs/promises'
import path from 'node:path'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

const pdfPath = path.resolve('Адал азамат BIRTUTAS_TARBIE_RUS 19.06.2025 (2) (1).pdf')
const outPath = path.resolve('tmp/ru_pdf_text.txt')

async function extractText() {
  const data = await fs.readFile(pdfPath)
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(data) })
  const pdf = await loadingTask.promise
  let text = ''
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    const pageText = content.items.map((i) => ('str' in i ? i.str : i)).join(' ')
    text += `\n\n--- Page ${pageNum} ---\n\n` + pageText
  }
  await fs.writeFile(outPath, text, 'utf8')
  console.log('Saved text to', outPath)
}

extractText().catch((e) => {
  console.error(e)
  process.exit(1)
})
