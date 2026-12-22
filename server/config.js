// Central configuration for server runtime.
// Every module that reads process.env imports this file first, so the .env files
// are loaded before any value is used.
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

export const ENV_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')
// Variables already set win; then .env in the working directory, then the root one.
dotenv.config()
dotenv.config({ path: ENV_PATH })

export const PORT = process.env.PORT || 4510
export const NODE_ENV = process.env.NODE_ENV || 'development'

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET || ''
  const strong = secret.length >= 32 && !/[<>]|replace|change_me/i.test(secret)
  if (strong) return secret
  if (NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be a random string of at least 32 characters in production')
  }
  if (secret) return secret
  console.warn('[config] JWT_SECRET is not set: using a random one, sessions end when the server restarts')
  return crypto.randomBytes(48).toString('hex')
}

export const JWT_SECRET = resolveJwtSecret()
// Number of reverse proxies in front of the API. Only then is X-Forwarded-For believed.
export const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0)
export const TOTAL_TASKS = Number(process.env.TOTAL_TASKS || 5)
// Email domain whitelist (optional). Leave empty (default) to allow ANY domain.
// To restrict, set ALLOWED_DOMAINS="example.com,school.edu" (comma separated) or "*" for all.
export const ALLOWED_DOMAINS = (() => {
  const raw = (process.env.ALLOWED_DOMAINS || '').trim()
  if (!raw || raw === '*') return []
  return raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
})()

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
