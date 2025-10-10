import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { registerAuthRoutes } from '../routes/auth.js'
import { registerAttemptsRoutes } from '../routes/attempts.js'
import { registerProgressRoutes } from '../routes/progress.js'
import { initAttemptsStore, addAttempt } from '../attemptsStore.js'
import { initProgressStore, updateProgress, getProgress } from '../progressStore.js'
import { QUESTION_KEYS } from '../questions.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

// Minimal rateLimit bypass: tests rely on direct logic, not on limiter side-effects.

async function buildApp() {
  const app = express()
  app.use(express.json())
  const secret = 'stats-secret'

  function authMiddleware(req, res, next) {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
    next()
  }

  registerAuthRoutes(app, { JWT_SECRET: secret, allowedDomains: [], authMiddleware })
  registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress })
  registerAttemptsRoutes(app, { authMiddleware })

  return { app, secret }
}

describe('GET /api/tests/stats', () => {
  let app, secret, email, token, valueKey, prisma
  beforeAll(async () => {
    prisma = await useTestDatabase('tests-stats')
    await initAttemptsStore()
    await initProgressStore()
    const built = await buildApp()
    app = built.app
    secret = built.secret
    email = 'user@example.com'
    valueKey = Object.keys(QUESTION_KEYS)[0]
    token = jwt.sign({ id: 'u1', email }, secret, { expiresIn: '1h' })
  })

  afterAll(async () => {
    await disconnectTestDatabase()
  })

  beforeEach(async () => {
    await resetData(prisma)
    await prisma.user.create({ data: { id: 'u1', email, hash: 'hash' } })
    const answers = QUESTION_KEYS[valueKey]
    await addAttempt(email, valueKey, answers)
    await addAttempt(email, valueKey, answers)
  })

  it('returns aggregated stats with bestPercent and lastPercent', async () => {
    const res = await request(app)
      .get('/api/tests/stats')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.stats)).toBe(true)
    const entry = res.body.stats.find(s => s.valueKey === valueKey)
    expect(entry).toBeTruthy()
    expect(entry.attempts).toBe(2)
    expect(typeof entry.bestPercent).toBe('number')
    expect(typeof entry.lastPercent).toBe('number')
  })

  it('401 without token', async () => {
    const res = await request(app).get('/api/tests/stats')
    expect(res.status).toBe(401)
  })
})
