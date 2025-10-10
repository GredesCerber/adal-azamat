import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import jwt from 'jsonwebtoken'
import { registerAttemptsRoutes } from '../routes/attempts.js'
import { initAttemptsStore } from '../attemptsStore.js'
import { QUESTION_KEYS } from '../questions.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

// Build a minimal app containing only what we need
function buildApp() {
  const app = express()
  app.use(express.json())
  const secret = 'test-secret'
  function authMiddleware(req, res, next) {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    try {
      const p = jwt.verify(m[1], secret)
      req.user = { email: p.email }
      next()
    } catch {
      return res.status(401).json({ error: 'Unauthorized' })
    }
  }
  registerAttemptsRoutes(app, { authMiddleware })
  return { app, secret }
}

async function issueToken(secret, email='user@example.com') {
  return jwt.sign({ email, id: 'u1' }, secret, { expiresIn: '1h' })
}

const valueKey = Object.keys(QUESTION_KEYS)[0]
const totalQuestions = QUESTION_KEYS[valueKey].length

describe('Attempts routes', () => {
  let serverApp, secret, prisma
  beforeAll(async () => {
    prisma = await useTestDatabase('attempts-routes')
    await initAttemptsStore()
    const built = buildApp()
    serverApp = built.app
    secret = built.secret
  })

  afterAll(async () => {
    await disconnectTestDatabase()
  })

  beforeEach(async () => {
    await resetData(prisma)
    await prisma.user.create({ data: { id: 'u1', email: 'user@example.com', hash: 'hash' } })
  })

  it('rejects unauthorized access', async () => {
    const res = await request(serverApp).get(`/api/tests/attempts/${valueKey}`)
    expect(res.status).toBe(401)
  })

  it('stores a valid attempt', async () => {
    const token = await issueToken(secret)
    const answers = QUESTION_KEYS[valueKey].map(() => 0) // may be incorrect; allowed length matters
    const res = await request(serverApp)
      .post(`/api/tests/attempts/${valueKey}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers })
    expect(res.status).toBe(200)
    expect(res.body.attempt).toBeDefined()
    expect(res.body.attempt.result.total).toBe(totalQuestions)
  })

  it('fails on wrong answer length', async () => {
    const token = await issueToken(secret)
    const res = await request(serverApp)
      .post(`/api/tests/attempts/${valueKey}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: [0,1] })
    expect(res.status).toBe(400)
  })

  it('returns stats with bestPercent', async () => {
    const token = await issueToken(secret)
    // Add another perfect attempt
    const perfect = QUESTION_KEYS[valueKey]
    await request(serverApp)
      .post(`/api/tests/attempts/${valueKey}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: perfect })
    const stats = await request(serverApp)
      .get('/api/tests/stats')
      .set('Authorization', `Bearer ${token}`)
    expect(stats.status).toBe(200)
    const record = stats.body.stats.find(s => s.valueKey === valueKey)
    expect(record).toBeDefined()
    expect(record.bestPercent).toBeGreaterThanOrEqual(0)
    expect(record.attempts).toBeGreaterThanOrEqual(1)
  })
})
