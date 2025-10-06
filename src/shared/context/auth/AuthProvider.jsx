import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../../../api.js'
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

async function sha256(text) {
  if (window.crypto?.subtle) {
    const enc = new TextEncoder(); const data = enc.encode(text); const hash = await window.crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('')
  }
  return `sha256_${btoa(unescape(encodeURIComponent(text)))}`
}

const AuthContext = createContext({ user: null, registering: false, loggingIn: false, register: async () => {}, login: async () => {}, logout: () => {} })

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  useEffect(() => {
    const session = loadSession(); if (!session) return
    if (session.serverToken) {
      api.me().then(res => { if (res?.user) { const u = res.user; setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic }) } }).catch(() => { localStorage.removeItem(SESSION_KEY) })
      return
    }
    if (session?.email) { const users = loadUsers(); const u = users[session.email]; if (u) setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic }) }
  }, [])

  const register = useCallback(async (email, password, profile = {}) => {
    setRegistering(true)
    try {
      try {
        const payload = { email: email.trim().toLowerCase(), password, firstName: profile.firstName||'', lastName: profile.lastName||'', patronymic: profile.patronymic||'' }
        const { token, user: serverUser } = await api.register(payload)
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        return { ok: true }
      } catch {}
      email = email.trim().toLowerCase()
      const allowedDomains = ['gmail.com','mail.ru']
      const parts = email.split('@'); if (parts.length !== 2 || !allowedDomains.includes(parts[1])) throw new Error('Email должен быть на gmail.com или mail.ru')
      const users = loadUsers(); if (users[email]) throw new Error('User already exists')
      const salt = Math.random().toString(36).slice(2); const hash = await sha256(password + ':' + salt)
      const { firstName, lastName, patronymic, fullName: directFull } = profile
      const fullName = directFull || [lastName, firstName, patronymic].filter(Boolean).join(' ').replace(/\s+/g,' ').trim()
      users[email] = { email, fullName, firstName: firstName||'', lastName: lastName||'', patronymic: patronymic||'', salt, hash }
      saveUsers(users); saveSession(email, null)
      setUser({ email, fullName, firstName: firstName||'', lastName: lastName||'', patronymic: patronymic||'' })
      try {
        const raw = localStorage.getItem(PROGRESS_KEY)
        if (raw) { const all = JSON.parse(raw); const anon = all['anonymous'] || { completedTaskIds: [], lastPath: '/' }; const userP = all[email] || { completedTaskIds: [], lastPath: '/' }; const mergedIds = Array.from(new Set([...(userP.completedTaskIds||[]), ...(anon.completedTaskIds||[])])); const lastPath = userP.lastPath && userP.lastPath !== '/' ? userP.lastPath : (anon.lastPath||'/'); all[email] = { completedTaskIds: mergedIds, lastPath }; localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)) }
      } catch {}
      return { ok: true }
    } catch (e) { return { ok: false, error: e.message || String(e) } } finally { setRegistering(false) }
  }, [])

  const login = useCallback(async (email, password) => {
    setLoggingIn(true)
    try {
      try {
        const { token, user: serverUser } = await api.login({ email: email.trim().toLowerCase(), password })
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        return { ok: true }
      } catch {}
      email = email.trim().toLowerCase(); const users = loadUsers(); const u = users[email]; if (!u) throw new Error('User not found')
      const hash = await sha256(password + ':' + u.salt); if (hash !== u.hash) throw new Error('Invalid password')
      saveSession(email, null)
      setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic })
      try {
        const raw = localStorage.getItem(PROGRESS_KEY)
        if (raw) { const all = JSON.parse(raw); const anon = all['anonymous'] || { completedTaskIds: [], lastPath: '/' }; const userP = all[email] || { completedTaskIds: [], lastPath: '/' }; const mergedIds = Array.from(new Set([...(userP.completedTaskIds||[]), ...(anon.completedTaskIds||[])])); const lastPath = userP.lastPath && userP.lastPath !== '/' ? userP.lastPath : (anon.lastPath||'/'); all[email] = { completedTaskIds: mergedIds, lastPath }; localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)) }
      } catch {}
      return { ok: true }
    } catch (e) { return { ok: false, error: e.message || String(e) } } finally { setLoggingIn(false) }
  }, [])

  const logout = useCallback(() => { localStorage.removeItem(SESSION_KEY); setUser(null) }, [])

  const value = useMemo(() => ({ user, registering, loggingIn, register, login, logout }), [user, registering, loggingIn, register, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
export function RequireAuth({ children, fallback = null }) { const { user } = useAuth(); if (!user) return fallback; return children }
