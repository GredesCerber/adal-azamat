import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { initProgressStore, getProgress, updateProgress } from '../progressStore.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

describe('progressStore', () => {
  const email = 'user@example.com'
  let prisma

  beforeAll(async () => {
    prisma = await useTestDatabase('progress-store')
    await initProgressStore()
  })

  afterAll(async () => {
    await disconnectTestDatabase()
  })

  beforeEach(async () => {
    await resetData(prisma)
  })

  it('returns default structure when empty', async () => {
    const progress = await getProgress(email)
    expect(progress.completedTaskIds).toEqual([])
    expect(progress.lastPath).toBe('/')
  })

  it('merges completedTaskIds without duplicates', async () => {
    await prisma.user.create({ data: { id: 'u1', email, hash: 'hash' } })
    await updateProgress(email, { completedTaskIds: ['a','b'], lastPath: '/v1' })
    await updateProgress(email, { completedTaskIds: ['b','c'] })
    const progress = await getProgress(email)
    expect(progress.completedTaskIds.sort()).toEqual(['a','b','c'])
    expect(progress.lastPath).toBe('/v1')
  })

  it('updates lastPath when provided', async () => {
    await prisma.user.create({ data: { id: 'u1', email, hash: 'hash' } })
    await updateProgress(email, { completedTaskIds: ['x'], lastPath: '/first' })
    await updateProgress(email, { completedTaskIds: [], lastPath: '/second' })
    const progress = await getProgress(email)
    expect(progress.lastPath).toBe('/second')
  })

  it('keeps every change when updates come in at once, also after a failed one', async () => {
    await prisma.user.create({ data: { id: 'u1', email, hash: 'hash' } })
    const failed = updateProgress('ghost@example.com', { passedTestKeys: ['x'] })
    const updates = ['a','b','c','d'].map((key) => updateProgress(email, { passedTestKeys: [key] }))
    await expect(failed).rejects.toThrow()
    await Promise.all(updates)
    expect((await getProgress(email)).passedTestKeys.sort()).toEqual(['a','b','c','d'])
  })
})
