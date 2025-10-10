import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { registerCertificateRoutes } from '../certificate.js'
import { registerProgressRoutes } from '../routes/progress.js'
import { initProgressStore, updateProgress, getProgress } from '../progressStore.js'
import { QUESTION_KEYS } from '../questions.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

async function buildApp(totalTasks = 2, prisma) {
  const app = express()
  const secret = 'cert-secret'
  app.use(express.json())
  function authMiddleware(req, res, next) {
    const h = req.headers.authorization || ''
    const m = h.match(/^Bearer (.+)$/)
    if (!m) return res.status(401).json({ error: 'Unauthorized' })
    try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
    next()
  }
  registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress })
  registerCertificateRoutes(app, { authMiddleware, prisma, TOTAL_TASKS: totalTasks, getProgress })
  return { app, secret }
}

describe('Certificate routes', () => {
  let app, secret, token, email, prisma
  beforeAll(async () => {
    prisma = await useTestDatabase('certificate-routes')
    await initProgressStore()
    const built = await buildApp(3, prisma)
    app = built.app
    secret = built.secret
    email = 'user@example.com'
    token = jwt.sign({ id: 'u1', email }, secret, { expiresIn: '1h' })
  })

  afterAll(async () => {
    await disconnectTestDatabase()
  })

  beforeEach(async () => {
    await resetData(prisma)
    await prisma.user.create({ data: { id: 'u1', email, hash: 'x', fullName: 'Test User' } })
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
