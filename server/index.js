import 'dotenv/config'
import express from 'express'
import compression from 'compression'
import cors from 'cors'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
// PDF generation moved to separate module (see certificate.js)
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { nanoid } from 'nanoid'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
// Quiz scoring (moved up so we can use in migration before routes)
import { initAttemptsStore } from './attemptsStore.js'
import { initProgressStore, getProgress as psGetProgress, updateProgress as psUpdateProgress } from './progressStore.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerProgressRoutes } from './routes/progress.js'
import { registerAttemptsRoutes } from './routes/attempts.js'
import { PORT, JWT_SECRET, TOTAL_TASKS, ALLOWED_DOMAINS, ALLOWED_ORIGINS, NODE_ENV, logStartup } from './config.js'
import { QUESTION_KEYS } from './questions.js'

const app = express()
// Response compression (gzip by default) for JSON & text; PDF route will stream already compressed enough
app.use(compression({ filter: (req, res) => {
  // Skip if already encoded or small
  if (res.getHeader('Content-Encoding')) return false
  return compression.filter(req, res)
} }))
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
// Initialize separate stores (legacy migration removed)
await initAttemptsStore(dataDir)
await initProgressStore(dataDir)

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true) // non-browser or same origin
    if (!ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes(origin)) return cb(null, true)
    return cb(new Error('CORS blocked'))
  },
  credentials: false,
}))
app.use(express.json())
// Lightweight static caching headers for immutable assets (served by frontend server / reverse proxy in prod)
app.use((req, res, next) => {
  if (req.method === 'GET' && /\.(js|css|woff2?|ttf|otf|eot|png|jpe?g|gif|svg|webp)$/i.test(req.url)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  }
  next()
})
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
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err)
  if (res.headersSent) return
  res.status(500).json({ error: 'Internal Server Error' })
})


app.listen(PORT, '127.0.0.1', () => {
  logStartup({ questionBanks: Object.keys(QUESTION_KEYS).length })
  console.log(`API listening on http://127.0.0.1:${PORT}`)
})
