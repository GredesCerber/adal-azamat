import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthProvider, useAuth } from '../shared/context/auth/AuthProvider.jsx'
import { api } from '../api.js'

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>
const refusal = (status, message) => Object.assign(new Error(message), { status })

describe('AuthProvider when the server says no', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('shows the registration error instead of creating a browser-only account', async () => {
    vi.spyOn(api, 'register').mockRejectedValue(Object.assign(refusal(400, 'taken'), { data: { code: 'EMAIL_TAKEN' } }))
    const { result } = renderHook(() => useAuth(), { wrapper })
    let res
    await act(async () => { res = await result.current.register('a@example.com', 'demo-pass-123') })
    expect(res).toEqual({ ok: false, errorKey: 'errors.EMAIL_TAKEN' })
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem('adalazamat.users')).toBeNull()
  })

  it('shows why a login was refused', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(refusal(429, 'Too Many Requests'))
    const { result } = renderHook(() => useAuth(), { wrapper })
    let res
    await act(async () => { res = await result.current.login('a@example.com', 'demo-pass-123') })
    expect(res).toEqual({ ok: false, errorKey: 'errors.RATE_LIMIT' })
  })
})

describe('AuthProvider when the server is unreachable', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it.each([
    ['register', new TypeError('Failed to fetch')], ['register', refusal(502, 'Bad Gateway')],
    ['login', new TypeError('Failed to fetch')], ['login', refusal(500, 'Server error')],
  ])('%s asks to try again later and creates no account (%s)', async (action, failure) => {
    vi.spyOn(api, action).mockRejectedValue(failure)
    const { result } = renderHook(() => useAuth(), { wrapper })
    let res
    await act(async () => { res = await result.current[action]('a@example.com', 'demo-pass-123', { firstName: 'A' }) })
    expect(res).toEqual({ ok: false, errorKey: 'errors.OFFLINE' })
    expect(result.current.user).toBeNull()
    expect(localStorage).toHaveLength(0)
  })
})

describe('what AuthProvider keeps in the browser', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it.each(['register', 'login'])('only the session after %s', async (action) => {
    vi.spyOn(api, action).mockResolvedValue({ token: 't', user: { email: 'a@example.com' } })
    const { result } = renderHook(() => useAuth(), { wrapper })
    await act(async () => { await result.current[action]('a@example.com', 'demo-pass-123') })
    expect({ ...localStorage }).toEqual({ 'adalazamat.session': JSON.stringify({ email: 'a@example.com', serverToken: 't' }) })
  })

  it('removes an account saved by an earlier version, and nothing else', async () => {
    const progress = JSON.stringify({ 'a@example.com': { completedTaskIds: [1] } })
    localStorage.setItem('adalazamat.users', JSON.stringify({ 'a@example.com': { email: 'a@example.com' } }))
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: null }))
    localStorage.setItem('adalazamat.progress', progress)
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current.user).toBeNull()
    expect({ ...localStorage }).toEqual({ 'adalazamat.progress': progress })
  })
})

describe('AuthProvider with a saved session', () => {
  const token = () => JSON.parse(localStorage.getItem('adalazamat.session'))?.serverToken
  const tick = (ms) => act(() => vi.advanceTimersByTimeAsync(ms))

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.useFakeTimers()
    localStorage.setItem('adalazamat.session', JSON.stringify({ email: 'a@example.com', serverToken: 't' }))
  })
  afterEach(() => { vi.useRealTimers() })

  it.each([['a network failure', new TypeError('Failed to fetch')], ['a 502', refusal(502, 'Bad Gateway')]])(
    'keeps the student signed in through %s', async (_name, failure) => {
      const me = vi.spyOn(api, 'me').mockRejectedValue(failure)
      const { result } = renderHook(() => useAuth(), { wrapper })
      await tick(0)
      expect(token()).toBe('t')
      await tick(20_000)
      expect(me.mock.calls.length).toBeLessThan(7)
      me.mockResolvedValue({ user: { email: 'a@example.com' } })
      await tick(30_000)
      expect(result.current.user?.email).toBe('a@example.com')
      expect(token()).toBe('t')
    })

  it.each([401, 404])('ends the session when the server answers %i', async (status) => {
    const me = vi.spyOn(api, 'me').mockRejectedValue(refusal(status, 'no'))
    const { result } = renderHook(() => useAuth(), { wrapper })
    await tick(60_000)
    expect(token()).toBeUndefined()
    expect(result.current.user).toBeNull()
    expect(me).toHaveBeenCalledTimes(1)
  })
})
