import fs from 'node:fs/promises'
import path from 'node:path'
import pdf from 'pdf-parse'

const pdfPath = path.resolve('Адал азамат BIRTUTAS_TARBIE_RUS 19.06.2025 (2) (1).pdf')
const outPath = path.resolve('tmp/ru_pdf_text.txt')

async function main() {
  const dataBuffer = await fs.readFile(pdfPath)
  const data = await pdf(dataBuffer)
  await fs.writeFile(outPath, data.text, 'utf8')
  console.log('Saved text to', outPath)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
