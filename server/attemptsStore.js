import fs from 'node:fs'
import path from 'node:path'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { scoreAttempt } from './questions.js'

// Separate storage for attempts to avoid corruption / legacy conflicts with main db
const ATTEMPTS_SCHEMA_VERSION = 1

let attemptsDb

export async function initAttemptsStore(dataDir) {
  const attemptsFile = path.join(dataDir, 'attempts.json')
  const adapter = new JSONFile(attemptsFile)
  attemptsDb = new Low(adapter, { schemaVersion: ATTEMPTS_SCHEMA_VERSION, attempts: {} })
  await attemptsDb.read()
  if (!attemptsDb.data || typeof attemptsDb.data !== 'object') {
    attemptsDb.data = { schemaVersion: ATTEMPTS_SCHEMA_VERSION, attempts: {} }
    await attemptsDb.write()
  }
  if (attemptsDb.data.schemaVersion !== ATTEMPTS_SCHEMA_VERSION) {
    // For future migrations
    attemptsDb.data.schemaVersion = ATTEMPTS_SCHEMA_VERSION
    await attemptsDb.write()
  }
  return attemptsDb
}

// Migration from legacy main DB structure (db.data.testAttempts)
export async function migrateFromMainDB(mainDb) {
  if (!attemptsDb) throw new Error('Attempts store not initialized')
  const legacy = mainDb?.data?.testAttempts
  if (!legacy || typeof legacy !== 'object') return false
  let migrated = false
  // legacy either { email: [ { valueKey,...legacyFields } ] } or { email: { valueKey: [ attempts ] } }
  for (const [email, bucket] of Object.entries(legacy)) {
    if (!email) continue
    const userContainer = (attemptsDb.data.attempts[email] ||= {})
    if (Array.isArray(bucket)) {
      // old array flat list with valueKey inside each attempt
      for (const legacyAttempt of bucket) {
        const valueKey = legacyAttempt.valueKey || 'labor'
        const answers = Array.isArray(legacyAttempt.answers) ? legacyAttempt.answers.map(a => (typeof a === 'number' ? a : null)) : []
        const result = scoreAttempt(valueKey, answers)
        const arr = (userContainer[valueKey] ||= [])
        // Avoid duplicates (very defensive): match by timestamp + answers length
        const ts = legacyAttempt.ts || Date.parse(legacyAttempt.createdAt || '') || Date.now()
        if (!arr.some(a => a.ts === ts)) {
          arr.push({ id: arr.length + 1, ts, answers, result })
          migrated = true
        }
      }
    } else if (bucket && typeof bucket === 'object') {
      // maybe already new style but inside main DB
      for (const [valueKey, arrLegacy] of Object.entries(bucket)) {
        if (!Array.isArray(arrLegacy)) continue
        const arr = (userContainer[valueKey] ||= [])
        for (const legacyAttempt of arrLegacy) {
          const answers = Array.isArray(legacyAttempt.answers) ? legacyAttempt.answers.map(a => (typeof a === 'number' ? a : null)) : []
          const ts = legacyAttempt.ts || Date.parse(legacyAttempt.createdAt || '') || Date.now()
            // recompute result to ensure structure
          const result = scoreAttempt(valueKey, answers)
          if (!arr.some(a => a.ts === ts)) {
            arr.push({ id: arr.length + 1, ts, answers, result })
            migrated = true
          }
        }
      }
    }
  }
  if (migrated) {
    await attemptsDb.write()
    console.log('[ATTEMPTS][MIGRATION] Migrated legacy attempts into attempts.json')
  }
  // Clean legacy to prevent future confusion
  if (mainDb?.data?.testAttempts) {
    mainDb.data.testAttempts = {}
    try { await mainDb.write() } catch {}
  }
  return migrated
}

export async function addAttempt(email, valueKey, answers) {
  if (!attemptsDb) throw new Error('Attempts store not initialized')
  await attemptsDb.read()
  const container = (attemptsDb.data.attempts[email] ||= {})
  const arr = (container[valueKey] ||= [])
  const result = scoreAttempt(valueKey, answers)
  const attempt = { id: arr.length + 1, ts: Date.now(), answers, result }
  arr.push(attempt)
  await attemptsDb.write()
  return { attempt, attempts: arr }
}

export async function getAttempts(email, valueKey) {
  if (!attemptsDb) throw new Error('Attempts store not initialized')
  await attemptsDb.read()
  return attemptsDb.data.attempts?.[email]?.[valueKey] || []
}

export async function getAttempt(email, valueKey, id) {
  const attempts = await getAttempts(email, valueKey)
  return attempts.find(a => String(a.id) === String(id)) || null
}

export async function getAllAttempts(email) {
  if (!attemptsDb) throw new Error('Attempts store not initialized')
  await attemptsDb.read()
  return attemptsDb.data.attempts?.[email] || {}
}
