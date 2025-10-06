import path from 'node:path'
import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'

const PROGRESS_SCHEMA_VERSION = 1
let progressDb

export async function initProgressStore(dataDir) {
  const file = path.join(dataDir, 'progress.json')
  const adapter = new JSONFile(file)
  progressDb = new Low(adapter, { schemaVersion: PROGRESS_SCHEMA_VERSION, progress: {} })
  await progressDb.read()
  if (!progressDb.data || typeof progressDb.data !== 'object') {
    progressDb.data = { schemaVersion: PROGRESS_SCHEMA_VERSION, progress: {} }
    await progressDb.write()
  }
  if (progressDb.data.schemaVersion !== PROGRESS_SCHEMA_VERSION) {
    // reserved for future migrations
    progressDb.data.schemaVersion = PROGRESS_SCHEMA_VERSION
    await progressDb.write()
  }
  return progressDb
}

// Legacy migration removed

export async function getProgress(email) {
  if (!progressDb) throw new Error('Progress store not initialized')
  await progressDb.read()
  const base = progressDb.data.progress[email]
  if (!base) return { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
  if (!Array.isArray(base.passedTestKeys)) base.passedTestKeys = []
  return base
}

export async function updateProgress(email, { completedTaskIds = [], lastPath, passedTestKeys = [] } = {}) {
  if (!progressDb) throw new Error('Progress store not initialized')
  await progressDb.read()
  const prev = progressDb.data.progress[email] || { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
  const mergedIds = Array.from(new Set([...(prev.completedTaskIds || []), ...(completedTaskIds || [])]))
  const mergedPassed = Array.from(new Set([...(prev.passedTestKeys || []), ...(passedTestKeys || [])]))
  progressDb.data.progress[email] = { completedTaskIds: mergedIds, passedTestKeys: mergedPassed, lastPath: lastPath !== undefined ? lastPath : prev.lastPath }
  console.debug('[progressStore:update]', email, 'prev=', prev, 'next=', progressDb.data.progress[email])
  await progressDb.write()
  return progressDb.data.progress[email]
}
