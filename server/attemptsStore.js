import path from 'node:path'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { scoreAttempt } from './questions.js'
import { nanoid } from 'nanoid'

const ATTEMPTS_SCHEMA_VERSION = 1
const DEBUG_ATTEMPTS = process.env.DEBUG_ATTEMPTS === '1'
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

// Legacy migration removed

export async function addAttempt(email, valueKey, answers) {
  if (!attemptsDb) throw new Error('Attempts store not initialized')
  await attemptsDb.read()
  const container = (attemptsDb.data.attempts[email] ||= {})
  const arr = (container[valueKey] ||= [])
  const result = scoreAttempt(valueKey, answers)
  if (DEBUG_ATTEMPTS) {
    console.debug('[attemptsStore][scoreAttempt]', {
      email,
      valueKey,
      answersLength: answers.length,
      correct: result.correctCount,
      total: result.total,
      percent: result.percent,
    })
  }
  const attempt = { id: nanoid(8), ts: Date.now(), answers, result }
  arr.push(attempt)
  if (DEBUG_ATTEMPTS) {
    console.debug('[attemptsStore][addAttempt]', {
      email,
      valueKey,
      attemptId: attempt.id,
      attemptsForValue: arr.length,
    })
  }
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
