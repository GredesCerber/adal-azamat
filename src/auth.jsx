import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'

const USERS_KEY = 'adalazamat.users'
const SESSION_KEY = 'adalazamat.session'
const PROGRESS_KEY = 'adalazamat.progress'

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function saveSession(email, serverToken = null) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email, serverToken }))
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

async function sha256(text) {
  if (window.crypto && window.crypto.subtle) {
    const enc = new TextEncoder()
    const data = enc.encode(text)
    const hash = await window.crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }
  // Fallback (insecure, demo only)
  return `sha256_${btoa(unescape(encodeURIComponent(text)))}`
}

const AuthContext = createContext({
  user: null,
  registering: false,
  loggingIn: false,
  register: async () => {},
  login: async () => {},
  logout: () => {},
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [registering, setRegistering] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)

  useEffect(() => {
    const session = loadSession()
    if (!session) return
    // If we have a server token, restore user via API
    if (session.serverToken) {
      api.me().then((res) => {
        if (res?.user) {
          const u = res.user
          setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic })
        }
      }).catch(() => {
        // token invalid — clear session
        localStorage.removeItem(SESSION_KEY)
      })
      return
    }
    // Otherwise fallback to local demo store
    if (session?.email) {
      const users = loadUsers()
      const u = users[session.email]
      if (u) setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic })
    }
  }, [])

  const register = useCallback(async (fullNameOrFirst, email, password, extra = {}) => {
    setRegistering(true)
    try {
      // Try backend first; if it fails, fallback to local demo auth
      try {
        const payload = { email: email.trim().toLowerCase(), password, firstName: extra.firstName || '', lastName: extra.lastName || '', patronymic: extra.patronymic || '' }
        const { token, user: serverUser } = await api.register(payload)
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        return { ok: true }
      } catch (_) {
        // continue to local fallback
      }
      email = email.trim().toLowerCase()
      const allowedDomains = ['gmail.com', 'mail.ru']
      const parts = email.split('@')
      if (parts.length !== 2 || !allowedDomains.includes(parts[1])) {
        throw new Error('Email должен быть на gmail.com или mail.ru')
      }
      const users = loadUsers()
      if (users[email]) {
        throw new Error('User already exists')
      }
      const salt = Math.random().toString(36).slice(2)
      const hash = await sha256(password + ':' + salt)
      // Support both legacy single fullName param and new FIO fields passed via extra
      const { firstName, lastName, patronymic } = extra
      const fullName = firstName || lastName || patronymic
        ? [lastName, firstName, patronymic].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
        : String(fullNameOrFirst || '').trim()
      users[email] = { email, fullName, firstName: firstName || '', lastName: lastName || '', patronymic: patronymic || '', salt, hash }
      saveUsers(users)
  saveSession(email, null)
      setUser({ email, fullName, firstName: firstName || '', lastName: lastName || '', patronymic: patronymic || '' })
      // Migrate anonymous progress to this user
      try {
        const raw = localStorage.getItem(PROGRESS_KEY)
        if (raw) {
          const all = JSON.parse(raw)
          const anon = all['anonymous'] || { completedTaskIds: [], lastPath: '/' }
          const userP = all[email] || { completedTaskIds: [], lastPath: '/' }
          const mergedIds = Array.from(new Set([...(userP.completedTaskIds || []), ...(anon.completedTaskIds || [])]))
          const lastPath = userP.lastPath && userP.lastPath !== '/' ? userP.lastPath : (anon.lastPath || '/')
          all[email] = { completedTaskIds: mergedIds, lastPath }
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(all))
        }
      } catch {}
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e.message || String(e) }
    } finally {
      setRegistering(false)
    }
  }, [])

  const login = useCallback(async (email, password) => {
    setLoggingIn(true)
    try {
      // Try backend first; if it fails, fallback to local demo auth
      try {
        const { token, user: serverUser } = await api.login({ email: email.trim().toLowerCase(), password })
        saveSession(serverUser.email, token)
        setUser({ email: serverUser.email, fullName: serverUser.fullName, firstName: serverUser.firstName, lastName: serverUser.lastName, patronymic: serverUser.patronymic })
        return { ok: true }
      } catch (_) {
        // continue to local fallback
      }
      email = email.trim().toLowerCase()
      const users = loadUsers()
      const u = users[email]
      if (!u) throw new Error('User not found')
      const hash = await sha256(password + ':' + u.salt)
      if (hash !== u.hash) throw new Error('Invalid password')
  saveSession(email, null)
      setUser({ email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, patronymic: u.patronymic })
      // Migrate anonymous progress to this user on first login
      try {
        const raw = localStorage.getItem(PROGRESS_KEY)
        if (raw) {
          const all = JSON.parse(raw)
          const anon = all['anonymous'] || { completedTaskIds: [], lastPath: '/' }
          const userP = all[email] || { completedTaskIds: [], lastPath: '/' }
          const mergedIds = Array.from(new Set([...(userP.completedTaskIds || []), ...(anon.completedTaskIds || [])]))
          const lastPath = userP.lastPath && userP.lastPath !== '/' ? userP.lastPath : (anon.lastPath || '/')
          all[email] = { completedTaskIds: mergedIds, lastPath }
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(all))
        }
      } catch {}
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e.message || String(e) }
    } finally {
      setLoggingIn(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, registering, loggingIn, register, login, logout }), [user, registering, loggingIn, register, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

export function RequireAuth({ children, fallback = null }) {
  const { user } = useAuth()
  if (!user) return fallback
  return children
}
