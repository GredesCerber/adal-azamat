import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthProvider, useAuth } from '../shared/context/auth/AuthProvider.jsx'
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

  it('does not repeat a save that was refused because the session is over', async () => {
    const save = vi.spyOn(api, 'saveProgress').mockRejectedValue(Object.assign(new Error('Unauthorized'), { status: 401 }))
    const { result } = renderHook(() => useProgress(), { wrapper })
    await tick(0)
    act(() => result.current.markTaskCompleted(1))
    await tick(60_000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('does not show the next student the progress of the previous one', async () => {
    let answer
    api.getProgress.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
    vi.spyOn(api, 'login').mockResolvedValue({ token: 't2', user: { email: 'b@example.com' } })
    const { result } = renderHook(() => ({ ...useAuth(), ...useProgress() }), { wrapper })
    await tick(0)
    act(() => result.current.logout())
    await act(() => result.current.login('b@example.com', 'demo-pass-123'))
    await tick(0)
    answer({ completedTaskIds: [1], passedTestKeys: [], lastPath: '/' })
    await tick(0)
    expect(result.current.progress.completedTaskIds).toEqual([])
  })

  it.each([['fails', (save) => save.reject(outage())], ['succeeds', (save) => save.resolve({ ok: true })]])(
    'keeps the next student apart from a save that %s after the switch', async (_name, end) => {
      const saves = []
      vi.spyOn(api, 'saveProgress').mockImplementation((body) => new Promise((resolve, reject) => {
        saves.push({ ids: body.completedTaskIds, resolve, reject })
      }))
      vi.spyOn(api, 'login').mockResolvedValue({ token: 't2', user: { email: 'b@example.com' } })
      const { result } = renderHook(() => ({ ...useAuth(), ...useProgress() }), { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(1))
      await tick(0)
      act(() => result.current.logout())
      await act(() => result.current.login('b@example.com', 'demo-pass-123'))
      await tick(0)
      act(() => result.current.markTaskCompleted(2))
      await tick(0)
      act(() => result.current.markTaskCompleted(3))
      end(saves[0])
      await tick(60_000)
      // The first save of the second student is still open, so its next one waits.
      expect(saves.map((save) => save.ids)).toEqual([[1], [2]])
      saves[1].resolve({ ok: true })
      await tick(60_000)
      expect(saves.map((save) => save.ids)).toEqual([[1], [2], [2, 3]])
    })
})
