import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import PDFDocument from 'pdfkit'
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
  await db.read()
  const email = req.user.email
  const user = db.data.users.find((u) => u.email === email)
  const progress = db.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
  const completedCount = (progress.completedTaskIds || []).length
  if (completedCount < TOTAL_TASKS) return res.status(400).json({ error: 'Not completed' })

  const doc = new PDFDocument({ size: 'A4', margin: 36 })
  res.setHeader('Content-Type', 'application/pdf')
  const safe = (user.fullName || user.email).replace(/[^a-zA-Z0-9-_а-яА-ЯёЁ\s]/g, '').trim().replace(/\s+/g, '_')
  res.setHeader('Content-Disposition', `attachment; filename="certificate_${safe || 'adalazamat'}.pdf"`)

  doc.pipe(res)
  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF8F0')
  doc.fillColor('#222').fontSize(28).font('Helvetica-Bold').text('СЕРТИФИКАТ', { align: 'center', paragraphGap: 8 })
  doc.moveDown(0.3).font('Helvetica').fontSize(16).text('о прохождении онлайн-курса «Адал азамат»', { align: 'center' })
  doc.moveDown(1)
  doc.fontSize(18).text(`ФИО: ${user.lastName ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ') : user.fullName}`, { align: 'center' })
  doc.fontSize(12).moveDown(0.2).text(`Email: ${email}`, { align: 'center' })
  doc.moveDown(0.5).text(`Все задания выполнены (${completedCount}/${TOTAL_TASKS}).`, { align: 'center' })
  doc.moveDown(5)
  const date = new Date().toLocaleDateString()
  doc.fontSize(10).text(`Дата: ${date}`, 36, doc.page.height - 60)
  doc.text('AdalAzamat', doc.page.width - 36, doc.page.height - 60, { align: 'right' })
  doc.end()
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
