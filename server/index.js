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
import { initAttemptsStore, migrateFromMainDB } from './attemptsStore.js'
import { initProgressStore, migrateLegacyProgress, getProgress as psGetProgress, updateProgress as psUpdateProgress } from './progressStore.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerProgressRoutes } from './routes/progress.js'
import { registerAttemptsRoutes } from './routes/attempts.js'
import { PORT, JWT_SECRET, TOTAL_TASKS, ALLOWED_DOMAINS, ALLOWED_ORIGINS, logStartup } from './config.js'
import { QUESTION_KEYS } from './questions.js'

const app = express()
// Config centralized in config.js

// Attach a short request id for traceability before logging middleware
app.use((req, res, next) => {
  try {
    req.id = nanoid(8)
    res.setHeader('X-Request-ID', req.id)
  } catch { /* ignore */ }
  next()
})

// Add morgan token for request id
morgan.token('id', (req) => req.id || '-')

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
// Merge existing data with defaults
db.data = { ...defaultData, ...(db.data || {}) }
await db.write()
// Initialize separate stores & migrate
await initAttemptsStore(dataDir)
await initProgressStore(dataDir)
await migrateFromMainDB(db)
await migrateLegacyProgress(db)

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true) // non-browser or same origin
    if (!ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes(origin)) return cb(null, true)
    return cb(new Error('CORS blocked'))
  },
  credentials: false,
}))
app.use(express.json())
// Development concise logs; in production emit structured logs
if (NODE_ENV === 'production') {
  app.use(morgan('{"time": ":date[iso]", "id": ":id", "method": ":method", "url": ":url", "status": ":status", "len": ":res[content-length]", "dur": ":response-time"}'))
} else {
  app.use(morgan(':id :method :url :status :response-time ms'))
}

const allowedDomains = ALLOWED_DOMAINS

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

// Register modularized route groups
registerAuthRoutes(app, { db, JWT_SECRET, allowedDomains, authMiddleware })
registerProgressRoutes(app, { authMiddleware, getProgress: psGetProgress, updateProgress: psUpdateProgress })

// Basic health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() })
})

// Register certificate routes from external module
import { registerCertificateRoutes } from './certificate.js'
registerCertificateRoutes(app, { authMiddleware, db, TOTAL_TASKS, getProgress: psGetProgress })

registerAttemptsRoutes(app, { authMiddleware })

// Tests meta (value keys + question counts) - for frontend sync if needed
app.get('/api/tests/meta', (_req, res) => {
  const meta = Object.entries(QUESTION_KEYS).map(([key, answers]) => ({ key, total: answers.length }))
  res.json({ values: meta })
})

// 404 handler (after all routes)
app.use((req, res, next) => {
  if (res.headersSent) return next()
  res.status(404).json({ error: 'Not Found' })
})

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err)
  if (res.headersSent) return
  res.status(500).json({ error: 'Internal Server Error' })
})


app.listen(PORT, '127.0.0.1', () => {
  logStartup({ questionBanks: Object.keys(QUESTION_KEYS).length })
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
