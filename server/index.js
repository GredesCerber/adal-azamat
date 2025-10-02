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
// Quiz scoring (moved up so we can use in migration before routes)
import { scoreAttempt } from './questions.js'
import { initAttemptsStore, migrateFromMainDB, addAttempt, getAttempts, getAttempt, getAllAttempts } from './attemptsStore.js'
import { initProgressStore, migrateLegacyProgress, getProgress as psGetProgress, updateProgress as psUpdateProgress } from './progressStore.js'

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
const SCHEMA_VERSION = 1
const defaultData = { users: [], progress: {}, /* legacy stores moved out */ meta: { schemaVersion: SCHEMA_VERSION } }
// Merge existing data with defaults without losing previously stored keys (like testAttempts)
db.data = { ...defaultData, ...(db.data || {}) }
await db.write()
// Initialize separate stores & migrate
await initAttemptsStore(dataDir)
await initProgressStore(dataDir)
await migrateFromMainDB(db)
await migrateLegacyProgress(db)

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
  try {
    const email = req.user.email
    const progress = await psGetProgress(email)
    res.json(progress)
  } catch (e) {
    console.error('Get progress error', e)
    res.status(500).json({ error: 'Progress load failed' })
  }
})

app.post('/api/progress', authMiddleware, async (req, res) => {
  try {
    const email = req.user.email
    const { completedTaskIds = [], lastPath = '/' } = req.body || {}
    await psUpdateProgress(email, { completedTaskIds, lastPath })
    res.json({ ok: true })
  } catch (e) {
    console.error('Update progress error', e)
    res.status(500).json({ error: 'Progress save failed' })
  }
})

// Basic health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() })
})

// Register certificate routes from external module
import { registerCertificateRoutes } from './certificate.js'
registerCertificateRoutes(app, { authMiddleware, db, TOTAL_TASKS })

// --- Attempts APIs ---
app.post('/api/tests/attempts/:valueKey', authMiddleware, async (req, res) => {
  try {
    const { valueKey } = req.params
    const { answers } = req.body || {}
    if (!Array.isArray(answers)) return res.status(400).json({ error: 'answers[] required' })
    // basic sanitize: only numbers or null
    const sanitized = answers.map(a => (typeof a === 'number' && Number.isInteger(a) ? a : null))
    if (sanitized.some(a => a === null)) {
      return res.status(400).json({ error: 'All questions must be answered before submitting' })
    }
    const email = req.user.email
    const { attempt, attempts } = await addAttempt(email, valueKey, sanitized)
    console.log(`[TEST] Stored attempt #${attempt.id} for ${email} (${valueKey})`)
    res.json({ attempt, attempts })
  } catch (e) {
    console.error('Store attempt error', e)
    res.status(500).json({ error: 'Store attempt failed' })
  }
})

app.get('/api/tests/attempts/:valueKey', authMiddleware, async (req, res) => {
  const email = req.user.email
  const { valueKey } = req.params
  const attempts = await getAttempts(email, valueKey)
  res.json({ attempts })
})

app.get('/api/tests/attempts/:valueKey/:id', authMiddleware, async (req, res) => {
  const email = req.user.email
  const { valueKey, id } = req.params
  const attempt = await getAttempt(email, valueKey, id)
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' })
  res.json({ attempt })
})

// Get all attempts for current user (all valueKeys)
app.get('/api/tests/attempts', authMiddleware, async (req, res) => {
  const email = req.user.email
  const all = await getAllAttempts(email)
  res.json({ attempts: all })
})

// Debug raw structure now returns separate store snapshot
app.get('/api/tests/debug/raw', authMiddleware, async (req, res) => {
  const email = req.user.email
  const all = await getAllAttempts(email)
  res.json({ raw: all })
})


app.listen(PORT, '127.0.0.1', () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
