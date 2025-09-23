import { useI18n } from '../i18n.jsx'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useProgress } from '../progress.jsx'
import { useAuth } from '../auth.jsx'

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
    <section>
      <h2 className="text-2xl font-semibold">{t('activities.title')}</h2>
      <div className="mt-2 text-sm text-slate-600">
        {user ? `Здравствуйте, ${user.fullName}` : 'Вы не вошли в систему'}
      </div>
      {progress.completedTaskIds.length > 0 && (
        <div className="mt-3">
          <span className="text-sm text-slate-700">{t('progress.completed')}: {progress.completedTaskIds.length}/5</span>
        </div>
      )}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {activeTask ? (
          <div className="col-span-1 sm:col-span-2 lg:col-span-3 border rounded-lg p-5 shadow-sm bg-white">
            {renderTaskContent()}
            <div className="flex items-center gap-3">
              {!isTaskCompleted(activeTask) && (
                <span className="text-slate-600 text-sm">Задание будет отмечено автоматически после правильного выполнения внутри окна выше.</span>
              )}
              {isTaskCompleted(activeTask) && (
                <span className="text-green-700 text-sm">✓ Выполнено корректно</span>
              )}
            </div>
          </div>
        ) : (
          fakeActivities.map((a) => (
            <div key={a.id} className="border rounded-lg p-5 shadow-sm bg-white">
              <h3 className="font-medium text-slate-900">{a.title}</h3>
              <button
                className="mt-4 inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-white text-sm font-medium hover:bg-red-700"
                onClick={() => setActiveTask(a.id)}
              >
                {t('actions.takeActivity')}
              </button>
              {isTaskCompleted(a.id) && <div className="mt-2 text-green-700 text-sm">✓ {t('progress.completed')}</div>}
            </div>
          ))
        )}
      </div>
    </section>
  )
}
