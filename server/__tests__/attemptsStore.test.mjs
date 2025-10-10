import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { initAttemptsStore, addAttempt, getAttempts, getAttempt, getAllAttempts } from '../attemptsStore.js'
import { QUESTION_KEYS } from '../questions.js'
import { useTestDatabase, resetData, disconnectTestDatabase } from './prismaTestUtils.mjs'

describe('attemptsStore', () => {
  const email = 'user@example.com'
  const valueKey = Object.keys(QUESTION_KEYS)[0]
  let prisma

  beforeAll(async () => {
    prisma = await useTestDatabase('attempts-store')
    await initAttemptsStore()
  })

  afterAll(async () => {
    await disconnectTestDatabase()
  })

  beforeEach(async () => {
    await resetData(prisma)
    await prisma.user.create({ data: { id: 'u1', email, hash: 'hash' } })
  })

  it('adds attempt with string nanoid id', async () => {
    const subset = QUESTION_KEYS[valueKey].slice(0, 3)
    const { attempt } = await addAttempt(email, valueKey, subset)
    expect(typeof attempt.id).toBe('string')
    expect(attempt.id.length).toBeGreaterThanOrEqual(6)
    expect(attempt.result.total).toBe(QUESTION_KEYS[valueKey].length)
  })

  it('second attempt has different id', async () => {
    const { attempt: first } = await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    const { attempt: second } = await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    expect(second.id).not.toBe(first.id)
  })

  it('getAttempts returns array with attempts', async () => {
    await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    const attempts = await getAttempts(email, valueKey)
    expect(attempts.length).toBe(1)
  })

  it('getAttempt returns specific attempt', async () => {
    await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    const { attempt: second } = await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    const fetched = await getAttempt(email, valueKey, second.id)
    expect(fetched.id).toBe(second.id)
  })

  it('getAllAttempts groups by valueKey', async () => {
    await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    await addAttempt(email, valueKey, QUESTION_KEYS[valueKey].slice(0, 3))
    const all = await getAllAttempts(email)
    expect(Object.keys(all)).toContain(valueKey)
  })
})
