import { describe, it, expect, beforeAll } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import path from 'node:path'
import fs from 'node:fs'
import { nanoid } from 'nanoid'
import { registerAuthRoutes } from '../routes/auth.js'

function buildApp(allowedDomains=[]) {
  const app = express()
  app.use(express.json())
  const secret = 'test-secret'
  const tmp = path.join(process.cwd(), 'tmp-auth-db', nanoid(6))
  if (!fs.existsSync(tmp)) fs.mkdirSync(tmp, { recursive: true })
  const dbFile = path.join(tmp, 'db.json')
  const adapter = new JSONFile(dbFile)
  const db = new Low(adapter, { users: [], progress: {} })
  return new Promise(async (resolve) => {
    // Force clean state regardless of existing file
    db.data = { users: [], progress: {} }
    await db.write()
    function authMiddleware(req, res, next) {
      const h = req.headers.authorization || ''
      const m = h.match(/^Bearer (.+)$/)
      if (!m) return res.status(401).json({ error: 'Unauthorized' })
      try { req.user = jwt.verify(m[1], secret) } catch { return res.status(401).json({ error: 'Unauthorized' }) }
      next()
    }
    registerAuthRoutes(app, { db, JWT_SECRET: secret, allowedDomains, authMiddleware })
    resolve({ app, secret, db })
  })
}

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

  it('rejects clearly invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad@@example..com', password: 'secret123' })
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
    expect(res.body.error).toMatch(/domain/i)
  })

  it('accepts whitelisted domain', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'user@allowed.com', password: 'secret123' })
    expect(res.status).toBe(200)
  })
})
