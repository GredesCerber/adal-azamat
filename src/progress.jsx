import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './auth.jsx'
import { api } from './api.js'

const KEY = 'adalazamat.progress'

function loadAll() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveAll(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

const ProgressContext = createContext({
  progress: { completedTaskIds: [], lastPath: '/' },
  markTaskCompleted: () => {},
  isTaskCompleted: () => false,
  setLastPath: () => {},
  reset: () => {},
})

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const [progress, setProgress] = useState({ completedTaskIds: [], lastPath: '/' })

  useEffect(() => {
    const load = async () => {
      if (import.meta.env.VITE_API_URL && user?.email) {
        try {
          const server = await api.getProgress()
          setProgress({ completedTaskIds: server.completedTaskIds || [], lastPath: server.lastPath || '/' })
          return
        } catch {}
      }
      const all = loadAll()
      const key = user?.email || 'anonymous'
      const p = all[key] || { completedTaskIds: [], lastPath: '/' }
      setProgress(p)
    }
    load()
  }, [user?.email])

  const persist = useCallback(async (next) => {
    if (import.meta.env.VITE_API_URL && user?.email) {
      try { await api.saveProgress(next) } catch {}
    }
    const all = loadAll()
    const key = user?.email || 'anonymous'
    all[key] = next
    saveAll(all)
  }, [user?.email])

  const markTaskCompleted = useCallback((taskId) => {
    setProgress((prev) => {
      if (prev.completedTaskIds.includes(taskId)) return prev
      const next = { ...prev, completedTaskIds: [...prev.completedTaskIds, taskId] }
      persist(next)
      return next
    })
  }, [persist])

  const isTaskCompleted = useCallback((taskId) => progress.completedTaskIds.includes(taskId), [progress.completedTaskIds])

  const setLastPath = useCallback((path) => {
    setProgress((prev) => {
      const next = { ...prev, lastPath: path }
      persist(next)
      return next
    })
  }, [persist])

  const reset = useCallback(() => {
    const next = { completedTaskIds: [], lastPath: '/' }
    setProgress(next)
    persist(next)
  }, [persist])

  const value = useMemo(() => ({ progress, markTaskCompleted, isTaskCompleted, setLastPath, reset }), [progress, markTaskCompleted, isTaskCompleted, setLastPath, reset])

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  return useContext(ProgressContext)
}
