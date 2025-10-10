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
})
