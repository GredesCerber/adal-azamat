import { useCallback, useEffect, useState } from 'react'
import { api } from '../../../api.js'
import { PASS_THRESHOLD } from '@shared/constants/tests.js'

// Questions and past attempts of one test. The server holds the answer key: it scores an
// attempt and returns the review.
export function useTestAttempts(valueKey, { user, addPassedTestKey }) {
  const [data, setData] = useState({ key: null, questions: [], attempts: [] })
  const [loadFailed, setLoadFailed] = useState(false)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user) return undefined
    let ignore = false
    setLoadFailed(false)
    Promise.all([api.getQuestions(valueKey), api.getTestAttempts(valueKey)])
      .then(([q, a]) => { if (!ignore) setData({ key: valueKey, questions: q.questions, attempts: a.attempts || [] }) })
      .catch(() => { if (!ignore) setLoadFailed(true) })
    return () => { ignore = true }
  }, [valueKey, user?.email, reload]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(async (answers) => {
    setSaving(true)
    try {
      const { attempt, attempts } = await api.saveTestAttempt(valueKey, answers)
      setData((prev) => ({ ...prev, attempts }))
      if (attempt.result.percent >= PASS_THRESHOLD) addPassedTestKey(valueKey)
      return attempt
    } finally {
      setSaving(false)
    }
  }, [valueKey, addPassedTestKey])

  const ready = Boolean(user) && data.key === valueKey
  return {
    questions: ready ? data.questions : [],
    attempts: ready ? data.attempts : [],
    loading: Boolean(user) && !ready && !loadFailed,
    loadFailed: loadFailed && !ready,
    retry: () => setReload((n) => n + 1),
    saving,
    submit,
  }
}
