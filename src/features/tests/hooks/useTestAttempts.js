import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../../api.js'
import { PASS_THRESHOLD } from '@shared/constants/tests.js'

// Encapsulates attempts loading, caching, saving and offline fallback logic for Tests page.
export function useTestAttempts(activeTab, questions, answers, { user, addPassedTestKey }) {
  const [attempts, setAttempts] = useState([])
  const [offlineMode, setOfflineMode] = useState(false)
  const [reviewAttempt, setReviewAttempt] = useState(null)
  const [attemptEvents, setAttemptEvents] = useState([])
  const [saving, setSaving] = useState(false)
  const attemptsCacheRef = useRef({}) // { valueKey: Attempt[] }

  // Initial load of all attempts (once per user)
  useEffect(() => {
    let ignore = false
    async function bootstrap() {
      if (!user) { attemptsCacheRef.current = {}; setAttempts([]); return }
      try {
        const data = await api.getAllTestAttempts()
        if (ignore) return
        attemptsCacheRef.current = data.attempts || {}
        // Normalize missing valueKey
        Object.keys(attemptsCacheRef.current).forEach(k => {
          attemptsCacheRef.current[k] = (attemptsCacheRef.current[k] || []).map(a => a.valueKey ? a : { ...a, valueKey: k })
        })
        setAttempts(attemptsCacheRef.current[activeTab] || [])
      } catch (e) {
        if (!ignore) {
          setOfflineMode(true)
          attemptsCacheRef.current = {}
          setAttempts([])
        }
      }
    }
    bootstrap()
    return () => { ignore = true }
  }, [user, activeTab])

  // Load specific tab attempts if not cached
  useEffect(() => {
    if (!user) return
    const cached = attemptsCacheRef.current[activeTab]
    if (cached) { setAttempts(cached); setReviewAttempt(null); return }
    let ignore = false
    ;(async () => {
      try {
        const data = await api.getTestAttempts(activeTab)
        if (ignore) return
        const list = (data.attempts || []).map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
        attemptsCacheRef.current[activeTab] = list
        setAttempts(list)
        setReviewAttempt(null)
      } catch (e) {
        if (!ignore) { setOfflineMode(true); setAttempts([]) }
      }
    })()
    return () => { ignore = true }
  }, [activeTab, user])

  const percentHistory = useMemo(() => (attempts || []).map(a => a.result?.percent).filter(p => typeof p === 'number'), [attempts])

  const saveAttempt = useCallback(async () => {
    if (!user) return { offline: true }
    try {
      setSaving(true)
      const resp = await api.saveTestAttempt(activeTab, answers)
      let withKey
      if (resp.attempts) {
        withKey = resp.attempts.map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
      } else {
        const data = await api.getTestAttempts(activeTab)
        withKey = (data.attempts || []).map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
      }
      attemptsCacheRef.current[activeTab] = withKey
      setAttempts(withKey)
      if (withKey.length) {
        const last = withKey[withKey.length - 1]
        const passed = last.result.percent >= PASS_THRESHOLD
        if (passed) { try { addPassedTestKey(activeTab) } catch {} }
        setAttemptEvents(prev => {
          const entry = { ts: Date.now(), id: last.id, valueKey: activeTab, percent: last.result.percent, correct: last.result.correctCount, total: last.result.total, passed }
          const next = [...prev, entry]; if (next.length > 80) next.splice(0, next.length - 80); return next
        })
      }
      return { ok: true }
    } catch (e) {
      // Offline fallback: synthesize attempt locally
      setOfflineMode(true)
      try {
        const correctCountLocal = answers.filter((ans, idx) => ans === questions[idx]?.correct).length
        const percentLocal = questions.length ? Math.round((correctCountLocal / questions.length) * 100) : 0
        const localAttempt = {
          id: 'local-' + Date.now().toString(36),
          ts: Date.now(),
          valueKey: activeTab,
          result: {
            percent: percentLocal,
            correctCount: correctCountLocal,
            total: questions.length,
            perQuestion: questions.map((q, i) => ({ idx: i, answer: answers[i], correct: q.correct, isCorrect: answers[i] === q.correct })),
          },
        }
        setAttempts(prev => [...prev, localAttempt])
      } catch {}
      return { ok: false, offline: true }
    } finally {
      setSaving(false)
    }
  }, [user, activeTab, answers, questions, addPassedTestKey])

  return {
    attempts,
    offlineMode,
    reviewAttempt,
    setReviewAttempt,
    attemptEvents,
    setAttemptEvents,
    saving,
    percentHistory,
    saveAttempt,
  }
}
