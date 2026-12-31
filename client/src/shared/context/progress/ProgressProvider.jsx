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
    let stale = false // an answer that comes after a switch belongs to the previous student
    const load = async () => {
      if (!user?.email) { setProgress({ completedTaskIds: [], lastPath: '/' }); return }
      try {
        const server = await api.getProgress()
        if (stale) return
        const synced = {
          completedTaskIds: server.completedTaskIds || [],
          lastPath: server.lastPath || '/',
          passedTestKeys: server.passedTestKeys || [],
        }
        lastPersistedRef.current = {
          completedTaskIds: [...synced.completedTaskIds],
          lastPath: synced.lastPath,
          passedTestKeys: [...synced.passedTestKeys],
        }
        setProgress(synced)
      } catch (e) {
        console.debug('[progress] failed to fetch server progress', e)
        if (stale) return
        setProgress({ completedTaskIds: [], lastPath: '/' })
      }
    }
    load()
    return () => { stale = true }
  }, [user?.email])

  // Dedup + throttle logic via refs (avoid re-renders):
  // lastPersistedRef keeps the last snapshot successfully saved to server.
  // inFlightRef prevents overlapping identical requests.
  const lastPersistedRef = useRef(null)
  const inFlightRef = useRef(false)
  const pendingRef = useRef(null)
  // The signed-in student: a save that ends after a switch must leave the next student's data alone.
  const emailRef = useRef(null)
  // A failed save is repeated with a growing delay.
  const retryRef = useRef({ timer: null, failures: 0 })

  const isSameProgress = useCallback((a, b) => {
    if (!a || !b) return !a && !b
    if (a.lastPath !== b.lastPath) return false
    const idsA = a.completedTaskIds || []
    const idsB = b.completedTaskIds || []
    if (idsA.length !== idsB.length) return false
    for (let i = 0; i < idsA.length; i += 1) {
      if (idsA[i] !== idsB[i]) return false
    }
    const passedA = a.passedTestKeys || []
    const passedB = b.passedTestKeys || []
    if (passedA.length !== passedB.length) return false
    for (let i = 0; i < passedA.length; i += 1) {
      if (passedA[i] !== passedB[i]) return false
    }
    return true
  }, [])

  // Reset snapshot when user changes (logout / login another user)
  useEffect(() => {
    emailRef.current = user?.email
    lastPersistedRef.current = null
    inFlightRef.current = false
    pendingRef.current = null
    const retry = retryRef.current
    retry.failures = 0
    return () => { emailRef.current = null; clearTimeout(retry.timer) }
  }, [user?.email])

  const flushQueue = useCallback(async () => {
    const isCurrent = () => emailRef.current === user?.email
    if (!user?.email || !isCurrent()) return
    if (inFlightRef.current) return
    inFlightRef.current = true
    try {
      while (pendingRef.current) {
        const next = pendingRef.current
        if (isSameProgress(lastPersistedRef.current, next)) {
          pendingRef.current = null
          break
        }
        pendingRef.current = null
        try {
          await api.saveProgress(next)
          if (!isCurrent()) return
          retryRef.current.failures = 0
          lastPersistedRef.current = {
            completedTaskIds: [...(next.completedTaskIds || [])],
            lastPath: next.lastPath,
            passedTestKeys: [...(next.passedTestKeys || [])],
          }
        } catch (error) {
          console.debug('[progress] save failed', error)
          if (!isCurrent()) return
          retryRef.current.failures += 1
          // Repeated unless something newer came in meanwhile or the session is over (401).
          if (error?.status !== 401) pendingRef.current ??= next
          break
        }
      }
    } finally {
      if (isCurrent()) inFlightRef.current = false
      if (isCurrent() && pendingRef.current) {
        // 1, 2, 4... up to 30 seconds, so open tabs do not flood a server that is coming back
        const retry = retryRef.current
        clearTimeout(retry.timer)
        retry.timer = setTimeout(flushQueue, Math.min(500 * 2 ** retry.failures, 30_000))
      }
    }
  }, [isSameProgress, user?.email])

  const persist = useCallback((next) => {
    if (!user?.email) return
    if (isSameProgress(lastPersistedRef.current, next)) return
    pendingRef.current = {
      completedTaskIds: [...(next.completedTaskIds || [])],
      lastPath: next.lastPath,
      passedTestKeys: [...(next.passedTestKeys || [])],
    }
    // Use microtask to allow batching synchronous state updates before flushing
    Promise.resolve().then(() => flushQueue()).catch(() => {})
  }, [flushQueue, isSameProgress, user?.email])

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
