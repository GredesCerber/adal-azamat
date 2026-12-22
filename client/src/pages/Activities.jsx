import { useState, useEffect, useMemo, useCallback } from 'react'
import { useI18n } from '../i18n.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { FadeIn } from '@shared/ui/FadeIn.jsx'
import { Button } from '@shared/ui/Button.jsx'

const ACTIVITIES = [
  { id: 1, app: 41931121 }, { id: 2, app: 41930831 }, { id: 3, app: 41928362 }, { id: 4, app: 41928242 }, { id: 5, app: 41928073 },
]

export default function Activities() {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { progress, setLastPath, markTaskCompleted, isTaskCompleted } = useProgress()
  const [activeTask, setActiveTask] = useState(null)
  const [detected, setDetected] = useState({}) // { [taskId]: { done: true, score?: number } }
  const [activityMetrics, setActivityMetrics] = useState({}) // { [taskId]: { lastCheck?: number, checks: number[], lastFeedback?: string } }

  const allowedOrigins = useMemo(() => new Set(['https://learningapps.org', 'https://www.learningapps.org']), [])

  // --- Debug / Diagnostics Controls -----------------------------------------
  // Enable debug by any of:
  //  1) Adding ?actDebug (or ?debug=1) to the URL
  //  2) Setting localStorage.ACT_DEBUG = '1'
  //  3) Setting window.__ACT_DEBUG = true before mounting
  // Toggle at runtime via window.__activitiesToggleDebug()
  const DEBUG_IFRAME = (() => {
    try {
      const qs = new URLSearchParams(window.location.search)
      if (qs.get('actDebug') === '0' || qs.get('debug') === '0') return false
      if (qs.has('actDebug') || qs.get('debug') === '1') return true
      if (window.__ACT_DEBUG === true) return true
      if (localStorage.getItem('ACT_DEBUG') === '1') return true
      return false
    } catch { return false }
  })()
  // Capture panel is tied to main debug flag (can be decoupled later if needed)
  // Always maintain a lightweight rolling log for user-visible messages panel (independent from debug) *only for allowed origins*.
  // Detailed capture (all origins, large volume) still gated by debug flag via CAPTURE_ALL_MESSAGES.
  const CAPTURE_ALL_MESSAGES = DEBUG_IFRAME
  const [lightLog, setLightLog] = useState([]) // minimal messages from allowed origins only
  useEffect(() => {
    try {
      window.__ACT_DEBUG = DEBUG_IFRAME
      window.__activitiesToggleDebug = () => {
        try {
          const next = !(localStorage.getItem('ACT_DEBUG') === '1')
          localStorage.setItem('ACT_DEBUG', next ? '1' : '0')
          // Soft reload to re-evaluate early decisions
          window.location.reload()
        } catch {}
      }
    } catch {}
  }, [DEBUG_IFRAME])
  const MAX_CAPTURE = 120
  const [allMessages, setAllMessages] = useState([])

  // Strong success phrase patterns (Russian + fallback EN). Lowercased input is passed as 'text'.
  const successPhrasePatterns = [
    /здорово[^\n]*наш(е|ё)л[^\n]*правильн[ао]е?\s+решение/i,
    /молодец[^\n]*правильн[ао]е?\s+решение/i,
    /верн[оа]!?.*решени/i,
    /great[^\n]*you[^\n]*found[^\n]*right[^\n]*solution/i,
  ]

  function evaluateCompletion(payload, text, raw) {
    const reasons = []
    let score = undefined
    let percentage = undefined
    // SDK style events (raw string patterns like AppSolved|..., AppCompleted|..., AppFeedback|...)
    if (typeof raw === 'string') {
      if (raw.startsWith('AppSolved|')) {
        reasons.push('appsdk:solved')
        const parts = raw.split('|')
        if (parts.length >= 3) {
          const pct = parseInt(parts[2], 10)
          if (!Number.isNaN(pct)) {
            percentage = pct
            if (pct >= 100) reasons.push('appsdk:percent=100')
          }
        }
      } else if (raw.startsWith('AppCompleted|')) {
        const parts = raw.split('|')
        if (parts.length >= 3) {
          const pct = parseInt(parts[2], 10)
          if (!Number.isNaN(pct)) {
            if (pct >= 100) {
              percentage = 100
              reasons.push('appsdk:completed(100)')
            } else {
              reasons.push('appsdk:completedHint')
            }
          } else {
            reasons.push('appsdk:completedHint')
          }
        } else {
          reasons.push('appsdk:completedHint')
        }
      } else if (raw.startsWith('AppFeedback|')) {
        if (/здорово/i.test(raw) || /верно/i.test(raw)) {
          reasons.push('appsdk:feedbackHint')
        }
      }
      // AppChecked намеренно НЕ даёт percent, используем отдельно для прогресса.
    }
    if (payload && typeof payload === 'object') {
      if (payload.finished === true) reasons.push('finished:true')
      if (payload.completed === true) reasons.push('completed:true')
      if (payload.solved === true) reasons.push('solved:true')
      if (payload.status === 'COMPLETED') reasons.push('status:COMPLETED')
      if (payload.type === 'gameFinished') reasons.push('type:gameFinished')
      if (payload.result === 'success') reasons.push('result:success')
      if (typeof payload.percentage === 'number') {
        percentage = payload.percentage
        if (payload.percentage >= 99.9) reasons.push(`percentage>=99.9(${payload.percentage})`)
      }
      if (typeof payload.score === 'number') {
        score = payload.score
        if (typeof payload.maxScore === 'number') {
          if (payload.score >= payload.maxScore) reasons.push(`score==maxScore(${payload.score}/${payload.maxScore})`)
        } else {
          // Do NOT auto-complete just because score>0 when no maxScore (was causing false positives)
        }
      }
    }
    // Text heuristic: only if contains a standalone word AND not containing 'incomplete'
    if (text && !/incomplete/i.test(text)) {
      // Only treat generic English words as weak hints now (not decisive alone)
      if (/\bfinished\b/i.test(text)) reasons.push('hint:finished')
      if (/\bcompleted?\b/i.test(text)) reasons.push('hint:complete')
      if (/\bsolved\b/i.test(text)) reasons.push('hint:solved')
      // Explicit strong phrases
      for (const rgx of successPhrasePatterns) {
        if (rgx.test(text)) {
          reasons.push('successPhrase:' + rgx.source.slice(0, 24) + '…') // now only a hint, not decisive alone
          break
        }
      }
    }
    // Decide: strong reasons exclude plain successPhrase and generic hints to avoid ранний ложный триггер
  // Strong only when явно SOLVED или 100% (либо числовая percent>=, score== и пр.)
  const strongPrefixes = ['appsdk:solved', 'appsdk:percent=100', 'appsdk:completed(100)', 'finished:', 'completed:', 'solved:', 'status:', 'type:', 'result:', 'percentage>=', 'score==']
    const strongHit = reasons.some(r => strongPrefixes.some(p => r.startsWith(p)))
    return { completed: strongHit, reasons, score, percentage }
  }

  // Capture every message (any origin) for diagnostics
  const genericCapture = useCallback((event) => {
    // Lightweight log only for allowed origins (even if full debug off)
    try {
      if (event?.origin && [...allowedOrigins].includes(event.origin)) {
        setLightLog(prev => {
          const entry = {
            ts: Date.now(),
            origin: event.origin,
            raw: (() => {
              try {
                if (typeof event.data === 'string') return event.data
                return JSON.stringify(event.data)
              } catch { return '[unserializable]' }
            })(),
            preview: (() => {
              try {
                if (typeof event.data === 'string') return event.data.slice(0, 120)
                return JSON.stringify(event.data).slice(0, 120)
              } catch { return '[unserializable]' }
            })(),
          }
            const next = [...prev, entry]
            if (next.length > 40) next.splice(0, next.length - 40)
            return next
        })
      }
    } catch {}

    if (!CAPTURE_ALL_MESSAGES) return
    setAllMessages(prev => {
      const entry = {
        ts: Date.now(),
        origin: event.origin,
        type: typeof event.data,
        preview: (() => {
          try {
            if (typeof event.data === 'string') return event.data.slice(0, 250)
            return JSON.stringify(event.data).slice(0, 250)
          } catch { return '[unserializable]' }
        })(),
      }
      const next = [...prev, entry]
      if (next.length > MAX_CAPTURE) next.splice(0, next.length - MAX_CAPTURE)
      try { window.__activitiesAllMessages = next } catch {}
      return next
    })
  }, [allowedOrigins, CAPTURE_ALL_MESSAGES])

  const handleLearningAppsMessage = useCallback((event) => {
    try {
      if (!event?.origin) return
      // accept only messages from LearningApps
      if (![...allowedOrigins].some((o) => event.origin === o)) return
      const data = event.data
      let payload = data
      if (typeof data === 'string') {
        // try parse JSON or detect keywords
        try { payload = JSON.parse(data) } catch {}
      }
      // Side-channel progress tracking from raw string patterns
      if (typeof data === 'string') {
        if (data.startsWith('AppChecked|')) {
          const parts = data.split('|')
          if (parts.length >= 3) {
            const rawVal = parseInt(parts[2], 10)
            if (!Number.isNaN(rawVal) && activeTask != null) {
              setActivityMetrics(prev => {
                const cur = prev[activeTask] || { checks: [] }
                const nextChecks = [...cur.checks, rawVal].slice(-50)
                return { ...prev, [activeTask]: { ...cur, lastCheck: rawVal, checks: nextChecks } }
              })
            }
          }
        } else if (data.startsWith('AppFeedback|')) {
          const parts = data.split('|')
          if (activeTask != null && parts.length >= 2) {
            setActivityMetrics(prev => {
              const cur = prev[activeTask] || { checks: [] }
              return { ...prev, [activeTask]: { ...cur, lastFeedback: parts[1] } }
            })
          }
        }
      }
      // DEBUG logs intentionally removed to avoid console noise in production/dev pages
      const raw = typeof data === 'string' ? data : ''
      const text = raw.toLowerCase()
      const { completed, reasons, score, percentage } = evaluateCompletion(payload, text, raw)
      if (completed) {
          if (activeTask != null && !isTaskCompleted(activeTask)) {
          setDetected((prev) => ({ ...prev, [activeTask]: { done: true, score: score ?? percentage, reasons } }))
          markTaskCompleted(activeTask)
        }
      }
    } catch {}
  }, [activeTask, allowedOrigins, isTaskCompleted, markTaskCompleted])
  useEffect(() => {
    setLastPath('/activities')
  }, [setLastPath])

  // Listen for completion messages from LearningApps iframe
  useEffect(() => {
    window.addEventListener('message', genericCapture)
    window.addEventListener('message', handleLearningAppsMessage)
    return () => {
      window.removeEventListener('message', genericCapture)
      window.removeEventListener('message', handleLearningAppsMessage)
    }
  }, [genericCapture, handleLearningAppsMessage])

  const task = ACTIVITIES.find((a) => a.id === activeTask)

  return (
    <WideAuraShell title={t('activities.title')} topGap="tight" maxInner="max-w-5xl">
      <div className="text-center text-sm text-slate-700 space-y-1">
        <p>{user ? t('activities.hello', { name: user.firstName || user.fullName || user.email }) : t('activities.guest')}</p>
        <p className="font-medium">{t('activities.doneCount', { done: progress.completedTaskIds.length, total: ACTIVITIES.length })}</p>
        {lang !== 'ru' && <p className="text-slate-600">{t('activities.sourceNote')}</p>}
      </div>
      <div className="mt-8">
        {task ? (
          <div className="rounded-3xl ring-1 ring-slate-200 bg-white shadow-sm p-4 md:p-8">
            <h2 className="text-xl font-semibold mb-2">{t(`activities.t${task.id}.title`)}</h2>
            <p className="mb-4">{t(`activities.t${task.id}.text`)}</p>
            <iframe
              src={`https://learningapps.org/watch?app=${task.app}`}
              className="mb-4 w-full h-[70vh] min-h-[400px] border-0"
              allowFullScreen
              title={t('activities.frameTitle', { id: task.id })}
            />
            <p role="status" className="mb-3 text-sm text-slate-700">
              {isTaskCompleted(task.id) ? <span className="font-medium text-emerald-800">{t('activities.correct')}</span> : t('activities.auto')}
            </p>
            <Button variant="secondary" onClick={() => setActiveTask(null)}>{t('common.back')}</Button>
          </div>
        ) : (
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ACTIVITIES.map(({ id }, idx) => {
              const done = isTaskCompleted(id)
              return (
                <FadeIn as="li" key={id} index={idx} className={`flex flex-col rounded-3xl ring-1 shadow-sm p-5 ${done ? 'bg-emerald-50 ring-emerald-300' : 'bg-white ring-slate-200'}`}>
                  {done && <span className="mb-2 self-start rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">{t('activities.done')}</span>}
                  <h2 className="font-semibold text-lg text-emerald-900">{t(`activities.t${id}.title`)}</h2>
                  <p className="mt-1 mb-4 text-sm text-slate-600">{t(`activities.t${id}.text`)}</p>
                  <Button className="mt-auto" variant={done ? 'secondary' : 'primary'} onClick={() => setActiveTask(id)}>
                    {t(done ? 'activities.again' : 'activities.open')}
                  </Button>
                </FadeIn>
              )
            })}
          </ol>
        )}
      </div>
    </WideAuraShell>
  )
}
