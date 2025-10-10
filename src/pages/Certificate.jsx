import { useMemo, useState } from 'react'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { useI18n } from '../i18n.jsx'
import { api } from '../api.js'
import { valuesMeta } from '../data/questions.js'

const TOTAL_TASKS = 5 // matches Activities.jsx fakeActivities

export default function Certificate() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { progress } = useProgress()
  const [status, setStatus] = useState(null) // { type: 'error'|'info'|'success', message }
  const [loading, setLoading] = useState(false)

  const completedCount = progress.completedTaskIds.length
  const tasksProgress = completedCount / TOTAL_TASKS
  const totalTests = valuesMeta.length
  const passedTests = (progress.passedTestKeys || [])
  const passedTestsCount = passedTests.length
  const testsProgress = totalTests ? passedTestsCount / totalTests : 0
  const allTasksDone = completedCount >= TOTAL_TASKS
  const allTestsPassed = totalTests > 0 && passedTestsCount === totalTests && valuesMeta.every(v => passedTests.includes(v.key))
  const allDone = allTasksDone && allTestsPassed

  const missingTests = valuesMeta.filter(v => !passedTests.includes(v.key))

  const displayName = useMemo(() => {
    if (!user) return 'user'
    const name = (user.lastName || user.firstName || user.patronymic)
      ? [user.lastName, user.firstName, user.patronymic].filter(Boolean).join(' ').trim()
      : (user.fullName || 'user')
    return name
  }, [user])

  const filename = useMemo(() => {
    const safeName = displayName.replace(/[^a-zA-Z0-9-_а-яА-ЯёЁ\s]/g, '').trim().replace(/\s+/g, '_')
    return `certificate_${safeName || 'adalazamat'}.pdf`
  }, [displayName])

  const generate = async () => {
    if (!user) return
    setStatus(null)
    setLoading(true)
    // Всегда пробуем серверный сертификат (через /api прокси или VITE_API_URL)
    try {
      const res = await api.getCertificate()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      setStatus({ type: 'success', message: 'Сертификат успешно скачан.' })
      return
    } catch (e) {
      // Если сервер ответил ошибкой (например, задания не выполнены) — не обходим её
      if (e && e.status) {
        const msg = e.data?.error || 'Не удалось сгенерировать сертификат на сервере.'
        setStatus({ type: 'error', message: msg })
        return
      }
      // Если сеть недоступна — упадём в клиентский fallback ниже
    }
    setStatus({ type: 'error', message: 'Сервер недоступен. Повторите позже.' })
    setLoading(false)
  }

  const preview = async () => {
    if (!user) return
    setStatus(null)
    setLoading(true)
    try {
      const res = await api.getCertificatePreview()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename.replace(/^certificate_/, 'certificate_preview_')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      setStatus({ type: 'success', message: 'Предварительный сертификат скачан.' })
    } catch (e) {
      const msg = e?.data?.error || 'Не удалось получить предварительный сертификат.'
      setStatus({ type: 'error', message: msg })
    }
    setLoading(false)
  }


  return (
    <section className="max-w-xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">{t('certificate.title')}</h2>
      {!user ? (
        <p className="text-slate-700">{t('certificate.needAuth')}</p>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2">
            <p className="text-slate-700 font-medium">Интерактивные задания: {completedCount}/{TOTAL_TASKS}</p>
            <div className="h-2 w-full bg-slate-200 rounded overflow-hidden">
              <div className="h-full bg-blue-500 transition-all" style={{ width: `${Math.min(100, Math.round(tasksProgress*100))}%` }} />
            </div>
            <p className="text-slate-700 font-medium">Тесты: {passedTestsCount}/{totalTests}</p>
            <div className="h-2 w-full bg-slate-200 rounded overflow-hidden">
              <div className="h-full bg-green-500 transition-all" style={{ width: `${Math.min(100, Math.round(testsProgress*100))}%` }} />
            </div>
            <div className="mt-2">
              <p className="text-slate-700 text-sm">Итоговый прогресс: {Math.round(((tasksProgress + testsProgress)/2)*100)}%</p>
              <div className="h-2 w-full bg-slate-200 rounded overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-green-500 transition-all" style={{ width: `${Math.min(100, Math.round(((tasksProgress + testsProgress)/2)*100))}%` }} />
              </div>
            </div>
          </div>
          {status && (
            <div className={`p-3 rounded text-sm border ${status.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' : status.type === 'success' ? 'bg-green-50 text-green-800 border-green-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
              {status.message}
            </div>
          )}
          {!allDone && (
            <div className="space-y-3">
              <div className="p-3 rounded bg-yellow-50 text-yellow-900 border border-yellow-200">
                {t('certificate.notReady')}<br />
                {!allTasksDone && (
                  <span className="block text-xs mt-1">Не завершены интерактивные задания.</span>
                )}
                {!allTestsPassed && (
                  <span className="block text-xs mt-1">Не пройдены тесты: {missingTests.map(m => m.label).join(', ') || '—'}</span>
                )}
              </div>
              <button disabled={loading} onClick={preview} className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-white text-sm font-medium ${loading ? 'bg-slate-400 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-700'}`}>
                {loading ? 'Загрузка...' : t('certificate.preview')}
              </button>
            </div>
          )}
          {allDone && (
            <button disabled={loading} onClick={generate} className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-white text-sm font-medium ${loading ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}>
              {loading ? 'Загрузка...' : t('certificate.download')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
