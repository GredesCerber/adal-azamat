import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../../../api.js'
import { errorKey } from '../../../i18n.jsx'
import { STORAGE_KEYS } from '../../../shared/constants/storageKeys.js'

const USERS_KEY = STORAGE_KEYS.USERS
const SESSION_KEY = STORAGE_KEYS.SESSION
const PROGRESS_KEY = STORAGE_KEYS.PROGRESS

function loadUsers() {
  try { const raw = localStorage.getItem(USERS_KEY); return raw ? JSON.parse(raw) : {} } catch { return {} }
}
function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)) }
function saveSession(email, serverToken = null) { localStorage.setItem(SESSION_KEY, JSON.stringify({ email, serverToken })) }
function loadSession() { try { const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) : null } catch { return null } }

// The browser-only account is a fallback for an unreachable server. When the server
// answers with a refusal (4xx), its message has to reach the user.
const isRefusal = (e) => e?.status >= 400 && e.status < 500

// Same shape as a refusal from the API, so the pages translate both by code.
const refusal = (code) => Object.assign(new Error(code), { status: 400, data: { code } })

async function sha256(text) {
  if (window.crypto?.subtle) {
    const enc = new TextEncoder(); const data = enc.encode(text); const hash = await window.crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('')
  }
  return `sha256_${btoa(unescape(encodeURIComponent(text)))}`
}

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
    const session = loadSession(); if (!session) return
    if (session.serverToken) {
      let timer
      let stopped = false
      const isCurrent = () => !stopped && loadSession()?.serverToken === session.serverToken
      // Only the server can end a session. While it is unreachable the token stays and is tried again.
      const restore = (delay) => {
        if (!isCurrent()) return
        api.me().then(res => { if (isCurrent() && res?.user) { const u = res.user; setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic }) } }).catch((e) => {
          if (!isCurrent()) return
          if (e?.status === 401 || e?.status === 404) localStorage.removeItem(SESSION_KEY)
          else timer = setTimeout(restore, delay, Math.min(delay * 2, 30_000))
        })
      }
      restore(1000)
      return () => { stopped = true; clearTimeout(timer) }
    }
    if (session?.email) { const users = loadUsers(); const u = users[session.email]; if (u) setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic }) }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleUnauthorized = () => { setUser(null) }
    window.addEventListener('adalazamat:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('adalazamat:unauthorized', handleUnauthorized)
  }, [])

  const register = useCallback(async (email, password, profile = {}) => {
    setRegistering(true)
    try {
      try {
        const payload = { email: email.trim().toLowerCase(), password, firstName: profile.firstName||'', lastName: profile.lastName||'', patronymic: profile.patronymic||'' }
        const { token, user: serverUser } = await api.register(payload)
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        mergeAnonymousProgress(serverUser.email)
        return { ok: true }
      } catch (e) { if (isRefusal(e)) throw e }
      email = email.trim().toLowerCase()
    // Minimal validation: only require presence of '@'
    if (!email.includes('@')) throw refusal('EMAIL_FORMAT')
      const users = loadUsers(); if (users[email]) throw refusal('EMAIL_TAKEN')
      const salt = Math.random().toString(36).slice(2); const hash = await sha256(password + ':' + salt)
      const { firstName, lastName, patronymic, fullName: directFull } = profile
      const fullName = directFull || [lastName, firstName, patronymic].filter(Boolean).join(' ').replace(/\s+/g,' ').trim()
      users[email] = { email, fullName, firstName: firstName||'', lastName: lastName||'', patronymic: patronymic||'', salt, hash }
      saveUsers(users); saveSession(email, null)
      setUser({ email, fullName, firstName: firstName||'', lastName: lastName||'', patronymic: patronymic||'' })
      mergeAnonymousProgress(email)
      return { ok: true }
    } catch (e) { return { ok: false, errorKey: errorKey(e) } } finally { setRegistering(false) }
  }, [])

  const login = useCallback(async (email, password) => {
    setLoggingIn(true)
    try {
      try {
        const { token, user: serverUser } = await api.login({ email: email.trim().toLowerCase(), password })
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        mergeAnonymousProgress(serverUser.email)
        return { ok: true }
      } catch (e) { if (isRefusal(e)) throw e }
  email = email.trim().toLowerCase(); const users = loadUsers(); const u = users[email]; if (!u) throw refusal('BAD_CREDENTIALS')
  const hash = await sha256(password + ':' + u.salt); if (hash !== u.hash) throw refusal('BAD_CREDENTIALS')
      saveSession(email, null)
      setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic })
      mergeAnonymousProgress(email)
      return { ok: true }
    } catch (e) { return { ok: false, errorKey: errorKey(e) } } finally { setLoggingIn(false) }
  }, [])

  const logout = useCallback(() => { localStorage.removeItem(SESSION_KEY); setUser(null) }, [])

  const value = useMemo(() => ({ user, registering, loggingIn, register, login, logout }), [user, registering, loggingIn, register, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
export function RequireAuth({ children, fallback = null }) { const { user } = useAuth(); if (!user) return fallback; return children }
