// Simple in-memory rate limiter (per IP + key) suitable only for single-instance dev/demo
// Not production-grade (no clustering, eviction, or token bucket precision)

const buckets = new Map()

export function rateLimit({ windowMs = 60000, max = 30, key = 'global' } = {}) {
  return function rl(req, res, next) {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'ip'
    const now = Date.now()
    const bucketKey = `${key}:${ip}`
    let entry = buckets.get(bucketKey)
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0 }
      buckets.set(bucketKey, entry)
    }
    if (entry.count >= max) {
      const retry = Math.max(0, windowMs - (now - entry.start))
      res.setHeader('Retry-After', Math.ceil(retry / 1000))
      return res.status(429).json({ error: 'Too Many Requests' })
    }
    entry.count++
    next()
  }
}

// Convenience wrappers
export const authLimiter = rateLimit({ windowMs: 60_000, max: 10, key: 'auth' })
export const attemptsLimiter = rateLimit({ windowMs: 30_000, max: 40, key: 'attempts' })
