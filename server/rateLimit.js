// Simple in-memory rate limiter (per IP + key) suitable only for single-instance dev/demo
// Not production-grade (no clustering, eviction, or token bucket precision)

const buckets = new Map()
const ANSWER_GRACE_MS = 30_000

// `by` narrows a bucket down within an address, for example to one account.
// `counts` tells by the response whether the request stays counted. Every request is counted when
// it comes in, so requests sent at once cannot slip under the limit.
// `wait` holds a request that finds the bucket full while some counted requests are still open:
// they may turn out not to count. It is refused only once the bucket is full of finished ones.
export function rateLimit({ windowMs = 60000, max = 30, key = 'global', by, counts, wait = false } = {}) {
  return function rl(req, res, next) {
    // req.ip honours X-Forwarded-For only when 'trust proxy' is configured
    const ip = req.ip || req.socket.remoteAddress || 'ip'
    const bucketKey = by ? `${key}:${ip}:${by(req)}` : `${key}:${ip}`
    const enter = () => {
      if (res.destroyed) return // gone while waiting
      const now = Date.now()
      if (buckets.size > 10_000) {
        for (const [k, v] of buckets) if (now - v.start > v.windowMs) buckets.delete(k)
      }
      let entry = buckets.get(bucketKey)
      if (!entry || now - entry.start > windowMs) {
        entry = { start: now, count: 0, windowMs, open: 0, waiting: [] }
        buckets.set(bucketKey, entry)
      }
      if (entry.count >= max) {
        if (wait && entry.open > 0) return entry.waiting.push(enter)
        const retry = Math.max(0, windowMs - (now - entry.start))
        res.setHeader('Retry-After', Math.ceil(retry / 1000))
        return res.status(429).json({ error: 'Too Many Requests' })
      }
      entry.count++
      if (counts) {
        entry.open++
        let open = true
        const free = () => {
          if (!open) return
          open = false
          entry.open--
          for (const again of entry.waiting.splice(0)) again()
        }
        // The answer decides, whether or not it still reaches the client: 'finish' does not come
        // when the client went away.
        let answered = false
        const { end } = res
        res.end = function (...args) {
          if (!answered && !counts(res)) entry.count--
          answered = true
          const result = end.apply(this, args)
          free()
          return result
        }
        // The client went away first: the answer is still on its way, but do not wait for ever.
        res.on('close', () => { if (!answered) setTimeout(free, ANSWER_GRACE_MS).unref() })
      }
      next()
    }
    enter()
  }
}

// Convenience wrappers
// A school shares one public address, so the ceiling per address leaves room for a few classes
// signing up or in within the same minute. Wrong passwords have their own limits: ten a minute per
// account, and thirty in five minutes per address, which a class with some typos stays under.
export const authLimiter = rateLimit({ windowMs: 60_000, max: 120, key: 'auth' })
const isWrongPassword = (res) => res.statusCode === 401
export const passwordLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  key: 'password',
  by: (req) => String(req.body?.email).trim().toLowerCase().slice(0, 254),
  counts: isWrongPassword,
})
export const failedSignInLimiter = rateLimit({ windowMs: 5 * 60_000, max: 30, key: 'failed', counts: isWrongPassword, wait: true })
export const attemptsLimiter = rateLimit({ windowMs: 30_000, max: 40, key: 'attempts' })
