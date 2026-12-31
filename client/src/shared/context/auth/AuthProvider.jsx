import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../../../api.js'
import { errorKey } from '../../../i18n.jsx'
import { STORAGE_KEYS } from '../../../shared/constants/storageKeys.js'

const USERS_KEY = STORAGE_KEYS.USERS
const SESSION_KEY = STORAGE_KEYS.SESSION
const PROGRESS_KEY = STORAGE_KEYS.PROGRESS

function saveSession(email, serverToken) { localStorage.setItem(SESSION_KEY, JSON.stringify({ email, serverToken })) }
export function loadSession() { try { const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) : null } catch { return null } }

const AuthContext = createContext({ user: null, registering: false, loggingIn: false, register: async () => {}, login: async () => {}, logout: () => {} })

function mergeAnonymousProgress(email) {
  if (!email) return
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return
    const all = JSON.parse(raw) || {}
    const anon = all.anonymous || { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
    const userP = all[email] || { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
    const mergedIds = Array.from(new Set([...(userP.completedTaskIds || []), ...(anon.completedTaskIds || [])]))
    const mergedTests = Array.from(new Set([...(userP.passedTestKeys || []), ...(anon.passedTestKeys || [])]))
    const lastPath = userP.lastPath && userP.lastPath !== '/' ? userP.lastPath : (anon.lastPath || '/')
    all[email] = { completedTaskIds: mergedIds, lastPath, passedTestKeys: mergedTests }
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all))
  } catch (error) {
    console.debug('[auth] merge anonymous progress failed', error)
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  useEffect(() => {
    // Accounts live only on the server. Earlier versions could also keep one in the browser:
    // its record and its session, which has no token, are removed.
    try { localStorage.removeItem(USERS_KEY) } catch { /* storage blocked */ }
    const session = loadSession(); if (!session) return
    if (session.serverToken) {
      let timer
      let stopped = false
      // Only the server can end a session. While it is unreachable the token stays and is tried again,
      // also with a newer one: the same student may have signed in again in another tab.
      const restore = (delay) => {
        const { email, serverToken } = loadSession() || {}
        if (stopped || email !== session.email) return
        api.me().then(res => {
          const u = res?.user
          if (stopped || !u || loadSession()?.email !== u.email) return
          setUser(prev => (prev?.email === u.email ? prev : { email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic }))
        }).catch((e) => {
          if (stopped) return
          if ((e?.status === 401 || e?.status === 404) && loadSession()?.serverToken === serverToken) localStorage.removeItem(SESSION_KEY)
          else timer = setTimeout(restore, delay, Math.min(delay * 2, 30_000))
        })
      }
      restore(1000)
      return () => { stopped = true; clearTimeout(timer) }
    }
    localStorage.removeItem(SESSION_KEY)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    // Signed out here once the saved session is gone or another student's, and back in when the
    // same student returns: all tabs share it, and `storage` tells that another tab changed it.
    let last = null
    const checkSession = () => { setUser((prev) => { last = prev ?? last; return last?.email === loadSession()?.email ? last : null }) }
    window.addEventListener('adalazamat:unauthorized', checkSession)
    window.addEventListener('storage', checkSession)
    return () => {
      window.removeEventListener('adalazamat:unauthorized', checkSession)
      window.removeEventListener('storage', checkSession)
    }
  }, [])

  const register = useCallback(async (email, password, profile = {}) => {
    setRegistering(true)
    try {
      const payload = { email: email.trim().toLowerCase(), password, firstName: profile.firstName||'', lastName: profile.lastName||'', patronymic: profile.patronymic||'' }
      const { token, user: serverUser } = await api.register(payload)
      saveSession(serverUser.email, token)
      setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
      mergeAnonymousProgress(serverUser.email)
      return { ok: true }
    } catch (e) { return { ok: false, errorKey: errorKey(e) } } finally { setRegistering(false) }
  }, [])

  const login = useCallback(async (email, password) => {
    setLoggingIn(true)
    try {
      const { token, user: serverUser } = await api.login({ email: email.trim().toLowerCase(), password })
      const previous = loadSession()?.email
      saveSession(serverUser.email, token)
      setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
      mergeAnonymousProgress(serverUser.email)
      return { ok: true, switched: Boolean(previous) && previous !== serverUser.email }
    } catch (e) { return { ok: false, errorKey: errorKey(e) } } finally { setLoggingIn(false) }
  }, [])

  const logout = useCallback(() => { localStorage.removeItem(SESSION_KEY); setUser(null) }, [])

  const value = useMemo(() => ({ user, registering, loggingIn, register, login, logout }), [user, registering, loggingIn, register, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
export function RequireAuth({ children, fallback = null }) { const { user } = useAuth(); if (!user) return fallback; return children }
