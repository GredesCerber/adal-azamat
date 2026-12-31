import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthProvider } from '../shared/context/auth/AuthProvider.jsx'
import { ProgressProvider, useProgress } from '../shared/context/progress/ProgressProvider.jsx'
import { api } from '../api.js'

const wrapper = ({ children }) => <AuthProvider><ProgressProvider>{children}</ProgressProvider></AuthProvider>
const tick = (ms) => act(() => vi.advanceTimersByTimeAsync(ms))
const outage = () => Object.assign(new Error('Bad Gateway'), { status: 502 })

describe('ProgressProvider while saving fails', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.useFakeTimers()
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: 't' }))
    vi.spyOn(api, 'me').mockResolvedValue({ user: { email: 'a@example.com' } })
    vi.spyOn(api, 'getProgress').mockResolvedValue({ completedTaskIds: [], passedTestKeys: [], lastPath: '/' })
  })
  afterEach(() => { vi.useRealTimers() })

  it('repeats the save with a growing delay until it works', async () => {
    const save = vi.spyOn(api, 'saveProgress').mockRejectedValue(outage())
    const { result } = renderHook(() => useProgress(), { wrapper })
    await tick(0)
    act(() => result.current.markTaskCompleted(1))
    await tick(60_000)
    expect(save.mock.calls.length).toBeGreaterThan(3)
    expect(save.mock.calls.length).toBeLessThan(9)
    save.mockResolvedValue({ ok: true })
    await tick(30_000)
    const calls = save.mock.calls.length
    expect(save.mock.lastCall[0].completedTaskIds).toEqual([1])
    await tick(60_000)
    expect(save).toHaveBeenCalledTimes(calls)
  })

  it('does not replace a newer change with the one that failed', async () => {
    let fail
    const save = vi.spyOn(api, 'saveProgress').mockImplementationOnce(() => new Promise((_, reject) => { fail = reject }))
      .mockResolvedValue({ ok: true })
    const { result } = renderHook(() => useProgress(), { wrapper })
    await tick(0)
    act(() => result.current.markTaskCompleted(1))
    await tick(0)
    act(() => result.current.markTaskCompleted(2))
    fail(outage())
    await tick(5_000)
    expect(save.mock.lastCall[0].completedTaskIds).toEqual([1, 2])
  })
})
