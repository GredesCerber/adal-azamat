// Attempts (test results) routes
import { addAttempt, getAttempts, getAttempt, getAllAttempts } from '../attemptsStore.js'
import { getProgress, updateProgress } from '../progressStore.js'
import { QUESTION_KEYS, publicQuestions } from '../questions.js'
import { attemptsLimiter } from '../rateLimit.js'

function validateValueKey(valueKey) {
  return Object.prototype.hasOwnProperty.call(QUESTION_KEYS, valueKey)
}

// The right answers come with the review only once the test is passed: otherwise one throwaway
// attempt would hand out the key for the next one.
function review(attempt) {
  if (attempt.result?.percent >= 80) return attempt
  const perQuestion = (attempt.result?.perQuestion || []).map((row) => ({ idx: row.idx, answer: row.answer, isCorrect: row.isCorrect }))
  return { ...attempt, result: { ...attempt.result, perQuestion } }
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
      console.log(`[TEST] Stored attempt #${attempt.id} (${valueKey})`)
      // Auto-mark passed test if >=80%
      try {
        if (attempt.result?.percent >= 80) {
          const prog = await getProgress(email)
          const already = (prog.passedTestKeys || []).includes(valueKey)
          if (!already) {
            await updateProgress(email, { passedTestKeys: [valueKey] })
            console.log(`[TEST] Test passed: ${valueKey}`)
          }
        }
      } catch (e) {
        console.warn('Auto mark passed test failed', e)
      }
      res.json({ attempt: review(attempt), attempts: attempts.map(review) })
    } catch (e) {
      console.error('Store attempt error', e)
      res.status(500).json({ error: 'Store attempt failed' })
    }
  })

  // Express 4 does not catch a rejected promise, so every async handler goes through this.
  const safe = (handler) => async (req, res) => {
    try {
      await handler(req, res)
    } catch (e) {
      console.error('Read attempts error', e)
      res.status(500).json({ error: 'Load attempts failed' })
    }
  }

  app.get('/api/tests/questions/:valueKey', authMiddleware, safe(async (req, res) => {
    const { valueKey } = req.params
    if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
    res.json({ questions: publicQuestions(valueKey) })
  }))

  app.get('/api/tests/attempts/:valueKey', authMiddleware, safe(async (req, res) => {
    const { valueKey } = req.params
    if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
    res.json({ attempts: (await getAttempts(req.user.email, valueKey)).map(review) })
  }))

  app.get('/api/tests/attempts/:valueKey/:id', authMiddleware, safe(async (req, res) => {
    const { valueKey, id } = req.params
    if (!validateValueKey(valueKey)) return res.status(400).json({ error: 'Invalid value key' })
    const attempt = await getAttempt(req.user.email, valueKey, id)
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' })
    res.json({ attempt: review(attempt) })
  }))

  app.get('/api/tests/attempts', authMiddleware, safe(async (req, res) => {
    const all = await getAllAttempts(req.user.email)
    res.json({ attempts: Object.fromEntries(Object.entries(all).map(([key, list]) => [key, list.map(review)])) })
  }))

  // Aggregate statistics per valueKey (best %, last %, total attempts)
  app.get('/api/tests/stats', authMiddleware, safe(async (req, res) => {
    const all = await getAllAttempts(req.user.email)
    const stats = Object.entries(all).map(([valueKey, arr]) => {
      const attempts = Array.isArray(arr) ? arr : []
      if (!attempts.length) return { valueKey, attempts: 0, bestPercent: 0, lastPercent: 0 }
      const lastPercent = attempts[attempts.length - 1].result.percent
      const bestPercent = Math.max(...attempts.map(a => a.result.percent))
      return { valueKey, attempts: attempts.length, bestPercent, lastPercent }
    })
    res.json({ stats })
  }))
}
