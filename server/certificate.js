import fs from 'node:fs'
import path from 'node:path'
import { PDFDocument as PDFLibDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import pdfLibFontkit from '@pdf-lib/fontkit'
import { fileURLToPath } from 'node:url'
import { QUESTION_KEYS } from './questions.js'
import { getPrisma } from './prismaClient.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const CERT_COORDS = {
  name:   { x: 410, y: 260, size: 24, min: 16, maxWidth: 210 },
  status: { x: 410, y: 240, size: 12, min: 10, maxWidth: 210 },
  date:   { x: 390, y: 125, size: 12, min: 10, maxWidth: 100 },
  email:  { x: 610, y: 125, size: 11, min: 9,  maxWidth: 120 },
}

let templateErrorLogged = false

const FONT_PATHS = [
  'C:/Windows/Fonts/arial.ttf',
  'C:/Windows/Fonts/ARIAL.TTF',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
  path.join(__dirname, 'templates', 'DejaVuSans.ttf'),
]

// The preview uses the real template, so it says across the page that it is not one.
async function stampPreview(pdfBytes) {
  const doc = await PDFLibDocument.load(pdfBytes)
  doc.registerFontkit(pdfLibFontkit)
  const page = doc.getPages()[0]
  const { width, height } = page.getSize()
  let font = null
  let text = 'НЕ ДЕЙСТВИТЕЛЕН'
  const fontPath = FONT_PATHS.find((p) => fs.existsSync(p))
  if (fontPath) font = await doc.embedFont(fs.readFileSync(fontPath), { subset: true })
  if (!font) {
    // The built-in PDF fonts have no Cyrillic.
    font = await doc.embedFont(StandardFonts.HelveticaBold)
    text = 'PREVIEW - NOT VALID'
  }
  const diagonal = Math.hypot(width, height)
  const size = (diagonal * 0.6) / font.widthOfTextAtSize(text, 1)
  const half = (diagonal * 0.6) / 2
  const offset = half / Math.SQRT2
  page.drawText(text, {
    x: width / 2 - offset, y: height / 2 - offset, size, font,
    rotate: degrees(45), color: rgb(0.8, 0.1, 0.1), opacity: 0.35,
  })
  return doc.save()
}

function setAttachmentHeaders(res, baseName) {
  let ascii = (baseName || 'certificate').toString().normalize('NFKD')
    .replace(/[^\w\-\s.]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 64) || 'certificate'
  if (!ascii.toLowerCase().endsWith('.pdf')) ascii += '.pdf'
  res.setHeader('Content-Disposition', `attachment; filename="${ascii}"`)
}

async function tryGenerateFromTemplate({ fullName, email, statusLine }) {
  try {
    const templatePath = path.join(__dirname, 'templates', 'certificate_template.pdf')
    if (!fs.existsSync(templatePath)) return null
    const pdfBytes = fs.readFileSync(templatePath)
    const pdfDoc = await PDFLibDocument.load(pdfBytes)
    pdfDoc.registerFontkit(pdfLibFontkit)

    let fontBytes = null
    for (const p of FONT_PATHS) {
      try {
        if (fs.existsSync(p)) { fontBytes = fs.readFileSync(p); break }
      } catch {
        // Ignore font read errors – we fall back to default font embedding.
      }
    }
    const pages = pdfDoc.getPages()
    const page = pages[0]
    const font = fontBytes ? await pdfDoc.embedFont(fontBytes, { subset: true }) : null

    function drawAuto({ text, cfg }) {
      if (!text) return
      const { x, y, size, min, maxWidth } = cfg
      let fontSize = size
      const measure = (s) => font ? font.widthOfTextAtSize(s, fontSize) : 0
      while (maxWidth && font && measure(text) > maxWidth && fontSize > (min || 8)) fontSize -= 0.5
      page.drawText(text, { x, y, size: fontSize, font: font || undefined })
    }
    const dateStr = new Date().toLocaleDateString('ru-RU')
    drawAuto({ text: fullName, cfg: CERT_COORDS.name })
    drawAuto({ text: statusLine, cfg: CERT_COORDS.status })
    drawAuto({ text: dateStr, cfg: CERT_COORDS.date })
    drawAuto({ text: email, cfg: CERT_COORDS.email })
    return await pdfDoc.save()
  } catch (e) {
    if (!templateErrorLogged) {
      templateErrorLogged = true
      console.warn('Template generate error (using fallback PDF):', e?.message || e)
    }
    return null
  }
}

