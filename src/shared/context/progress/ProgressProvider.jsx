import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../../context/auth/AuthProvider.jsx'
import { api } from '../../../api.js'

const ProgressContext = createContext({
  progress: { completedTaskIds: [], lastPath: '/', passedTestKeys: [] },
  markTaskCompleted: () => {},
  isTaskCompleted: () => false,
  setLastPath: () => {},
  reset: () => {},
  isTestPassed: () => false,
  addPassedTestKey: () => {},
})

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const [progress, setProgress] = useState({ completedTaskIds: [], lastPath: '/', passedTestKeys: [] })

  useEffect(() => {
    const load = async () => {
      if (!user?.email) { setProgress({ completedTaskIds: [], lastPath: '/' }); return }
      try {
        const server = await api.getProgress()
        setProgress({
          completedTaskIds: server.completedTaskIds || [],
          lastPath: server.lastPath || '/',
          passedTestKeys: server.passedTestKeys || [],
        })
      } catch (e) {
        console.debug('[progress] failed to fetch server progress', e)
        setProgress({ completedTaskIds: [], lastPath: '/' })
      }
    }
    load()
  }, [user?.email])

  // Dedup + throttle logic via refs (avoid re-renders):
  // lastPersistedRef keeps the last snapshot successfully saved to server.
  // inFlightRef prevents overlapping identical requests.
  const lastPersistedRef = useRef(null)
  const inFlightRef = useRef(false)

  // Reset snapshot when user changes (logout / login another user)
  useEffect(() => { lastPersistedRef.current = null; inFlightRef.current = false }, [user?.email])

  const persist = useCallback(async (next) => {
    if (!user?.email) return
    const prev = lastPersistedRef.current
    if (prev &&
      prev.lastPath === next.lastPath &&
      Array.isArray(prev.completedTaskIds) && Array.isArray(next.completedTaskIds) &&
      Array.isArray(prev.passedTestKeys) && Array.isArray(next.passedTestKeys) &&
      prev.completedTaskIds.length === next.completedTaskIds.length &&
      prev.passedTestKeys.length === next.passedTestKeys.length &&
      prev.completedTaskIds.every((v, i) => v === next.completedTaskIds[i]) &&
      prev.passedTestKeys.every((v, i) => v === next.passedTestKeys[i])
    ) {
      return // no diff
    }
    if (inFlightRef.current) {
      // Avoid queue explosion: simply skip; a subsequent state change will trigger persist again.
      return
    }
    inFlightRef.current = true
    try {
      await api.saveProgress(next)
      lastPersistedRef.current = {
        completedTaskIds: [...next.completedTaskIds],
        lastPath: next.lastPath,
        passedTestKeys: [...(next.passedTestKeys || [])]
      }
    } catch (e) {
      console.debug('[progress] save failed', e)
    } finally {
      inFlightRef.current = false
    }
  }, [user?.email])

  const markTaskCompleted = useCallback((taskId) => {
    setProgress(prev => {
      if (prev.completedTaskIds.includes(taskId)) return prev
      const next = { ...prev, completedTaskIds: [...prev.completedTaskIds, taskId] }
      persist(next)
      return next
    })
  }, [persist])

  const isTaskCompleted = useCallback((taskId) => progress.completedTaskIds.includes(taskId), [progress.completedTaskIds])
  const isTestPassed = useCallback((valueKey) => (progress.passedTestKeys || []).includes(valueKey), [progress.passedTestKeys])
  const addPassedTestKey = useCallback((valueKey) => {
    setProgress(prev => {
      if ((prev.passedTestKeys || []).includes(valueKey)) return prev
      const next = { ...prev, passedTestKeys: [...(prev.passedTestKeys || []), valueKey] }
      persist(next)
      return next
    })
  }, [persist])

  const setLastPath = useCallback((path) => {
    setProgress(prev => { const next = { ...prev, lastPath: path }; persist(next); return next })
  }, [persist])

  const reset = useCallback(() => {
    if (!user?.email) return
    const next = { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
    setProgress(next); persist(next)
  }, [persist, user?.email])

  const value = useMemo(() => ({ progress, markTaskCompleted, isTaskCompleted, isTestPassed, addPassedTestKey, setLastPath, reset }), [progress, markTaskCompleted, isTaskCompleted, isTestPassed, addPassedTestKey, setLastPath, reset])
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() { return useContext(ProgressContext) }
