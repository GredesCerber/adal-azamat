import { describe, it, expect, beforeAll } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import path from 'node:path'
import fs from 'node:fs'
import { nanoid } from 'nanoid'
import { registerCertificateRoutes } from '../certificate.js'
import { registerProgressRoutes } from '../routes/progress.js'
import { initProgressStore, updateProgress, getProgress } from '../progressStore.js'
import { QUESTION_KEYS } from '../questions.js'

function buildApp(totalTasks = 2) {
  const app = express()
  const secret = 'cert-secret'
  app.use(express.json())
  const tmp = path.join(process.cwd(), 'tmp-cert-db', nanoid(6))
  fs.mkdirSync(tmp, { recursive: true })
  const dbFile = path.join(tmp, 'db.json')
  const adapter = new JSONFile(dbFile)
  const db = new Low(adapter, { users: [], progress: {} })
  return new Promise(async (resolve) => {
    db.data = { users: [], progress: {} }
    await db.write()
    await initProgressStore(tmp)
    function authMiddleware(req, res, next) {
      const h = req.headers.authorization || ''
      const m = h.match(/^Bearer (.+)$/)
      if (!m) return res.status(401).json({ error: 'Unauthorized' })
      try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
      next()
    }
    registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress })
    registerCertificateRoutes(app, { authMiddleware, db, TOTAL_TASKS: totalTasks, getProgress })
    resolve({ app, secret, db })
  })
}

describe('Certificate routes', () => {
  let app, secret, token, email
  beforeAll(async () => {
    const built = await buildApp(3)
    app = built.app
    secret = built.secret
    email = 'user@example.com'
    await built.db.read()
    built.db.data.users.push({ id: 'u1', email, hash: 'x', fullName: 'Test User' })
    await built.db.write()
    token = jwt.sign({ id: 'u1', email }, secret, { expiresIn: '1h' })
  })

  it('401 without auth', async () => {
    const res = await request(app).get('/api/certificate')
    expect(res.status).toBe(401)
  })

  it('preview returns PDF headers', async () => {
    const res = await request(app).get('/api/certificate/preview').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/pdf/)  
    expect(res.headers['content-disposition']).toMatch(/attachment/) 
  })

  it('certificate blocked until tasks complete', async () => {
    const res = await request(app).get('/api/certificate').set('Authorization', `Bearer ${token}`)
    // Not completed yet
    expect(res.status).toBe(400)
  })

  it('still blocked when tasks completed but tests not passed', async () => {
    const taskIds = ['t1','t2','t3']
    await updateProgress(email, { completedTaskIds: taskIds })
    const res = await request(app).get('/api/certificate').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(400)
  })

  it('returns PDF after tasks and all tests passed', async () => {
    const allKeys = Object.keys(QUESTION_KEYS)
    await updateProgress(email, { completedTaskIds: ['t1','t2','t3'], passedTestKeys: allKeys })
    const res = await request(app).get('/api/certificate').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/pdf/)
  })
})
