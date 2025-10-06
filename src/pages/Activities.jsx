import { useI18n } from '../i18n.jsx'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useProgress } from '../progress.jsx'
import { useAuth } from '../auth.jsx'
import WideAuraShell from '../components/WideAuraShell.jsx'
import { FadeIn } from '../components/ui/FadeIn.jsx'

export default function Activities() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { progress, setLastPath, markTaskCompleted, isTaskCompleted } = useProgress()
  const [activeTask, setActiveTask] = useState(null)
  const [detected, setDetected] = useState({}) // { [taskId]: { done: true, score?: number } }

  const allowedOrigins = useMemo(() => new Set(['https://learningapps.org', 'https://www.learningapps.org']), [])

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
      const text = typeof data === 'string' ? data.toLowerCase() : ''
      const finishedByText = text.includes('finished') || text.includes('complete') || text.includes('solved')
      const finishedByFields = !!(
        (payload && typeof payload === 'object' && (
          payload.finished === true ||
          payload.completed === true ||
          payload.solved === true ||
          payload.status === 'COMPLETED' ||
          payload.type === 'gameFinished' ||
          payload.result === 'success' ||
          (typeof payload.percentage === 'number' && payload.percentage >= 100) ||
          (typeof payload.score === 'number' && (payload.maxScore ? payload.score >= payload.maxScore : payload.score >= 1))
        ))
      )
      if (finishedByText || finishedByFields) {
        if (activeTask != null && !isTaskCompleted(activeTask)) {
          setDetected((prev) => ({ ...prev, [activeTask]: { done: true, score: payload?.score ?? payload?.percentage } }))
          // auto-mark as completed
          markTaskCompleted(activeTask)
        }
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
    window.addEventListener('message', handleLearningAppsMessage)
    return () => window.removeEventListener('message', handleLearningAppsMessage)
  }, [handleLearningAppsMessage])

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
          </FadeIn>
        ) : (
          <div className="grid gap-10 md:gap-12 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {fakeActivities.map((a, idx) => (
              <FadeIn
                key={a.id}
                index={idx}
                className="group relative flex flex-col rounded-[2rem] bg-white/95 ring-1 ring-slate-200/60 shadow-sm hover:ring-emerald-300 hover:shadow-md transition duration-300 p-6"
              >
                <h3 className="font-semibold text-emerald-800 group-hover:text-emerald-700 transition-colors leading-snug text-lg mb-4">
                  {a.title}
                </h3>
                <div className="mt-auto">
                  <button
                    className="inline-flex items-center justify-center rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition"
                    onClick={() => setActiveTask(a.id)}
                  >
                    {t('actions.takeActivity')}
                  </button>
                  {isTaskCompleted(a.id) && <div className="mt-2 text-green-700 text-xs font-medium">✓ {t('progress.completed')}</div>}
                </div>
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-br from-emerald-50/40 to-blue-50/30 opacity-0 group-hover:opacity-100 transition duration-300" />
              </FadeIn>
            ))}
          </div>
        )}
      </div>
    </WideAuraShell>
  )
}
