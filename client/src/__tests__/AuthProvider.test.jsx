import { describe, it, expect, vi, beforeEach } from 'vitest'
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
    vi.spyOn(api, 'register').mockRejectedValue(refusal(400, 'Email уже зарегистрирован'))
    const { result } = renderHook(() => useAuth(), { wrapper })
    let res
    await act(async () => { res = await result.current.register('a@example.com', 'demo-pass-123') })
    expect(res).toEqual({ ok: false, error: 'Email уже зарегистрирован' })
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem('adalazamat.users')).toBeNull()
  })

  it('shows the server message for a refused login', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(refusal(429, 'Too Many Requests'))
    const { result } = renderHook(() => useAuth(), { wrapper })
    let res
    await act(async () => { res = await result.current.login('a@example.com', 'demo-pass-123') })
    expect(res).toEqual({ ok: false, error: 'Too Many Requests' })
  })
})
