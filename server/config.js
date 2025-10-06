// Central configuration for server runtime
import 'dotenv/config'

export const PORT = process.env.PORT || 4000
export const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me'
export const TOTAL_TASKS = Number(process.env.TOTAL_TASKS || 5)
// Email domain whitelist (optional). Leave empty (default) to allow ANY domain.
// To restrict, set ALLOWED_DOMAINS="example.com,school.edu" (comma separated) or "*" for all.
export const ALLOWED_DOMAINS = (() => {
  const raw = (process.env.ALLOWED_DOMAINS || '').trim()
  if (!raw || raw === '*') return []
  return raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
})()

export const NODE_ENV = process.env.NODE_ENV || 'development'
export const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean)

export function logStartup(meta = {}) {
  console.log('[START]', JSON.stringify({
    port: PORT,
    totalTasks: TOTAL_TASKS,
    domains: ALLOWED_DOMAINS,
    origins: ALLOWED_ORIGINS,
    env: NODE_ENV,
    ...meta,
  }))
}
