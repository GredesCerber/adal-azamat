import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth, loadSession } from '../../context/auth/AuthProvider.jsx'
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

const EMPTY = { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }
const union = (a, b) => Array.from(new Set([...a, ...b]))

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const email = user?.email
  // Progress belongs to one student. After a switch it starts empty before anything is shown.
  // `kept` waits for one student while nobody is signed in here: the student of the saved session, which
  // the server has to confirm after a reload, or the last one signed in. Anybody else does not get it.
  const [state, setState] = useState(() => ({ email, loaded: false, progress: EMPTY, kept: { email: loadSession()?.email, taskIds: [] } }))
  if (state.email !== email) {
    const kept = state.email ? { email: state.email, taskIds: state.progress.completedTaskIds } : state.kept
    const own = kept?.email === email ? { ...EMPTY, completedTaskIds: kept.taskIds } : EMPTY
    setState({ email, loaded: false, progress: own, kept: email ? null : kept })
  }
  const { progress } = state

  useEffect(() => {
    if (!email) return undefined
    let stale = false // an answer that comes after a switch belongs to the previous student
    let timer
    const load = async (delay) => {
      try {
        const server = await api.getProgress(email)
        if (stale) return
        const synced = {
          completedTaskIds: server.completedTaskIds || [],
          lastPath: server.lastPath || '/',
          passedTestKeys: server.passedTestKeys || [],
        }
        lastPersistedRef.current = synced
        // What the student did while waiting is added and then saved with the rest.
        setState(prev => {
          if (prev.email !== email) return prev
          const early = prev.progress
          return {
            email,
            loaded: true,
            progress: {
              completedTaskIds: union(synced.completedTaskIds, early.completedTaskIds),
              lastPath: early.lastPath === '/' ? synced.lastPath : early.lastPath,
              passedTestKeys: union(synced.passedTestKeys, early.passedTestKeys),
            },
          }
        })
      } catch (e) {
        console.debug('[progress] failed to fetch server progress', e)
        // Tried again, unless the session is over (401).
        if (!stale && e?.status !== 401) timer = setTimeout(load, delay, Math.min(delay * 2, 30_000))
      }
    }
    load(1000)
    return () => { stale = true; clearTimeout(timer) }
  }, [email])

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
    emailRef.current = email
    lastPersistedRef.current = null
    inFlightRef.current = false
    pendingRef.current = null
    const retry = retryRef.current
    retry.failures = 0
    return () => { emailRef.current = null; clearTimeout(retry.timer) }
  }, [email])

  const flushQueue = useCallback(async () => {
    const isCurrent = () => emailRef.current === email
    if (!email || !isCurrent()) return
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
          await api.saveProgress(next, email)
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
  }, [isSameProgress, email])

  const persist = useCallback((next) => {
    if (isSameProgress(lastPersistedRef.current, next)) return
    pendingRef.current = {
      completedTaskIds: [...(next.completedTaskIds || [])],
      lastPath: next.lastPath,
      passedTestKeys: [...(next.passedTestKeys || [])],
    }
    // Use microtask to allow batching synchronous state updates before flushing
    Promise.resolve().then(() => flushQueue()).catch(() => {})
  }, [flushQueue, isSameProgress])

  useEffect(() => {
    if (state.loaded) persist(state.progress)
    // Tasks done before the load are saved at once: the server adds them to the saved ones.
    // Without lastPath, which would replace the saved one.
    else if (state.progress.completedTaskIds.length) persist({ ...state.progress, lastPath: undefined })
  }, [state, persist])

  // A change that comes from the previous student's page is dropped.
  const update = useCallback((change) => {
    setState(prev => {
      if (prev.email !== email) return prev
      const next = change(prev.progress)
      return next === prev.progress ? prev : { ...prev, progress: next }
    })
  }, [email])

  const markTaskCompleted = useCallback((taskId) => {
    update(prev => (prev.completedTaskIds.includes(taskId) ? prev : { ...prev, completedTaskIds: [...prev.completedTaskIds, taskId] }))
    // Done while the server has not confirmed the saved session yet
    const saved = loadSession()?.email
    setState(prev => (prev.email || !saved || prev.kept.email !== saved ? prev
      : { ...prev, kept: { email: saved, taskIds: union(prev.kept.taskIds, [taskId]) } }))
  }, [update])

  const isTaskCompleted = useCallback((taskId) => progress.completedTaskIds.includes(taskId), [progress.completedTaskIds])
  const isTestPassed = useCallback((valueKey) => progress.passedTestKeys.includes(valueKey), [progress.passedTestKeys])
  const addPassedTestKey = useCallback((valueKey) => {
    update(prev => (prev.passedTestKeys.includes(valueKey) ? prev : { ...prev, passedTestKeys: [...prev.passedTestKeys, valueKey] }))
  }, [update])

  const setLastPath = useCallback((path) => {
    update(prev => ({ ...prev, lastPath: path }))
  }, [update])

  const reset = useCallback(() => {
    if (email) update(() => EMPTY)
  }, [update, email])

  const value = useMemo(() => ({ progress, markTaskCompleted, isTaskCompleted, isTestPassed, addPassedTestKey, setLastPath, reset }), [progress, markTaskCompleted, isTaskCompleted, isTestPassed, addPassedTestKey, setLastPath, reset])
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() { return useContext(ProgressContext) }
