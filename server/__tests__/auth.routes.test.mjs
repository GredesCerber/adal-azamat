import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { registerAuthRoutes } from '../routes/auth.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

async function buildApp(allowedDomains = []) {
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
  registerAuthRoutes(app, { JWT_SECRET: secret, allowedDomains, authMiddleware })
  return { app, secret }
}

let prisma

beforeAll(async () => {
  prisma = await useTestDatabase('auth-routes')
})

afterAll(async () => {
  await disconnectTestDatabase()
})

beforeEach(async () => {
  if (prisma) await resetData(prisma)
})

describe('Auth routes email flexibility', () => {
  let app
  beforeAll(async () => {
    const built = await buildApp([]) // no domain restrictions
    app = built.app
  })

  const validEmails = [
    'user@example.com',
    'USER+tag@Sub.Domain.Example',
    'multi.part.local+tag@very.long.tld.photography',
    'unicode_имя@домен.рф'.toLowerCase(),
  ]

  for (const e of validEmails) {
    it(`registers valid email: ${e}`, async () => {
      const res = await request(app).post('/api/auth/register').send({ email: e, password: 'secret123' })
      expect(res.status).toBe(200)
      expect(res.body.user.email).toBe(e.toLowerCase())
    })
  }

  it('rejects email missing at sign', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'badexample.com', password: 'secret123' })
    expect(res.status).toBe(400)
  })
})

describe('Auth routes with domain whitelist', () => {
  let app
  beforeAll(async () => {
    const built = await buildApp(['allowed.com'])
    app = built.app
  })

  it('rejects domain not in whitelist', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'user@other.com', password: 'secret123' })
    expect(res.status).toBe(400)
  expect(res.body.error).toMatch(/domain|домен/i)
  })

  it('accepts whitelisted domain', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'user@allowed.com', password: 'secret123' })
    expect(res.status).toBe(200)
  })
})