async function generateFallbackPdf({ fullName, email, statusLine }) {
  const doc = await PDFLibDocument.create()
  doc.registerFontkit(pdfLibFontkit)
  const page = doc.addPage([595, 842])
  let font = null
  for (const p of FONT_PATHS) {
    try {
      if (fs.existsSync(p)) {
        const bytes = fs.readFileSync(p); font = await doc.embedFont(bytes, { subset: true }); break
      }
    } catch {
      /* ignore */
    }
  }
  // Fallback sanitizer: replace non-ASCII if no font embedded
  const sanitize = (txt) => {
    if (font) return txt || ''
    return (txt || '').replace(/[^\x20-\x7E]/g, '?')
  }
  function safeDraw(text, x, y, size) {
    try {
      page.drawText(sanitize(text), { x, y, size, font: font || undefined })
    } catch {
      /* ignore draw errors */
    }
  }
  safeDraw('AdalAzamat Certificate', 50, 780, 20)
  safeDraw(fullName || email, 50, 740, 18)
  safeDraw(statusLine || 'Preview Certificate', 50, 710, 12)
  safeDraw(new Date().toLocaleDateString('ru-RU'), 50, 690, 12)
  return await doc.save()
}

// registerCertificateRoutes now prefers external progress accessor (getProgress) if provided
export function registerCertificateRoutes(app, { authMiddleware, prisma, TOTAL_TASKS, getProgress }) {
  const client = prisma || getPrisma()

  app.get('/api/certificate', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
      const user = await client.user.findUnique({ where: { email } })
      const progress = await (typeof getProgress === 'function' ? getProgress(email) : Promise.resolve({ completedTaskIds: [], lastPath: '/' }))
      const completedCount = (progress.completedTaskIds || []).length
      const passedTestKeys = Array.isArray(progress.passedTestKeys) ? progress.passedTestKeys : []
      const testKeys = Object.keys(QUESTION_KEYS)
      const passedTestsCount = passedTestKeys.length
      const allTasksDone = completedCount >= TOTAL_TASKS
      const allTestsPassed = passedTestsCount >= testKeys.length && testKeys.every(k => passedTestKeys.includes(k))
      if (!allTasksDone || !allTestsPassed) {
        const unmet = []
        if (!allTasksDone) unmet.push(`интерактивные задания (${completedCount}/${TOTAL_TASKS})`)
        if (!allTestsPassed) unmet.push(`тесты (${passedTestsCount}/${testKeys.length})`)
        return res.status(400).json({ error: `Необходимо завершить ${unmet.join(' и ')}.` })
      }
      const fullName = user?.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : (user?.fullName || email)
      const templateBytes = await tryGenerateFromTemplate({
        fullName,
        email,
        statusLine: `Все задания и тесты выполнены (задания ${completedCount}/${TOTAL_TASKS}, тесты ${passedTestsCount}/${testKeys.length}).`,
      })
      const bytes = templateBytes || await generateFallbackPdf({ fullName, email, statusLine: `Все задания и тесты выполнены (задания ${completedCount}/${TOTAL_TASKS}, тесты ${passedTestsCount}/${testKeys.length}).` })
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Cache-Control', 'no-store')
      setAttachmentHeaders(res, `certificate_${fullName || email}`)
      return res.end(Buffer.from(bytes))
    } catch (e) {
      console.error('Certificate generation error:', e)
      if (!res.headersSent) res.status(500).json({ error: 'Certificate generation failed' })
    }
  })

  app.get('/api/certificate/preview', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
      const user = await client.user.findUnique({ where: { email } })
      const fullName = user?.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : (user?.fullName || email)
      const templateBytes = await tryGenerateFromTemplate({
        fullName,
        email,
        statusLine: 'Предварительный сертификат (требуются все задания и тесты).',
      })
      const bytes = templateBytes || await generateFallbackPdf({ fullName, email, statusLine: 'Предварительный сертификат (требуются все задания и тесты).' })
      const stamped = await stampPreview(bytes)
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Cache-Control', 'no-store')
      setAttachmentHeaders(res, `certificate_preview_${fullName || email}`)
      return res.end(Buffer.from(stamped))
    } catch (e) {
      console.error('Preview certificate error:', e)
      if (!res.headersSent) res.status(500).json({ error: 'Preview generation failed' })
    }
  })
}
