import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import jwt from 'jsonwebtoken'
import { registerProgressRoutes } from '../routes/progress.js'
import { initProgressStore, getProgress, updateProgress } from '../progressStore.js'
import fs from 'node:fs/promises'
import path from 'node:path'

function buildApp() {
  const app = express()
  app.use(express.json())
  const secret = 'test-secret'
  function authMiddleware(req, res, next) {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
    next()
  }
  registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress })
  return { app, secret }
}

async function issueToken(secret, email='user@example.com') {
  return jwt.sign({ email, id: 'u1' }, secret, { expiresIn: '1h' })
}

describe('Progress routes', () => {
  let serverApp, secret, tmpDir
  beforeAll(async () => {
    tmpDir = path.join(process.cwd(), 'tmp-progress-routes')
    await fs.mkdir(tmpDir, { recursive: true })
    await initProgressStore(tmpDir)
    const built = buildApp()
    serverApp = built.app
    secret = built.secret
  })
  beforeEach(async () => {
    // reset isolated progress file
    await fs.writeFile(path.join(tmpDir, 'progress.json'), JSON.stringify({ schemaVersion: 1, progress: {} }), 'utf8')
  })

  it('returns default progress', async () => {
    const token = await issueToken(secret)
    const res = await request(serverApp)
      .get('/api/progress')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.completedTaskIds).toBeDefined()
    expect(res.body.lastPath).toBe('/')
  })

  it('updates and merges progress', async () => {
    const token = await issueToken(secret)
    await request(serverApp)
      .post('/api/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({ completedTaskIds: ['a','b'], lastPath: '/first' })
    await request(serverApp)
      .post('/api/progress')
      .set('Authorization', `Bearer ${token}`)
      .send({ completedTaskIds: ['b','c'] })
    const res = await request(serverApp)
      .get('/api/progress')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.completedTaskIds.sort()).toEqual(['a','b','c'])
    expect(res.body.lastPath).toBe('/first')
  })
})
