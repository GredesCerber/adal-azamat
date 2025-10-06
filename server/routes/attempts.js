// Attempts (test results) routes
import { addAttempt, getAttempts, getAttempt, getAllAttempts } from '../attemptsStore.js'
import { getProgress, updateProgress } from '../progressStore.js'
import { QUESTION_KEYS } from '../questions.js'
import { attemptsLimiter } from '../rateLimit.js'

function validateValueKey(valueKey) {
  return Object.prototype.hasOwnProperty.call(QUESTION_KEYS, valueKey)
}

export function registerAttemptsRoutes(app, { authMiddleware }) {
  app.post('/api/tests/attempts/:valueKey', authMiddleware, attemptsLimiter, async (req, res) => {
    try {
      const { valueKey } = req.params
      const { answers } = req.body || {}
      if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
      if (!Array.isArray(answers)) return res.status(400).json({ error: 'answers[] required' })
      const sanitized = answers.map(a => (typeof a === 'number' && Number.isInteger(a) ? a : null))
      const expectedLen = QUESTION_KEYS[valueKey]?.length || 0
      if (sanitized.length !== expectedLen) return res.status(400).json({ error: 'Answers length mismatch' })
      if (sanitized.some(a => a === null)) {
        return res.status(400).json({ error: 'All questions must be answered before submitting' })
      }
      const email = req.user.email
      const { attempt, attempts } = await addAttempt(email, valueKey, sanitized)
      console.log(`[TEST] Stored attempt #${attempt.id} for ${email} (${valueKey})`)
      // Auto-mark passed test if >=80%
      try {
        if (attempt.result?.percent >= 80) {
          const prog = await getProgress(email)
          const already = (prog.passedTestKeys || []).includes(valueKey)
          if (!already) {
            await updateProgress(email, { passedTestKeys: [valueKey] })
            console.log(`[TEST] Marked test passed for ${email} -> ${valueKey}`)
          }
        }
      } catch (e) {
        console.warn('Auto mark passed test failed', e)
      }
      res.json({ attempt, attempts })
    } catch (e) {
      console.error('Store attempt error', e)
      res.status(500).json({ error: 'Store attempt failed' })
    }
  })

  app.get('/api/tests/attempts/:valueKey', authMiddleware, async (req, res) => {
    const email = req.user.email
    const { valueKey } = req.params
    if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
    const attempts = await getAttempts(email, valueKey)
    res.json({ attempts })
  })

  app.get('/api/tests/attempts/:valueKey/:id', authMiddleware, async (req, res) => {
    const email = req.user.email
    const { valueKey, id } = req.params
    if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
    const attempt = await getAttempt(email, valueKey, id)
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' })
    res.json({ attempt })
  })

  app.get('/api/tests/attempts', authMiddleware, async (req, res) => {
    const email = req.user.email
    const all = await getAllAttempts(email)
    res.json({ attempts: all })
  })

  // Aggregate statistics per valueKey (best %, last %, total attempts)
  app.get('/api/tests/stats', authMiddleware, async (req, res) => {
    const email = req.user.email
    const all = await getAllAttempts(email)
    const stats = Object.entries(all).map(([valueKey, arr]) => {
      const attempts = Array.isArray(arr) ? arr : []
      if (!attempts.length) return { valueKey, attempts: 0, bestPercent: 0, lastPercent: 0 }
      const lastPercent = attempts[attempts.length - 1].result.percent
      const bestPercent = Math.max(...attempts.map(a => a.result.percent))
      return { valueKey, attempts: attempts.length, bestPercent, lastPercent }
    })
    res.json({ stats })
  })

  app.get('/api/tests/debug/raw', authMiddleware, async (req, res) => {
    const email = req.user.email
    const all = await getAllAttempts(email)
    res.json({ raw: all })
  })
}
