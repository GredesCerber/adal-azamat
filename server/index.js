import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
// PDF generation moved to separate module (see certificate.js)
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

// === Certificate absolute coordinates (points) ===
// A4 page (portrait) ~ width 595pt, height 842pt. Adjust these x/y numbers directly.
// All drawing is left-aligned from x. Auto-fit will shrink font if text exceeds maxWidth.
// To fine tune: change x/y or maxWidth; no fractions/dx math needed.
// authMiddleware stays local; certificate helpers moved to certificate.js
function authMiddleware(req, res, next) {
  try {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    const token = m[1]
    const payload = jwt.verify(token, JWT_SECRET)
    req.user = { id: payload.id, email: payload.email }
    next()
  } catch {
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

function publicUser(u) {
  const { id, email, fullName, firstName, lastName, patronymic } = u
  return { id, email, fullName, firstName, lastName, patronymic }
}

// --- Auth/Register routes ---
app.post('/api/auth/register', async (req, res) => {
  try {
    let { email, password, fullName, firstName, lastName, patronymic } = req.body || {}
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' })
    email = String(email).trim().toLowerCase()
    const domain = email.split('@')[1]
    if (allowedDomains.length && !allowedDomains.includes(domain)) {
      return res.status(400).json({ error: 'Email domain not allowed' })
    }
    await db.read()
    if (db.data.users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'Email already registered' })
    }
    const id = nanoid()
    const hash = await bcrypt.hash(password, 10)
    const user = { id, email, hash, fullName, firstName, lastName, patronymic }
    db.data.users.push(user)
    await db.write()
    const token = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' })
    res.json({ token, user: publicUser(user) })
  } catch (e) {
    console.error('Register error', e)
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

// Basic health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() })
})

// Register certificate routes from external module
import { registerCertificateRoutes } from './certificate.js'
registerCertificateRoutes(app, { authMiddleware, db, TOTAL_TASKS })


app.listen(PORT, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
