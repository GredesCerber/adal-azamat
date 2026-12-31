import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { authLimiter, failedSignInLimiter, passwordLimiter } from '../rateLimit.js'
import { getPrisma } from '../prismaClient.js'

// Registers auth related routes: register, login, me
export function registerAuthRoutes(app, { JWT_SECRET, allowedDomains, authMiddleware }) {
  // Compared against when the e-mail is unknown, so both failures take as long.
  const DUMMY_HASH = bcrypt.hashSync(nanoid(), 10)
  const BAD_CREDENTIALS = 'Неверный email или пароль'

  function publicUser(u) {
    const { id, email, fullName, firstName, lastName, patronymic } = u
    return { id, email, fullName, firstName, lastName, patronymic }
  }

  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      const prisma = getPrisma()
      let { email, password, fullName, firstName, lastName, patronymic } = req.body || {}
  if (!email || typeof password !== 'string' || !password) return res.status(400).json({ error: 'Пропущены поля', code: 'MISSING_FIELDS' })
      email = String(email).trim().toLowerCase()
  if (email.length < 5 || email.length > 254) return res.status(400).json({ error: 'Неверная длина email', code: 'EMAIL_LENGTH' })
  if (password.length < 6 || password.length > 128) return res.status(400).json({ error: 'Пароль должен быть длиной 6–128 символов', code: 'PASSWORD_LENGTH' })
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
        return res.status(400).json({ error: 'Домен email не разрешён', code: 'DOMAIN' })
      }
  // Very permissive validation: require exactly one '@' and non-empty local/domain parts.
  // Minimal validation: only require presence of '@'
  if (!email.includes('@')) return res.status(400).json({ error: 'Неверный формат email', code: 'EMAIL_FORMAT' })
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        return res.status(400).json({ error: 'Email уже зарегистрирован', code: 'EMAIL_TAKEN' })
      }
      const id = nanoid()
      const hash = await bcrypt.hash(password, 10)
      const user = await prisma.user.create({
        data: {
          id,
          email,
          hash,
          fullName: fullName ?? null,
          firstName: firstName ?? null,
          lastName: lastName ?? null,
          patronymic: patronymic ?? null,
        },
      })
      const token = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' })
      res.json({ token, user: publicUser(user) })
    } catch (e) {
      console.error('Register error', e)
      res.status(500).json({ error: 'Server error' })
    }
  })

  app.post('/api/auth/login', authLimiter, passwordLimiter, failedSignInLimiter, async (req, res) => {
    try {
      const prisma = getPrisma()
      let { email, password } = req.body || {}
  if (!email || typeof password !== 'string' || !password) return res.status(400).json({ error: 'Пропущены поля', code: 'MISSING_FIELDS' })
      email = String(email).trim().toLowerCase()
  if (email.length < 5 || email.length > 254) return res.status(400).json({ error: 'Неверная длина email', code: 'EMAIL_LENGTH' })
  if (!email.includes('@')) return res.status(400).json({ error: 'Неверный формат email', code: 'EMAIL_FORMAT' })
      const user = await prisma.user.findUnique({ where: { email } })
      const ok = await bcrypt.compare(password, user?.hash || DUMMY_HASH)
      if (!user || !ok) return res.status(401).json({ error: BAD_CREDENTIALS, code: 'BAD_CREDENTIALS' })
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
      res.json({ token, user: publicUser(user) })
    } catch (e) {
      console.error('Login error', e)
      res.status(500).json({ error: 'Server error' })
    }
  })

  app.get('/api/me', authMiddleware, async (req, res) => {
    try {
      const prisma = getPrisma()
      const user = await prisma.user.findUnique({ where: { id: req.user.id } })
      if (!user) return res.status(404).json({ error: 'Not found' })
      res.json({ user: publicUser(user) })
    } catch (e) {
      console.error('Profile error', e)
      res.status(500).json({ error: 'Server error' })
    }
  })
}
