import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

vi.mock('../../../api.js', () => ({
  api: { getQuestions: vi.fn(), getTestAttempts: vi.fn(), saveTestAttempt: vi.fn() },
}))

import { api } from '../../../api.js'
import { useTestAttempts } from './useTestAttempts.js'

const user = { email: 'u@test' }

describe('useTestAttempts', () => {
  let addPassedTestKey
  beforeEach(() => {
    vi.clearAllMocks()
    addPassedTestKey = vi.fn()
    api.getQuestions.mockResolvedValue({ questions: [{ en: ['Q1', 'A', 'B'] }] })
    api.getTestAttempts.mockResolvedValue({ attempts: [] })
  })

  it('loads questions from the server and marks a test passed only on its score', async () => {
    const attempt = { id: 'a', result: { percent: 100 } }
    api.saveTestAttempt.mockResolvedValue({ attempt, attempts: [attempt] })
    const { result } = renderHook(() => useTestAttempts('labor', { user, addPassedTestKey }))
    await waitFor(() => expect(result.current.questions).toHaveLength(1))
    await act(() => result.current.submit([0]))
    expect(api.getTestAttempts).toHaveBeenCalledWith('labor', user.email)
    expect(api.saveTestAttempt).toHaveBeenCalledWith('labor', [0], user.email)
    expect(addPassedTestKey).toHaveBeenCalledWith('labor')
  })

  it('does not mark anything when the server cannot score', async () => {
    api.saveTestAttempt.mockRejectedValue(new Error('offline'))
    const { result } = renderHook(() => useTestAttempts('labor', { user, addPassedTestKey }))
    await waitFor(() => expect(result.current.loading).toBe(false))
    await expect(result.current.submit([0])).rejects.toThrow('offline')
    expect(addPassedTestKey).not.toHaveBeenCalled()
  })
})
