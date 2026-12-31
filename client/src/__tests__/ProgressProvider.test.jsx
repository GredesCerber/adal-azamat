import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useEffect } from 'react'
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

describe('ProgressProvider keeps students apart', () => {
  const session = (name) => localStorage.setItem('adalazamat.session', JSON.stringify({ email: `${name}@example.com`, serverToken: name }))
  const nothing = { completedTaskIds: [], passedTestKeys: [], lastPath: '/' }
  // As the server gets it: JSON leaves out what is undefined.
  const sent = (save) => save.mock.calls.map((args) => JSON.parse(JSON.stringify(args)))
  let renders

  // Like the Activities page, which notes its path on every change of student.
  const usePage = () => {
    const all = { ...useAuth(), ...useProgress() }
    const { setLastPath } = all
    useEffect(() => { setLastPath('/activities') }, [setLastPath])
    renders.push({ email: all.user?.email, ids: all.progress.completedTaskIds })
    return all
  }

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.useFakeTimers()
    renders = []
    session('a')
    vi.spyOn(api, 'me').mockResolvedValue({ user: { email: 'a@example.com' } })
    vi.spyOn(api, 'login').mockResolvedValue({ token: 'b', user: { email: 'b@example.com' } })
  })
  afterEach(() => { vi.useRealTimers() })

  it('starts empty after a switch without signing out and saves only the own progress', async () => {
    let answer
    vi.spyOn(api, 'getProgress').mockResolvedValueOnce({ ...nothing, completedTaskIds: [1, 3], lastPath: '/activities' })
      .mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
    const save = vi.spyOn(api, 'saveProgress').mockResolvedValue({ ok: true })
    const { result } = renderHook(usePage, { wrapper })
    await tick(0)
    expect(result.current.progress.completedTaskIds).toEqual([1, 3])
    const previous = result.current
    await act(() => result.current.login('b@example.com', 'demo-pass-123'))
    act(() => result.current.markTaskCompleted(5))
    act(() => previous.addPassedTestKey('labor')) // a late answer to the previous student's page
    await tick(60_000)
    expect(renders.filter(({ email, ids }) => email === 'b@example.com' && ids.some((id) => id !== 5))).toEqual([])
    // What was done before the load is saved at once, without the path: it would replace the saved one.
    const early = [{ completedTaskIds: [5], passedTestKeys: [] }, 'b@example.com']
    expect(sent(save)).toEqual([early])
    answer({ ...nothing, completedTaskIds: [2] })
    await tick(60_000)
    const own = { completedTaskIds: [2, 5], lastPath: '/activities', passedTestKeys: [] }
    expect(result.current.progress).toEqual(own)
    expect(sent(save)).toEqual([early, [own, 'b@example.com']])
  })

  it('keeps a task done during a load that never ends when the student signs out', async () => {
    vi.spyOn(api, 'getProgress').mockImplementation(() => new Promise(() => {}))
    const save = vi.spyOn(api, 'saveProgress').mockResolvedValue({ ok: true })
    const { result } = renderHook(usePage, { wrapper })
    await tick(0)
    expect(save).not.toHaveBeenCalled()
    act(() => result.current.markTaskCompleted(4))
    await tick(0)
    act(() => result.current.logout())
    await tick(60_000)
    expect(sent(save)).toEqual([[{ completedTaskIds: [4], passedTestKeys: [] }, 'a@example.com']])
  })

  it('after a failed load saves only what was done meanwhile, repeats the load and then saves everything', async () => {
    const load = vi.spyOn(api, 'getProgress').mockRejectedValue(outage())
    const save = vi.spyOn(api, 'saveProgress').mockResolvedValue({ ok: true })
    const { result } = renderHook(usePage, { wrapper })
    await tick(0)
    act(() => result.current.markTaskCompleted(4))
    await tick(60_000)
    expect(result.current.progress.completedTaskIds).toEqual([4])
    expect(sent(save)).toEqual([[{ completedTaskIds: [4], passedTestKeys: [] }, 'a@example.com']])
    expect(load.mock.calls.length).toBeLessThan(9)
    load.mockResolvedValue({ ...nothing, completedTaskIds: [1] })
    await tick(30_000)
    expect(result.current.progress.completedTaskIds).toEqual([1, 4])
    expect(save.mock.calls.map(([body]) => body.completedTaskIds)).toEqual([[4], [1, 4]])
  })

  describe('before the server has confirmed the saved session', () => {
    let save
    beforeEach(() => {
      api.me.mockRejectedValue(outage())
      vi.spyOn(api, 'getProgress').mockResolvedValue({ ...nothing, completedTaskIds: [1] })
      save = vi.spyOn(api, 'saveProgress').mockResolvedValue({ ok: true })
    })

    it('keeps a task done meanwhile and saves it once the same student is confirmed', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(4))
      await tick(5_000)
      expect(result.current.user).toBeNull()
      expect(save).not.toHaveBeenCalled()
      api.me.mockResolvedValue({ user: { email: 'a@example.com' } })
      await tick(30_000)
      expect(result.current.progress.completedTaskIds).toEqual([1, 4])
      expect(renders.filter(({ email, ids }) => email && !ids.includes(4))).toEqual([])
      expect(save.mock.calls.every(([, email]) => email === 'a@example.com')).toBe(true)
      expect(save.mock.lastCall[0].completedTaskIds).toEqual([1, 4])
    })

    it('keeps it for a student whose session has ended and who signs in again', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(4))
      api.me.mockRejectedValue(Object.assign(new Error('Unauthorized'), { status: 401 }))
      await tick(30_000)
      expect(localStorage.getItem('adalazamat.session')).toBeNull()
      act(() => result.current.markTaskCompleted(5)) // done signed out: nobody's
      api.login.mockResolvedValue({ token: 'a2', user: { email: 'a@example.com' } })
      await act(() => result.current.login('a@example.com', 'demo-pass-123'))
      await tick(0)
      expect(result.current.progress.completedTaskIds).toEqual([1, 4])
      expect(save.mock.lastCall[0].completedTaskIds).toEqual([1, 4])
    })

    it('never gives it to another student who signs in', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(4))
      await act(() => result.current.login('b@example.com', 'demo-pass-123'))
      await tick(60_000)
      expect(result.current.progress.completedTaskIds).toEqual([1])
      expect(renders.filter(({ email, ids }) => email && ids.includes(4))).toEqual([])
      expect(save.mock.calls.filter(([body]) => body.completedTaskIds.includes(4))).toEqual([])
    })

    it('does not take a task for a student who signed in in another tab meanwhile', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      session('b')
      act(() => result.current.markTaskCompleted(4))
      await act(() => result.current.login('b@example.com', 'demo-pass-123'))
      await tick(0)
      expect(result.current.progress.completedTaskIds).toEqual([1])
    })

    it('confirms the student also after the same student signed in again in another tab', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(4))
      localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: 'a2' }))
      api.me.mockResolvedValue({ user: { email: 'a@example.com' } })
      await tick(30_000)
      expect(result.current.user?.email).toBe('a@example.com')
      expect(save.mock.lastCall?.[0].completedTaskIds).toEqual([1, 4])
    })
  })

  it('keeps a task whose save was refused because the session had ended until the same student signs in again', async () => {
    vi.spyOn(api, 'getProgress').mockResolvedValue({ ...nothing, completedTaskIds: [1] })
    const save = vi.spyOn(api, 'saveProgress').mockImplementationOnce(async () => {
      localStorage.clear()
      window.dispatchEvent(new CustomEvent('adalazamat:unauthorized'))
      throw Object.assign(new Error('Unauthorized'), { status: 401 })
    }).mockResolvedValue({ ok: true })
    const { result } = renderHook(() => ({ ...useAuth(), ...useProgress() }), { wrapper })
    await tick(0)
    act(() => result.current.markTaskCompleted(4))
    await tick(0)
    expect(result.current.user).toBeNull()
    expect(result.current.progress.completedTaskIds).toEqual([])
    api.login.mockResolvedValue({ token: 'a2', user: { email: 'a@example.com' } })
    await act(() => result.current.login('a@example.com', 'demo-pass-123'))
    await tick(0)
    expect(result.current.progress.completedTaskIds).toEqual([1, 4])
    expect(save.mock.lastCall).toEqual([expect.objectContaining({ completedTaskIds: [1, 4] }), 'a@example.com'])
  })

  describe('in two tabs', () => {
    const notify = () => act(() => { window.dispatchEvent(new StorageEvent('storage')) })
    let requests
    beforeEach(() => {
      requests = []
      vi.spyOn(global, 'fetch').mockImplementation(async (_url, { method = 'GET', headers }) => {
        requests.push(`${method} ${headers.get('Authorization')}`)
        return new Response(JSON.stringify(method === 'GET' ? { ...nothing, completedTaskIds: [1], lastPath: '/activities' } : { ok: true }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        })
      })
    })

    it('never saves with the session that another student began in the other tab', async () => {
      const { result } = renderHook(usePage, { wrapper })
      await tick(0)
      act(() => result.current.markTaskCompleted(2))
      await tick(0)
      session('b')
      act(() => result.current.markTaskCompleted(3))
      await tick(60_000)
      expect(requests).toEqual(['GET Bearer a', 'POST Bearer a'])
      expect(result.current.user).toBeNull()
      expect(JSON.parse(localStorage.getItem('adalazamat.session')).serverToken).toBe('b')
    })

    it.each([['another student signs in', () => session('b')], ['the student signs out', () => localStorage.clear()],
      ['the same student signs in again', () => session('a'), 'a@example.com'],
      ['the same student signs out and in again', () => { localStorage.clear(); notify(); session('a') }, 'a@example.com']])(
      'follows the other tab when %s', async (_name, change, email) => {
        const { result } = renderHook(usePage, { wrapper })
        await tick(0)
        change()
        notify()
        await tick(0)
        expect(result.current.user?.email).toBe(email)
        expect(result.current.progress.completedTaskIds).toEqual(email ? [1] : [])
      })
  })
})
