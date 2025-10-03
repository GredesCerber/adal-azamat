import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import { initProgressStore, getProgress, updateProgress } from '../progressStore.js'

describe('progressStore', () => {
  const tmpDir = path.join(process.cwd(), 'tmp-test-progress')
  const email = 'user@example.com'

  beforeAll(async () => {
    await fs.mkdir(tmpDir, { recursive: true })
    await initProgressStore(tmpDir)
  })

  beforeEach(async () => {
    const file = path.join(tmpDir, 'progress.json')
    await fs.writeFile(file, JSON.stringify({ schemaVersion: 1, progress: {} }), 'utf8')
  })

  it('returns default structure when empty', async () => {
    const progress = await getProgress(email)
    expect(progress.completedTaskIds).toEqual([])
    expect(progress.lastPath).toBe('/')
  })

  it('merges completedTaskIds without duplicates', async () => {
    await updateProgress(email, { completedTaskIds: ['a','b'], lastPath: '/v1' })
    await updateProgress(email, { completedTaskIds: ['b','c'] })
    const progress = await getProgress(email)
    expect(progress.completedTaskIds.sort()).toEqual(['a','b','c'])
    expect(progress.lastPath).toBe('/v1')
  })

  it('updates lastPath when provided', async () => {
    await updateProgress(email, { completedTaskIds: ['x'], lastPath: '/first' })
    await updateProgress(email, { completedTaskIds: [], lastPath: '/second' })
    const progress = await getProgress(email)
    expect(progress.lastPath).toBe('/second')
  })
})
