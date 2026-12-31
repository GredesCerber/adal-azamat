import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest'
import fs from 'node:fs'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { PDFPage } from 'pdf-lib'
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

  it.each(['ru', 'kk', 'en'])('centres the name and the status line, clear of the gold rule (%s)', async (lang) => {
    await updateProgress(email, { completedTaskIds: ['t1','t2','t3'], passedTestKeys: Object.keys(QUESTION_KEYS) })
    const drawText = vi.spyOn(PDFPage.prototype, 'drawText')
    try {
      for (const fullName of ['Li Bo', 'Aleksandra Konstantinova-Primerova']) {
        await prisma.user.update({ where: { id: 'u1' }, data: { fullName } })
        drawText.mockClear()
        await request(app).get(`/api/certificate?lang=${lang}`).set('Authorization', `Bearer ${token}`)
        const [[nameText, name], [statusText, status]] = drawText.mock.calls
        expect(nameText).toBe(fullName)
        for (const [text, { x, size, font }] of [[nameText, name], [statusText, status]]) {
          expect(x + font.widthOfTextAtSize(text, size) / 2).toBeCloseTo(543, 0)
        }
        // The rule of the template takes y = 250.3 to 254.1; capitals are about 0.73 of the font size.
        expect(name.y).toBeGreaterThan(254.1)
        expect(status.y + status.size * 0.75).toBeLessThan(250.3)
      }
    } finally {
      drawText.mockRestore()
    }
  })

  it.each(['ru', 'kk', 'en'])('keeps every line on the page, however long (%s)', async (lang) => {
    const longEmail = `${'w'.repeat(242)}@example.com`
    await prisma.user.create({ data: { id: 'u2', email: longEmail, hash: 'x' } })
    await updateProgress(longEmail, { completedTaskIds: ['t1','t2','t3'], passedTestKeys: Object.keys(QUESTION_KEYS) })
    const longToken = jwt.sign({ id: 'u2', email: longEmail }, secret, { expiresIn: '1h' })
    const drawText = vi.spyOn(PDFPage.prototype, 'drawText')
    try {
      // 24 letters, 65 letters and the longest name that sign-up accepts.
      for (const [lastName, firstName, patronymic] of [['Щ'.repeat(12), 'Щ'.repeat(12), null], ['Щ'.repeat(30), 'Щ'.repeat(20), 'Щ'.repeat(15)], ['Щ'.repeat(100), 'Щ'.repeat(100), 'Щ'.repeat(100)]]) {
        await prisma.user.update({ where: { id: 'u2' }, data: { lastName, firstName, patronymic } })
        for (const route of ['certificate', 'certificate/preview']) {
          drawText.mockClear()
          await request(app).get(`/api/${route}?lang=${lang}`).set('Authorization', `Bearer ${longToken}`)
          const lines = drawText.mock.calls.slice(0, 4).map(([text, { x, size, font }]) => ({ text, from: x, to: x + font.widthOfTextAtSize(text, size) }))
          expect(lines[0].text).toContain(lastName)
          expect(lines[3].text).toBe(longEmail)
          // The gold rule takes x = 332 to 753; the page is 842 wide.
          for (const { from, to } of lines.slice(0, 2)) {
            expect(from).toBeGreaterThanOrEqual(332)
            expect(to).toBeLessThanOrEqual(754)
          }
          for (const { to } of lines) expect(to).toBeLessThan(830)
        }
      }
    } finally {
      drawText.mockRestore()
    }
  })

  it.each([['a Cyrillic font', /certificate_template\.pdf$/], ['no Cyrillic font', /certificate_template\.pdf$|\.ttf$/i]])('keeps every line on the plain page used without the template (%s)', async (_case, missing) => {
    await prisma.user.update({ where: { id: 'u1' }, data: { fullName: 'W'.repeat(300) } })
    await updateProgress(email, { completedTaskIds: ['t1','t2','t3'], passedTestKeys: Object.keys(QUESTION_KEYS) })
    const existsSync = fs.existsSync
    const exists = vi.spyOn(fs, 'existsSync').mockImplementation((file) => !missing.test(file) && existsSync(file))
    const drawText = vi.spyOn(PDFPage.prototype, 'drawText')
    try {
      const res = await request(app).get('/api/certificate').set('Authorization', `Bearer ${token}`)
      expect(res.status).toBe(200)
      const lines = drawText.mock.calls
      expect(lines).toHaveLength(4)
      expect(lines[1][0]).toBe('W'.repeat(300))
      // The page is 595 wide, with a margin of 50.
      for (const [text, { x, size, font }] of lines) expect(x + font.widthOfTextAtSize(text, size)).toBeLessThan(546)
    } finally {
      drawText.mockRestore()
      exists.mockRestore()
    }
  })
})
