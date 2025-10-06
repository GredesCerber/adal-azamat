import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

// Mock API before importing hook
vi.mock('../../../api.js', () => {
  return {
    api: {
      getAllTestAttempts: vi.fn(),
      getTestAttempts: vi.fn(),
      saveTestAttempt: vi.fn(),
    }
  }
})

import { api } from '../../../api.js'
import { useTestAttempts } from './useTestAttempts.js'

function wrapperProvider({ children }) { return children }
const nextTick = () => new Promise(r => setTimeout(r, 0))

// NOTE: Intentionally minimal smoke coverage to avoid timing flakiness.
// We only assert initial bootstrap wiring (API call + empty attempts) — deeper behaviors
// (save / offline synthesis) are exercised indirectly in higher-level integration tests.

describe('useTestAttempts (smoke)', () => {
  const valueKey = 'labor'
  const questions = [
    { q: 'Q1', options: ['A','B'], correct: 0 },
    { q: 'Q2', options: ['C','D'], correct: 1 },
  ]
  let addPassedTestKey

  beforeEach(() => {
    addPassedTestKey = vi.fn()
    vi.clearAllMocks()
  })

  it('bootstraps with empty attempts', async () => {
    api.getAllTestAttempts.mockResolvedValue({ attempts: {} })
    api.getTestAttempts.mockResolvedValue({ attempts: [] })
    const { result } = renderHook(() => useTestAttempts(valueKey, questions, [], { user: { email: 'u@test' }, addPassedTestKey }), { wrapper: wrapperProvider })
    await waitFor(() => expect(api.getAllTestAttempts).toHaveBeenCalledTimes(1))
    expect(result.current.attempts).toEqual([])
    expect(result.current.offlineMode).toBe(false)
  })
})
