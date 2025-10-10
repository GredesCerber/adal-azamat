import { useState, useEffect, useMemo, useCallback } from 'react'
import { useI18n } from '../i18n.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { FadeIn } from '@shared/ui/FadeIn.jsx'

export default function Activities() {
  const { t } = useI18n()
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
      if (DEBUG_IFRAME) {
        // Non-intrusive structured debug
        console.debug('[Activities][postMessage]', {
          origin: event.origin,
          raw: data,
          parsed: typeof payload === 'object' ? payload : undefined,
          activeTask,
        })
      }
      const raw = typeof data === 'string' ? data : ''
      const text = raw.toLowerCase()
      const { completed, reasons, score, percentage } = evaluateCompletion(payload, text, raw)
      if (completed) {
        if (activeTask != null && !isTaskCompleted(activeTask)) {
          if (DEBUG_IFRAME) console.debug('[Activities][completion-detected]', { activeTask, reasons, score, percentage })
          setDetected((prev) => ({ ...prev, [activeTask]: { done: true, score: score ?? percentage, reasons } }))
          markTaskCompleted(activeTask)
        }
      } else if (DEBUG_IFRAME) {
        console.debug('[Activities][ignored-event]', { activeTask, reasons, score, percentage })
      }
    } catch {}
  }, [activeTask, allowedOrigins, isTaskCompleted, markTaskCompleted])
  const fakeActivities = [
    { id: 1, title: 'Задание 1' },
    { id: 2, title: 'Задание 2' },
    { id: 3, title: 'Задание 3' },
    { id: 4, title: 'Задание 4' },
    { id: 5, title: 'Задание 5' },
  ]

  const task1Content = (
    <div>
      <p className="mb-4">
        Расставь ценности программы «Адал азамат» в правильном порядке по месяцам. Проверь, насколько хорошо ты помнишь последовательность!
      </p>
      <iframe
        src="https://learningapps.org/watch?app=41931121"
        style={{ border: 0, width: '100%', height: 400 }}
        allowFullScreen={true}
        webkitallowfullscreen="true"
        mozallowfullscreen="true"
        title="Интерактивное задание 1"
        className="mb-4"
      />
      <button
        className="mt-2 inline-flex items-center justify-center rounded-md bg-gray-300 px-4 py-2 text-black text-sm font-medium hover:bg-gray-400"
        onClick={() => setActiveTask(null)}
      >
        Назад
      </button>
    </div>
  )

  const task2Content = (
    <div>
      <p className="mb-4">
        Разгадай кроссворд по ценностям и проектам программы «Адал азамат». Это задание проверит, насколько хорошо ты всё запомнил.
      </p>
      <iframe
        src="https://learningapps.org/watch?app=41930831"
        style={{ border: 0, width: '100%', height: 500 }}
        allowFullScreen={true}
        webkitallowfullscreen="true"
        mozallowfullscreen="true"
        title="Интерактивное задание 2"
        className="mb-4"
      />
      <button
        className="mt-2 inline-flex items-center justify-center rounded-md bg-gray-300 px-4 py-2 text-black text-sm font-medium hover:bg-gray-400"
        onClick={() => setActiveTask(null)}
      >
        Назад
      </button>
    </div>
  )

  const task3Content = (
    <div>
      <p className="mb-4">
        Соедини ценности и проекты с их примерами и проявлениями. Узнай, какие мероприятия связаны с каждой ценностью.
      </p>
      <iframe
        src="https://learningapps.org/watch?app=41928362"
        style={{ border: 0, width: '100%', height: 500 }}
        allowFullScreen={true}
        webkitallowfullscreen="true"
        mozallowfullscreen="true"
        title="Интерактивное задание 3"
        className="mb-4"
      />
      <button
        className="mt-2 inline-flex items-center justify-center rounded-md bg-gray-300 px-4 py-2 text-black text-sm font-medium hover:bg-gray-400"
        onClick={() => setActiveTask(null)}
      >
        Назад
      </button>
    </div>
  )

  const task4Content = (
    <div>
      <p className="mb-4">
        В тексте пропущены ключевые слова. Вставь недостающие элементы, чтобы восстановить содержание программы.
      </p>
      <iframe
        src="https://learningapps.org/watch?app=41928242"
        style={{ border: 0, width: '100%', height: 500 }}
        allowFullScreen={true}
        webkitallowfullscreen="true"
        mozallowfullscreen="true"
        title="Интерактивное задание 4"
        className="mb-4"
      />
      <button
        className="mt-2 inline-flex items-center justify-center rounded-md bg-gray-300 px-4 py-2 text-black text-sm font-medium hover:bg-gray-400"
        onClick={() => setActiveTask(null)}
      >
        Назад
      </button>
    </div>
  )

  const task5Content = (
    <div>
      <p className="mb-4">
        Размести мероприятия в нужные проекты. Попробуй вспомнить, какое событие относится к какому направлению программы.
      </p>
      <iframe
        src="https://learningapps.org/watch?app=41928073"
        style={{ border: 0, width: '100%', height: 500 }}
        allowFullScreen={true}
        webkitallowfullscreen="true"
        mozallowfullscreen="true"
        title="Интерактивное задание 5"
        className="mb-4"
      />
      <button
        className="mt-2 inline-flex items-center justify-center rounded-md bg-gray-300 px-4 py-2 text-black text-sm font-medium hover:bg-gray-400"
        onClick={() => setActiveTask(null)}
      >
        Назад
      </button>
    </div>
  )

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

  const renderTaskContent = () => {
    if (activeTask === 1) return task1Content
    if (activeTask === 2) return task2Content
    if (activeTask === 3) return task3Content
    if (activeTask === 4) return task4Content
    if (activeTask === 5) return task5Content
    return null
  }

  return (
    <WideAuraShell title={t('activities.title')} topGap="tight" maxInner="max-w-5xl">
      <FadeIn index={0}>
        <div className="text-sm text-slate-600 text-center">
          {user ? `Здравствуйте, ${user.fullName}` : 'Вы не вошли в систему'}
        </div>
      </FadeIn>
      {progress.completedTaskIds.length > 0 && (
        <FadeIn index={1}>
          <div className="mt-3 text-center">
            <span className="text-sm text-slate-700">{t('progress.completed')}: {progress.completedTaskIds.length}/5</span>
          </div>
        </FadeIn>
      )}
      <div className="mt-10">
        {activeTask ? (
          <FadeIn index={2} className="rounded-[2rem] ring-1 ring-slate-200/60 bg-white shadow-sm p-6 md:p-8">
            {renderTaskContent()}
            <div className="mt-4 flex flex-col md:flex-row md:items-center gap-3">
              {!isTaskCompleted(activeTask) && (
                <span className="text-slate-600 text-sm">Задание будет отмечено автоматически после правильного выполнения внутри окна выше.</span>
              )}
              {isTaskCompleted(activeTask) && (
                <span className="text-green-700 text-sm font-medium">✓ Выполнено корректно</span>
              )}
            </div>
            {activityMetrics[activeTask] && (
              <div className="mt-3 text-xs text-slate-600 space-y-1">
                {activityMetrics[activeTask].lastCheck != null && (
                  <div>Последнее значение AppChecked: <span className="font-mono text-slate-800">{activityMetrics[activeTask].lastCheck}</span></div>
                )}
                {activityMetrics[activeTask].lastFeedback && (
                  <div>Последний feedback: <span className="font-mono text-emerald-700">{activityMetrics[activeTask].lastFeedback}</span></div>
                )}
                {activityMetrics[activeTask].checks?.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span>Динамика:</span>
                    <span className="font-mono truncate max-w-[260px]">{activityMetrics[activeTask].checks.slice(-8).join(' → ')}</span>
                  </div>
                )}
              </div>
            )}
            {DEBUG_IFRAME && (
              <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs space-y-2">
                <div className="font-semibold text-amber-800 flex items-center justify-between">
                  <span>Отладка активности (task {activeTask})</span>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const entry = detected[activeTask]
                        const blob = JSON.stringify({ task: activeTask, entry }, null, 2)
                        navigator.clipboard.writeText(blob)
                      } catch {}
                    }}
                    className="ml-3 inline-flex items-center rounded bg-amber-600 hover:bg-amber-500 text-white px-2 py-1"
                  >Скопировать</button>
                </div>
                <div className="text-amber-900/90 leading-snug">
                  <div>Состояние: {isTaskCompleted(activeTask) ? 'completed' : 'pending'}</div>
                  {detected[activeTask]?.score != null && (
                    <div>Очки/процент: {detected[activeTask].score}</div>
                  )}
                  {detected[activeTask]?.reasons && (
                    <div className="mt-1">
                      <div className="font-medium">Причины детекции:</div>
                      <ul className="list-disc ml-5">
                        {detected[activeTask].reasons.map((r,i) => <li key={i} className="break-all">{r}</li>)}
                      </ul>
                    </div>
                  )}
                  {!detected[activeTask] && <div className="italic text-amber-700/70">Пока нет сигнала о завершении — ждём события из iframe...</div>}
                  <div className="mt-2 opacity-80">Toggle: window.__activitiesToggleDebug()</div>
                </div>
              </div>
            )}
          </FadeIn>
        ) : (
          <div className="grid gap-10 md:gap-12 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {fakeActivities.map((a, idx) => {
              const done = isTaskCompleted(a.id)
              return (
                <FadeIn
                  key={a.id}
                  index={idx}
                  className={[
                    'group relative flex flex-col rounded-[2rem] ring-1 shadow-sm transition duration-300 p-6',
                    done ? 'bg-emerald-50/70 ring-emerald-300 shadow-md' : 'bg-white/95 ring-slate-200/60 hover:ring-emerald-300 hover:shadow-md'
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <h3 className={[
                      'font-semibold leading-snug text-lg',
                      done ? 'text-emerald-700' : 'text-emerald-800 group-hover:text-emerald-700 transition-colors'
                    ].join(' ')}>
                      {a.title}
                    </h3>
                    {done && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold uppercase tracking-wide px-2 py-1 shadow-sm">
                        ✓ {t('progress.completed')}
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center gap-3">
                    <button
                      className={[
                        'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 transition',
                        done ? 'bg-emerald-700 text-white hover:bg-emerald-600 focus-visible:ring-emerald-500' : 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500'
                      ].join(' ')}
                      onClick={() => setActiveTask(a.id)}
                    >
                      {done ? t('actions.takeActivity') : t('actions.takeActivity')}
                    </button>
                  </div>
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-br from-emerald-50/40 to-blue-50/30 opacity-0 group-hover:opacity-100 transition duration-300" />
                </FadeIn>
              )
            })}
          </div>
        )}
        {/* Always-visible lightweight log of recent LearningApps messages */}
        {(() => {
          if (!lightLog.length) return null
          // Parse & compress duplicate consecutive AppChecked with same percent
          const parsed = []
          let lastKey = null
          for (const item of [...lightLog].slice(-80)) { // look at recent 80 only
            const raw = item.raw || item.preview || ''
            let type = 'other'
            let percent = null
            let code = ''
            if (/^AppSolved\|/.test(raw)) type = 'solved'
            else if (/^AppCompleted\|/.test(raw)) type = 'completed'
            else if (/^AppFeedback\|/.test(raw)) type = 'feedback'
            else if (/^AppChecked\|/.test(raw)) type = 'checked'
            else if (/^AppReady/.test(raw)) type = 'ready'
            else if (/^AppTask\|/.test(raw)) type = 'task'
            else if (/^AppTitle\|/.test(raw)) type = 'title'
            // Extract percent for Checked/Completed/Solved patterns (second or third pipe segment typically)
            const parts = raw.split('|')
            if (parts.length >= 3 && /^App(Check|Completed|Solved)/.test(parts[0])) {
              const maybe = parseInt(parts[2], 10)
              if (!Number.isNaN(maybe)) percent = maybe
            }
            if (type === 'checked') {
              code = `${type}:${percent}`
              if (code === lastKey) {
                // increment counter on last entry
                const last = parsed[parsed.length - 1]
                if (last) last.repeat = (last.repeat || 1) + 1
                continue
              }
              lastKey = code
            } else {
              lastKey = null
            }
            parsed.push({ ...item, type, percent, raw })
          }
          return (
            <div className="mt-16">
              <div className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-2">
                <span>Последние сообщения LearningApps</span>
                <span className="text-[10px] text-slate-400">({parsed.length})</span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-[11px] max-h-52 overflow-auto space-y-1 font-mono leading-snug">
                {[...parsed].reverse().map((m,i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <span className="text-slate-400 shrink-0">{new Date(m.ts).toLocaleTimeString()}</span>
                    <span className={[
                      'px-1 rounded uppercase tracking-wide text-[9px] mt-[2px]',
                      m.type === 'completed' ? 'bg-emerald-600 text-white' :
                      m.type === 'solved' ? 'bg-emerald-500 text-white' :
                      m.type === 'feedback' ? 'bg-indigo-500 text-white' :
                      m.type === 'checked' ? 'bg-slate-300 text-slate-800' :
                      m.type === 'ready' ? 'bg-amber-400 text-white' :
                      m.type === 'task' || m.type === 'title' ? 'bg-sky-400 text-white' : 'bg-slate-200 text-slate-700'
                    ].join(' ')}>{m.type}{m.percent != null ? ':'+m.percent : ''}{m.repeat ? `×${m.repeat}` : ''}</span>
                    <span className="text-slate-600 break-all whitespace-pre-wrap flex-1">{m.raw.slice(0, 300)}</span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
        {CAPTURE_ALL_MESSAGES && (
          <div className="mt-14">
            <details className="rounded-lg border border-slate-200 bg-white p-4 text-xs max-h-72 overflow-auto">
              <summary className="cursor-pointer select-none font-medium text-slate-700">Отладка сообщений iframe (debug)</summary>
              <div className="mt-2 space-y-1">
                {allMessages.length === 0 && <div className="text-slate-500 italic">Нет сообщений</div>}
                {allMessages.slice().reverse().map((m, idx) => (
                  <div key={idx} className="font-mono break-all leading-snug">
                    <span className="text-slate-400">[{new Date(m.ts).toLocaleTimeString()}]</span> {m.origin || '<no-origin>'}: {m.preview}
                  </div>
                ))}
                <button
                  type="button"
                  className="mt-2 inline-flex items-center rounded bg-slate-800 text-white px-2 py-1 hover:bg-slate-700"
                  onClick={() => {
                    try {
                      const blob = JSON.stringify(window.__activitiesAllMessages || allMessages, null, 2)
                      navigator.clipboard.writeText(blob)
                    } catch {}
                  }}
                >Скопировать JSON</button>
              </div>
            </details>
          </div>
        )}
      </div>
    </WideAuraShell>
  )
}
