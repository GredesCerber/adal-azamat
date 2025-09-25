import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import PDFDocument from 'pdfkit'
import { PDFDocument as PDFLibDocument, StandardFonts, rgb } from 'pdf-lib'
import pdfLibFontkit from '@pdf-lib/fontkit'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { nanoid } from 'nanoid'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const PORT = process.env.PORT || 4000
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me'
const TOTAL_TASKS = 5

// Storage
const __dirname = path.dirname(fileURLToPath(import.meta.url))
// LowDB JSON storage
const dataDir = path.join(__dirname, 'data')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
const dbFile = path.join(dataDir, 'db.json')
const adapter = new JSONFile(dbFile)
const db = new Low(adapter, { users: [], progress: {} })
await db.read()
db.data ||= { users: [], progress: {} }
await db.write()

app.use(cors({ origin: true, credentials: false }))
app.use(express.json())
app.use(morgan('dev'))

const allowedDomains = ['gmail.com', 'mail.ru']

function publicUser(u) {
  const { id, email, fullName, firstName, lastName, patronymic } = u
  return { id, email, fullName, firstName, lastName, patronymic }
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.user = payload
    next()
  } catch {
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

// Build a safe Content-Disposition header with ASCII filename and RFC 5987 utf-8 filename*
function setAttachmentHeaders(res, suggestedBaseName) {
  // Ensure we only put ASCII in filename= to satisfy Node's header validation
  const ascii = String(suggestedBaseName || 'adalazamat')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '') // strip non-ASCII
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'adalazamat'

  const utf8 = String(suggestedBaseName || 'adalazamat')
  const fileNameAscii = `${ascii}.pdf`
  // Keep header ASCII-only and unquoted to satisfy Node's validation
  const dispo = `attachment; filename=${fileNameAscii}`
  res.setHeader('Content-Disposition', dispo)
}

// Shared helpers for template-based PDF generation
function findFirstExisting(paths) {
  for (const p of paths) {
    try { if (p && fs.existsSync(p)) return p } catch {}
  }
  return null
}

function getCyrillicFontPath() {
  return findFirstExisting([
    process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arial.ttf' : null,
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
    '/Library/Fonts/Arial Unicode.ttf',
  ])
}

function getTemplatePath() {
  const p = path.join(__dirname, 'templates', 'certificate_template.pdf')
  return fs.existsSync(p) ? p : null
}

