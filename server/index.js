import express from 'express'
import compression from 'compression'
import cors from 'cors'
import morgan from 'morgan'
import jwt from 'jsonwebtoken'
import { nanoid } from 'nanoid'
import { initAttemptsStore } from './attemptsStore.js'
import { initProgressStore, getProgress as psGetProgress, updateProgress as psUpdateProgress } from './progressStore.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerProgressRoutes } from './routes/progress.js'
import { registerAttemptsRoutes } from './routes/attempts.js'
import { registerCertificateRoutes } from './certificate.js'
import { PORT, TRUST_PROXY, JWT_SECRET, TOTAL_TASKS, ALLOWED_DOMAINS, ALLOWED_ORIGINS, NODE_ENV, logStartup } from './config.js'
import { QUESTION_KEYS } from './questions.js'
import { getPrisma } from './prismaClient.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', TRUST_PROXY)
if (NODE_ENV === 'production' && !TRUST_PROXY) {
  console.warn('[config] TRUST_PROXY is not set. Behind a reverse proxy set it to 1, or all visitors share one login rate limit')
}
app.set('etag', false)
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

// Initialize Prisma client and module-level stores (legacy init contract kept for compatibility)
const prisma = getPrisma()
await initAttemptsStore()
await initProgressStore()

// A refused origin simply gets no CORS headers, so the browser blocks the response.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
app.use(cors({
  origin: (origin, cb) => cb(null, !origin
    || ALLOWED_ORIGINS.includes(origin)
    || (NODE_ENV !== 'production' && LOCAL_ORIGIN.test(origin))),
  credentials: false,
}))
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
    res.setHeader('Pragma', 'no-cache')
    res.removeHeader('Last-Modified')
  }
  next()
})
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
// Drawing starts at x, or is centred on centerX. Auto-fit will shrink font if text exceeds maxWidth.
// To fine tune: change x/y or maxWidth; no fractions/dx math needed.
// authMiddleware stays local; certificate helpers moved to certificate.js
function authMiddleware(req, res, next) {
  try {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    const token = m[1]
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
    req.user = { id: payload.id, email: payload.email }
    next()
  } catch {
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

// Register modularized route groups
registerAuthRoutes(app, { JWT_SECRET, allowedDomains, authMiddleware })
registerProgressRoutes(app, { authMiddleware, getProgress: psGetProgress, updateProgress: psUpdateProgress, TOTAL_TASKS })

// Basic health endpoints (non-prefixed + /api for backwards compatibility)
app.get('/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() })
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() })
})

// Register certificate routes from external module
registerCertificateRoutes(app, { authMiddleware, prisma, TOTAL_TASKS, getProgress: psGetProgress })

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
  if (res.headersSent) return
  // body-parser errors carry a 4xx status; do not log the request body with them
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'Bad Request' })
  console.error('[ERROR]', err)
  res.status(500).json({ error: 'Internal Server Error' })
})


// Behind a proxy the port must not be reachable directly: a direct caller could
// send any X-Forwarded-For and it would be believed.
const HOST = process.env.HOST || (TRUST_PROXY ? '127.0.0.1' : '0.0.0.0')

app.listen(PORT, HOST, () => {
  logStartup({ questionBanks: Object.keys(QUESTION_KEYS).length, host: HOST })
  console.log(`API listening on http://${HOST}:${PORT}`)
})
