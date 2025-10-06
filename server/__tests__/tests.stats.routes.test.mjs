import { describe, it, expect, beforeAll } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { registerAuthRoutes } from '../routes/auth.js'
import { registerAttemptsRoutes } from '../routes/attempts.js'
import { registerProgressRoutes } from '../routes/progress.js'
import { initAttemptsStore, addAttempt } from '../attemptsStore.js'
import { initProgressStore, updateProgress } from '../progressStore.js'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import path from 'node:path'
import fs from 'node:fs'
import { nanoid } from 'nanoid'
import { QUESTION_KEYS } from '../questions.js'

// Minimal rateLimit bypass: tests rely on direct logic, not on limiter side-effects.

function buildApp() {
  const app = express()
  app.use(express.json())
  const secret = 'stats-secret'
  // temp db
  const tmpDir = path.join(process.cwd(), 'tmp-stats-db', nanoid(6))
  fs.mkdirSync(tmpDir, { recursive: true })
  const dbFile = path.join(tmpDir, 'db.json')
  const adapter = new JSONFile(dbFile)
  const db = new Low(adapter, { users: [], progress: {} })
  return new Promise(async (resolve) => {
    db.data = { users: [], progress: {} }
    await db.write()
    await initAttemptsStore(tmpDir)
    await initProgressStore(tmpDir)
    function authMiddleware(req, res, next) {
      const h = req.headers.authorization || ''
      const m = h.match(/^Bearer (.+)$/)
      if (!m) return res.status(401).json({ error: 'Unauthorized' })
      try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
      next()
    }
    registerAuthRoutes(app, { db, JWT_SECRET: secret, allowedDomains: [], authMiddleware })
    registerProgressRoutes(app, { authMiddleware, getProgress: async (email) => ({ completedTaskIds: [], lastPath: '/' }), updateProgress })
    registerAttemptsRoutes(app, { authMiddleware })
    resolve({ app, secret, db, tmpDir })
  })
}

describe('GET /api/tests/stats', () => {
  let app, secret, email, token, valueKey
  beforeAll(async () => {
    const built = await buildApp()
    app = built.app
    secret = built.secret
    email = 'user@example.com'
    valueKey = Object.keys(QUESTION_KEYS)[0]
    token = jwt.sign({ id: 'u1', email }, secret, { expiresIn: '1h' })
    // Seed two attempts for stats (using a subset so scoring variation is minimal)
    const answers = QUESTION_KEYS[valueKey].slice(0, QUESTION_KEYS[valueKey].length)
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
