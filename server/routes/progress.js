// Progress routes using dedicated progressStore
export function registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress }) {
  app.get('/api/progress', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
      const progress = await getProgress(email)
      console.debug('[progress:get]', email, progress)
      res.json(progress)
    } catch (e) {
      console.error('Get progress error', e)
      res.status(500).json({ error: 'Progress load failed' })
    }
  })

  app.post('/api/progress', authMiddleware, async (req, res) => {
    try {
      const email = req.user.email
  const { completedTaskIds = [], lastPath, passedTestKeys = [] } = req.body || {}
  console.debug('[progress:update:req]', email, { completedTaskIds, lastPath, passedTestKeys })
  await updateProgress(email, { completedTaskIds, lastPath, passedTestKeys })
      console.debug('[progress:update:ok]', email)
      res.json({ ok: true })
    } catch (e) {
      console.error('Update progress error', e)
      res.status(500).json({ error: 'Progress save failed' })
    }
  })
}
