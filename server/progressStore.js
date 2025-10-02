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

export async function migrateLegacyProgress(mainDb) {
  if (!progressDb) throw new Error('Progress store not initialized')
  if (!mainDb?.data?.progress || typeof mainDb.data.progress !== 'object') return false
  let moved = false
  await progressDb.read()
  for (const [email, record] of Object.entries(mainDb.data.progress)) {
    if (!email) continue
    const cur = progressDb.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
    const mergedIds = Array.from(new Set([...(cur.completedTaskIds || []), ...((record && record.completedTaskIds) || [])]))
    progressDb.data.progress[email] = {
      completedTaskIds: mergedIds,
      lastPath: record?.lastPath || cur.lastPath || '/',
    }
    moved = true
  }
  if (moved) {
    await progressDb.write()
    // Clear legacy to avoid confusion
    mainDb.data.progress = {}
    try { await mainDb.write() } catch {}
    console.log('[PROGRESS][MIGRATION] Moved legacy progress to progress.json')
  }
  return moved
}

export async function getProgress(email) {
  if (!progressDb) throw new Error('Progress store not initialized')
  await progressDb.read()
  return progressDb.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
}

export async function updateProgress(email, { completedTaskIds = [], lastPath = '/' }) {
  if (!progressDb) throw new Error('Progress store not initialized')
  await progressDb.read()
  const prev = progressDb.data.progress[email] || { completedTaskIds: [], lastPath: '/' }
  const mergedIds = Array.from(new Set([...(prev.completedTaskIds || []), ...(completedTaskIds || [])]))
  progressDb.data.progress[email] = { completedTaskIds: mergedIds, lastPath: lastPath || prev.lastPath || '/' }
  await progressDb.write()
  return progressDb.data.progress[email]
}
