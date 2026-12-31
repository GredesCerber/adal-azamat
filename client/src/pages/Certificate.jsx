import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { Button } from '@shared/ui/Button.jsx'
import { useI18n, errorKey } from '../i18n.jsx'
import { api } from '../api.js'
import { valuesMeta } from '../data/questions.js'
import { getValueBySlug } from '../data/values.js'

const TASK_IDS = [1, 2, 3, 4, 5] // matches Activities.jsx

export default function Certificate() {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { progress } = useProgress()
  const [status, setStatus] = useState(null) // { ok, key }
  const [busy, setBusy] = useState('')

  const tasks = TASK_IDS.map((id) => ({
    id: `task-${id}`, to: '/activities', label: t(`activities.t${id}.title`), done: progress.completedTaskIds.includes(id),
  }))
  const tests = valuesMeta.map(({ key, slug }) => ({
    id: key, to: `/tests?value=${key}`, label: getValueBySlug(slug).title[lang], done: (progress.passedTestKeys || []).includes(key),
  }))
  const steps = [...tasks, ...tests]
  const done = steps.filter((s) => s.done).length
  const remaining = steps.length - done
  const next = steps.find((s) => !s.done)

  const download = async (kind) => {
    setStatus(null)
    setBusy(kind)
    try {
      const res = await (kind === 'preview' ? api.getCertificatePreview(lang, user.email) : api.getCertificate(lang, user.email))
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `certificate${kind === 'preview' ? '_sample' : ''}_adalazamat.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      setStatus({ ok: true, key: kind === 'preview' ? 'certificate.previewDownloaded' : 'certificate.downloaded' })
    } catch (e) {
      setStatus({ ok: false, key: errorKey(e) })
    } finally {
      setBusy('')
    }
  }

  if (!user) return <p className="text-slate-700">{t('certificate.needAuth')}</p>

  return (
    <section className="max-w-3xl mx-auto space-y-5">
      <div className="card card-pad">
        <h1 className="text-2xl font-semibold">{t('certificate.title')}</h1>
        <p className="mt-1 text-slate-600">{t('certificate.intro')}</p>
        <p className="mt-4 font-medium">{t('certificate.steps', { done, total: steps.length })}</p>
        <div role="progressbar" aria-label={t('certificate.path')} aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} className="mt-1 h-3 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full bg-emerald-600" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-emerald-800 font-semibold">
          {remaining ? t('certificate.remaining', { count: remaining }) : t('certificate.ready')}
        </p>
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <Button onClick={() => download('final')} disabled={remaining > 0 || Boolean(busy)}>
            {busy === 'final' ? t('common.loading') : t('certificate.download')}
          </Button>
          <Button variant="secondary" onClick={() => download('preview')} disabled={Boolean(busy)}>
            {busy === 'preview' ? t('common.loading') : t('certificate.preview')}
          </Button>
        </div>
        {status && <p role={status.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${status.ok ? 'text-emerald-800' : 'text-red-700'}`}>{t(status.key)}</p>}
        <p className="mt-3 text-sm text-slate-600">{t('certificate.templateNote')}</p>
      </div>

      {[['certificate.tasks', tasks], ['certificate.tests', tests]].map(([title, list]) => (
        <div key={title} className="card card-pad">
          <h2 className="text-lg font-semibold mb-3">{t(title)}</h2>
          <ol className="divide-y">
            {list.map((step) => (
              <li key={step.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2 ${step === next ? 'bg-amber-50 -mx-2 px-2 rounded-lg' : ''}`}>
                <span aria-hidden="true" className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm ${step.done ? 'bg-emerald-700 text-white' : 'border-2 border-slate-400'}`}>{step.done ? '✓' : ''}</span>
                <span className="flex-1 min-w-[12ch]">{step.label}</span>
                <span className="text-sm text-slate-600">{t(step.done ? 'certificate.done' : step === next ? 'certificate.next' : 'certificate.todo')}</span>
                {!step.done && (
                  <Link to={step.to} className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold underline" aria-label={`${t('certificate.go')}: ${step.label}`}>{t('certificate.go')}</Link>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
