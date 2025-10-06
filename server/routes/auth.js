import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { authLimiter } from '../rateLimit.js'

// Registers auth related routes: register, login, me
export function registerAuthRoutes(app, { db, JWT_SECRET, allowedDomains, authMiddleware }) {
  function publicUser(u) {
    const { id, email, fullName, firstName, lastName, patronymic } = u
    return { id, email, fullName, firstName, lastName, patronymic }
  }

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      let { email, password, fullName, firstName, lastName, patronymic } = req.body || {}
      if (!email || !password) return res.status(400).json({ error: 'Missing fields' })
      email = String(email).trim().toLowerCase()
      if (email.length < 5 || email.length > 254) return res.status(400).json({ error: 'Invalid email length' })
      if (password.length < 6 || password.length > 128) return res.status(400).json({ error: 'Password length 6-128 required' })
      // Sanitize name fields (trim + length limit 1..100 when provided)
      const sanitize = (s) => {
        if (s === undefined || s === null) return undefined
        const v = String(s).trim()
        if (!v) return undefined
        return v.slice(0, 100)
      }
      fullName = sanitize(fullName)
      firstName = sanitize(firstName)
      lastName = sanitize(lastName)
      patronymic = sanitize(patronymic)
      // If ALLOWED_DOMAINS configured, enforce; otherwise allow any syntactically valid email
      const domain = email.split('@')[1]
      if (allowedDomains.length && !allowedDomains.includes(domain)) {
        return res.status(400).json({ error: 'Email domain not allowed' })
      }
  // Relaxed email pattern: local part (no spaces/@), an @, domain labels separated by dots (at least one dot), final label >=2 chars.
  // Unicode letters/numbers allowed; we keep it permissive intentionally.
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u
  if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email format' })
      await db.read()
      if (db.data.users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'Email already registered' })
      }
      const id = nanoid()
      const hash = await bcrypt.hash(password, 10)
      const user = { id, email, hash, fullName, firstName, lastName, patronymic }
      db.data.users.push(user)
      await db.write()
      const token = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' })
      res.json({ token, user: publicUser(user) })
    } catch (e) {
      console.error('Register error', e)
      res.status(500).json({ error: 'Server error' })
    }
  })

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
      let { email, password } = req.body || {}
      if (!email || !password) return res.status(400).json({ error: 'Missing fields' })
      email = String(email).trim().toLowerCase()
  if (email.length < 5 || email.length > 254) return res.status(400).json({ error: 'Invalid email length' })
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u
  if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email format' })
      await db.read()
      const user = db.data.users.find((u) => u.email === email)
      if (!user) return res.status(404).json({ error: 'User not found' })
      const ok = await bcrypt.compare(password, user.hash)
      if (!ok) return res.status(401).json({ error: 'Invalid credentials' })
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
      res.json({ token, user: publicUser(user) })
    } catch (e) {
      console.error('Login error', e)
      res.status(500).json({ error: 'Server error' })
    }
  })

  app.get('/api/me', authMiddleware, async (req, res) => {
    await db.read()
    const user = db.data.users.find((u) => u.id === req.user.id)
    if (!user) return res.status(404).json({ error: 'Not found' })
    res.json({ user: publicUser(user) })
  })
}
