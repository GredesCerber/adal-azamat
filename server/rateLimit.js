// Simple in-memory rate limiter (per IP + key) suitable only for single-instance dev/demo
// Not production-grade (no clustering, eviction, or token bucket precision)

const buckets = new Map()

// `by` narrows a bucket down within an address, for example to one account.
// `counts` tells by the response whether the request stays counted. Every request is counted when
// it comes in, so requests sent at once cannot slip under the limit.
export function rateLimit({ windowMs = 60000, max = 30, key = 'global', by, counts } = {}) {
  return function rl(req, res, next) {
    // req.ip honours X-Forwarded-For only when 'trust proxy' is configured
    const ip = req.ip || req.socket.remoteAddress || 'ip'
    const now = Date.now()
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (now - v.start > v.windowMs) buckets.delete(k)
    }
    const bucketKey = by ? `${key}:${ip}:${by(req)}` : `${key}:${ip}`
    let entry = buckets.get(bucketKey)
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0, windowMs }
      buckets.set(bucketKey, entry)
    }
    if (entry.count >= max) {
      const retry = Math.max(0, windowMs - (now - entry.start))
      res.setHeader('Retry-After', Math.ceil(retry / 1000))
      return res.status(429).json({ error: 'Too Many Requests' })
    }
    entry.count++
    if (counts) res.on('finish', () => { if (!counts(res)) entry.count-- })
    next()
  }
}

// Convenience wrappers
// A school shares one public address, so the ceiling per address leaves room for a few classes
// signing up or in within the same minute. Guessing is limited per account: ten wrong passwords.
export const authLimiter = rateLimit({ windowMs: 60_000, max: 120, key: 'auth' })
export const passwordLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  key: 'password',
  by: (req) => String(req.body?.email).trim().toLowerCase().slice(0, 254),
  counts: (res) => res.statusCode === 401,
})
export const attemptsLimiter = rateLimit({ windowMs: 30_000, max: 40, key: 'attempts' })
