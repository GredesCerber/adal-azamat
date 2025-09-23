import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const USERS_KEY = 'adalazamat.users'
const SESSION_KEY = 'adalazamat.session'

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

function saveSession(email) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email }))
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
    if (session?.email) {
      const users = loadUsers()
      const u = users[session.email]
      if (u) setUser({ email: u.email, fullName: u.fullName })
    }
  }, [])

  const register = useCallback(async (fullName, email, password) => {
    setRegistering(true)
    try {
      email = email.trim().toLowerCase()
      const users = loadUsers()
      if (users[email]) {
        throw new Error('User already exists')
      }
      const salt = Math.random().toString(36).slice(2)
      const hash = await sha256(password + ':' + salt)
      users[email] = { email, fullName, salt, hash }
      saveUsers(users)
      saveSession(email)
      setUser({ email, fullName })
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
      email = email.trim().toLowerCase()
      const users = loadUsers()
      const u = users[email]
      if (!u) throw new Error('User not found')
      const hash = await sha256(password + ':' + u.salt)
      if (hash !== u.hash) throw new Error('Invalid password')
      saveSession(email)
      setUser({ email: u.email, fullName: u.fullName })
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