async function tryGenerateFromTemplate({ fullName, email, statusLine, isTemp }) {
  const templatePath = getTemplatePath()
  if (!templatePath) return null
  const pdfBytes = fs.readFileSync(templatePath)
  const pdfDoc = await PDFLibDocument.load(pdfBytes)
  // Enable embedding of custom TTF fonts (required by pdf-lib)
  try { pdfDoc.registerFontkit(pdfLibFontkit) } catch {}
  const pages = pdfDoc.getPages()
  const page = pages[0]

  let font
  const fontPath = getCyrillicFontPath()
  if (fontPath) {
    const fontBytes = fs.readFileSync(fontPath)
    font = await pdfDoc.embedFont(fontBytes, { subset: true })
  } else {
    // Fallback (no Cyrillic) – better than failing
    font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  }

  const { width, height } = page.getSize()

  // Fit text to a maximum width fraction and draw centered
  function drawCenteredFit(text, y, preferredSize, minSize = 12, maxWidthFrac = 0.8) {
    const maxWidth = width * maxWidthFrac
    let size = preferredSize
    while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) size -= 1
    const textWidth = font.widthOfTextAtSize(text, size)
    const x = (width - textWidth) / 2
    page.drawText(text, { x, y, size, font, color: rgb(0.13, 0.13, 0.13) })
    return size
  }

  // Draw centered within a right-side content column (fits this template layout better)
  function drawColumnCenteredFit(text, y, preferredSize, minSize, colLeft, colWidth, maxFrac = 0.96) {
    const maxWidth = colWidth * maxFrac
    let size = preferredSize
    while (size > minSize && font.widthOfTextAtSize(text, size) > maxWidth) size -= 1
    const textWidth = font.widthOfTextAtSize(text, size)
    const x = colLeft + (colWidth - textWidth) / 2
    page.drawText(text, { x, y, size, font, color: rgb(0.13, 0.13, 0.13) })
    return size
  }

  // Relative vertical placement so it looks good in portrait or landscape
  // Tuned for the current template (White Green Elegant Certificate Of Appreciation.pdf)
  // PDF coordinates origin is bottom-left. Smaller fraction -> lower on page.
  // Slightly nudged up to sit closer to the headings and away from the gold rule.
  const yName = Math.round(height * 0.498)
  const yStatus = Math.round(height * 0.432)

  // Right column boundaries (over the white area), tuned for this template
  // Shifted a touch further right and narrowed for better centering inside the white column.
  const colLeft = Math.round(width * 0.595)
  const colWidth = Math.round(width * 0.34)

  // Clean, certificate-like lines (no labels for name, and no email here — email goes in bottom box)
  drawColumnCenteredFit(fullName, yName, 24, 16, colLeft, colWidth, 0.98)
  if (statusLine) drawColumnCenteredFit(statusLine, yStatus, 12, 10, colLeft, colWidth, 0.98)

  const date = new Date().toLocaleDateString()
  // Place the date centered above the left-bottom line labeled "Дата" on the template
  const bottomY = Math.round(height * 0.175)
  const bottomLeftCol = {
    left: Math.round(width * 0.395),
    width: Math.round(width * 0.15),
  }
  drawColumnCenteredFit(date, bottomY, 12, 10, bottomLeftCol.left, bottomLeftCol.width, 0.95)

  // Also place the email in the bottom-right box labeled "EMAIL"
  if (email) {
    const bottomRightCol = {
      left: Math.round(width * 0.605),
      width: Math.round(width * 0.19),
    }
    drawColumnCenteredFit(email, bottomY, 11, 9, bottomRightCol.left, bottomRightCol.width, 0.95)
  }

  return await pdfDoc.save()
}

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.post('/api/auth/register', async (req, res) => {
  try {
    let { email, password, firstName = '', lastName = '', patronymic = '' } = req.body || {}
    if (!email || !password || !firstName || !lastName) return res.status(400).json({ error: 'Missing fields' })
    email = String(email).trim().toLowerCase()
    const parts = email.split('@')
    if (parts.length !== 2 || !allowedDomains.includes(parts[1])) return res.status(400).json({ error: 'Email domain must be gmail.com or mail.ru' })
  await db.read()
  const exists = db.data.users.find((u) => u.email === email)
  if (exists) return res.status(409).json({ error: 'User already exists' })
    const salt = await bcrypt.genSalt(10)
    const hash = await bcrypt.hash(password, salt)
    const fullName = [lastName, firstName, patronymic].filter(Boolean).join(' ').trim()
  const user = { id: nanoid(), email, firstName, lastName, patronymic, fullName, hash }
  db.data.users.push(user)
  await db.write()
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
  res.json({ token, user: publicUser(user) })
  } catch (e) {
    res.status(500).json({ error: 'Server error' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    let { email, password } = req.body || {}
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' })
    email = String(email).trim().toLowerCase()
  await db.read()
  const user = db.data.users.find((u) => u.email === email)
    if (!user) return res.status(404).json({ error: 'User not found' })
    const ok = await bcrypt.compare(password, user.hash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user: publicUser(user) })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

app.get('/api/me', authMiddleware, async (req, res) => {
  await db.read()
  const user = db.data.users.find((u) => u.id === req.user.id)
  if (!user) return res.status(404).json({ error: 'Not found' })
  res.json({ user: publicUser(user) })
})

app.get('/api/progress', authMiddleware, async (req, res) => {
  await db.read()
  const email = req.user.email
  const progress = db.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
  res.json(progress)
})

app.post('/api/progress', authMiddleware, async (req, res) => {
  await db.read()
  const email = req.user.email
  const { completedTaskIds = [], lastPath = '/' } = req.body || {}
  const prev = db.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
  const merged = Array.from(new Set([...(prev.completedTaskIds || []), ...(completedTaskIds || [])]))
  db.data.progress[email] = { completedTaskIds: merged, lastPath: lastPath || prev.lastPath || '/' }
  await db.write()
  res.json({ ok: true })
})

app.get('/api/certificate', authMiddleware, async (req, res) => {
  try {
    await db.read()
    const email = req.user.email
    const user = db.data.users.find((u) => u.email === email)
    const progress = db.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
    const completedCount = (progress.completedTaskIds || []).length
    if (completedCount < TOTAL_TASKS) return res.status(400).json({ error: 'Not completed' })

  // Prefer template-based generation if a PDF template is provided
  const templateBytes = await tryGenerateFromTemplate({
    fullName: user.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName,
    email,
    statusLine: `Все задания выполнены (${completedCount}/${TOTAL_TASKS}).`,
    isTemp: false,
  })
  if (templateBytes) {
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
    const base = `certificate_${(user.fullName || user.email || 'adalazamat')}`
    setAttachmentHeaders(res, base)
    return res.end(Buffer.from(templateBytes))
  }

  // Fallback to drawn PDF (no template)
  const doc = new PDFDocument({ size: 'A4', margin: 36 })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
  const base = `certificate_${(user.fullName || user.email || 'adalazamat')}`
  setAttachmentHeaders(res, base)

  doc.pipe(res)
  // Try to use a system font with Cyrillic glyphs; fall back to core fonts
  const fontRegular = findFirstExisting([
    process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arial.ttf' : null,
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
    '/Library/Fonts/Arial Unicode.ttf',
  ])
  const fontBold = findFirstExisting([
    process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arialbd.ttf' : null,
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ])

  // Register fonts if available
  if (fontRegular) try { doc.registerFont('Regular', fontRegular) } catch {}
  if (fontBold) try { doc.registerFont('Bold', fontBold) } catch {}

  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF8F0')
  doc.fillColor('#222').fontSize(28)
  if (doc._fontFamilies?.Bold) doc.font('Bold'); else doc.font('Helvetica-Bold')
  doc.text('СЕРТИФИКАТ', { align: 'center', paragraphGap: 8 })
  doc.moveDown(0.3)
  if (doc._fontFamilies?.Regular) doc.font('Regular'); else doc.font('Helvetica')
  doc.fontSize(16).text('о прохождении онлайн-курса «Адал азамат»', { align: 'center' })
  doc.moveDown(1)
  if (doc._fontFamilies?.Regular) doc.font('Regular'); else doc.font('Helvetica')
  doc.fontSize(18).text(`ФИО: ${user.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}`, { align: 'center' })
  doc.fontSize(12).moveDown(0.2).text(`Email: ${email}`, { align: 'center' })
  doc.moveDown(0.5).text(`Все задания выполнены (${completedCount}/${TOTAL_TASKS}).`, { align: 'center' })
  doc.moveDown(5)
  const date = new Date().toLocaleDateString()
  doc.fontSize(10).text(`Дата: ${date}`, 36, doc.page.height - 60)
  doc.text('AdalAzamat', doc.page.width - 36, doc.page.height - 60, { align: 'right' })
    doc.end()
  } catch (e) {
    console.error('Certificate generation error:', e)
    if (!res.headersSent) res.status(500).json({ error: `Certificate generation failed: ${e?.message || e}` })
  }
})

// Temporary certificate (no completion requirement)
app.get('/api/certificate/temp', authMiddleware, async (req, res) => {
  try {
    await db.read()
    const email = req.user.email
    const user = db.data.users.find((u) => u.email === email)

  // Prefer template generation when available
  const templateBytes = await tryGenerateFromTemplate({
    fullName: user.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName,
    email,
    statusLine: 'Сгенерирован без проверки выполнения заданий (временный).',
    isTemp: true,
  })
  if (templateBytes) {
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
    const base = `certificate_temp_${(user.fullName || user.email || 'adalazamat')}`
    setAttachmentHeaders(res, base)
    return res.end(Buffer.from(templateBytes))
  }

  const doc = new PDFDocument({ size: 'A4', margin: 36 })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
  const base = `certificate_temp_${(user.fullName || user.email || 'adalazamat')}`
  setAttachmentHeaders(res, base)

  doc.pipe(res)

    const fontRegular = findFirstExisting([
      process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arial.ttf' : null,
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
      '/Library/Fonts/Arial Unicode.ttf',
    ])
    const fontBold = findFirstExisting([
      process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arialbd.ttf' : null,
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    ])

  if (fontRegular) try { doc.registerFont('Regular', fontRegular) } catch {}
  if (fontBold) try { doc.registerFont('Bold', fontBold) } catch {}

  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF8F0')
  doc.fillColor('#222').fontSize(28)
  if (doc._fontFamilies?.Bold) doc.font('Bold'); else doc.font('Helvetica-Bold')
    doc.text('СЕРТИФИКАТ (ВРЕМЕННЫЙ)', { align: 'center', paragraphGap: 8 })

  if (doc._fontFamilies?.Regular) doc.font('Regular'); else doc.font('Helvetica')
    doc.fontSize(16).text('о прохождении онлайн-курса «Адал азамат»', { align: 'center' })
    doc.moveDown(1)
  doc.fontSize(18).text(`ФИО: ${user.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}`, { align: 'center' })
  doc.fontSize(12).moveDown(0.2).text(`Email: ${email}`, { align: 'center' })
    doc.moveDown(0.5).text('Сгенерирован без проверки выполнения заданий (временный).', { align: 'center' })

    const date = new Date().toLocaleDateString()
    doc.fontSize(10).text(`Дата: ${date}`, 36, doc.page.height - 60)
    doc.text('AdalAzamat', doc.page.width - 36, doc.page.height - 60, { align: 'right' })
    doc.end()
  } catch (e) {
    console.error('Temp certificate generation error:', e)
    if (!res.headersSent) res.status(500).json({ error: `Certificate generation failed: ${e?.message || e}` })
  }
})

// Public temporary certificate (no auth) — accepts JSON { fullName, email }
app.post('/api/certificate/temp-public', async (req, res) => {
  try {
    const { fullName = '', email = '' } = req.body || {}
    const name = String(fullName || '').trim() || 'Участник'
    const mail = String(email || '').trim() || 'user@example.com'

  // Prefer template generation when available
  const templateBytes = await tryGenerateFromTemplate({
    fullName: name,
    email: mail,
    statusLine: 'Сгенерирован без проверки выполнения заданий (временный).',
    isTemp: true,
  })
  if (templateBytes) {
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
    const base = `certificate_temp_${name || 'adalazamat'}`
    setAttachmentHeaders(res, base)
    return res.end(Buffer.from(templateBytes))
  }

  const doc = new PDFDocument({ size: 'A4', margin: 36 })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Cache-Control', 'no-store')
  const base = `certificate_temp_${name || 'adalazamat'}`
  setAttachmentHeaders(res, base)

  doc.pipe(res)

    const fontRegular = findFirstExisting([
      process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arial.ttf' : null,
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
      '/Library/Fonts/Arial Unicode.ttf',
    ])
    const fontBold = findFirstExisting([
      process.platform === 'win32' ? 'C:\\Windows\\Fonts\\arialbd.ttf' : null,
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    ])

  if (fontRegular) try { doc.registerFont('Regular', fontRegular) } catch {}
  if (fontBold) try { doc.registerFont('Bold', fontBold) } catch {}

  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF8F0')
  doc.fillColor('#222').fontSize(28)
  if (doc._fontFamilies?.Bold) doc.font('Bold'); else doc.font('Helvetica-Bold')
    doc.text('СЕРТИФИКАТ (ВРЕМЕННЫЙ)', { align: 'center', paragraphGap: 8 })
  if (doc._fontFamilies?.Regular) doc.font('Regular'); else doc.font('Helvetica')
    doc.fontSize(16).text('о прохождении онлайн-курса «Адал азамат»', { align: 'center' })
    doc.moveDown(1)
    doc.fontSize(18).text(`ФИО: ${name}`, { align: 'center' })
    doc.fontSize(12).moveDown(0.2).text(`Email: ${mail}`, { align: 'center' })
    doc.moveDown(0.5).text('Сгенерирован без проверки выполнения заданий (временный).', { align: 'center' })

    const date = new Date().toLocaleDateString()
    doc.fontSize(10).text(`Дата: ${date}`, 36, doc.page.height - 60)
    doc.text('AdalAzamat', doc.page.width - 36, doc.page.height - 60, { align: 'right' })
    doc.end()
  } catch (e) {
    console.error('Temp public certificate generation error:', e)
    if (!res.headersSent) res.status(500).json({ error: `Certificate generation failed: ${e?.message || e}` })
  }
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
