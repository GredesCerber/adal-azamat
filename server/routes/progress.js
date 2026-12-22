// Progress routes using dedicated progressStore
export function registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress, TOTAL_TASKS = 5 }) {
  const isTaskId = (id) => Number.isInteger(id) && id >= 1 && id <= TOTAL_TASKS
  // A path inside the site: one leading slash, no "//host" or backslash tricks.
  const isLocalPath = (p) => typeof p === 'string' && p.length <= 200 && /^\/(?![/\\])/.test(p)

  app.get('/api/progress', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
  const progress = await getProgress(email)
  res.json(progress)
    } catch (e) {
      console.error('Get progress error', e)
      res.status(500).json({ error: 'Progress load failed' })
    }
  })

  app.post('/api/progress', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
      // passedTestKeys is deliberately not read: only a scored attempt marks a test as passed.
      const { completedTaskIds, lastPath } = req.body || {}
      await updateProgress(email, {
        completedTaskIds: Array.isArray(completedTaskIds) ? completedTaskIds.filter(isTaskId) : [],
        lastPath: isLocalPath(lastPath) ? lastPath : undefined,
      })
      res.json({ ok: true })
    } catch (e) {
      console.error('Update progress error', e)
      res.status(500).json({ error: 'Progress save failed' })
    }
  })
}
