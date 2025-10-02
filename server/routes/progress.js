// Progress routes using dedicated progressStore
export function registerProgressRoutes(app, { authMiddleware, getProgress, updateProgress }) {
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
      const { completedTaskIds = [], lastPath = '/' } = req.body || {}
      await updateProgress(email, { completedTaskIds, lastPath })
      res.json({ ok: true })
    } catch (e) {
      console.error('Update progress error', e)
      res.status(500).json({ error: 'Progress save failed' })
    }
  })
}
