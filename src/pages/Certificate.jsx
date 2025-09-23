import { useMemo } from 'react'
import { useAuth } from '../auth.jsx'
import { useProgress } from '../progress.jsx'
import { useI18n } from '../i18n.jsx'
import { api } from '../api.js'

const TOTAL_TASKS = 5 // matches Activities.jsx fakeActivities

export default function Certificate() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { progress } = useProgress()

  const completedCount = progress.completedTaskIds.length
  const allDone = completedCount >= TOTAL_TASKS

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
    // Prefer server-side certificate when API configured
    if (import.meta.env.VITE_API_URL) {
      try {
        const res = await api.getCertificate()
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 2000)
        return
      } catch {}
    }
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    const w = doc.internal.pageSize.getWidth()
    const h = doc.internal.pageSize.getHeight()

    // Background frame
    doc.setFillColor(250, 248, 240)
    doc.rect(36, 36, w - 72, h - 72, 'F')

    // Title
    doc.setTextColor(40, 40, 40)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(28)
    doc.text('СЕРТИФИКАТ', w / 2, 120, { align: 'center' })

    // Subtitle
    doc.setFontSize(16)
    doc.setFont('helvetica', 'normal')
    doc.text('о прохождении онлайн-курса «Адал азамат»', w / 2, 150, { align: 'center' })

    // Name and email
  doc.setFontSize(18)
  doc.text(`ФИО: ${displayName}`, w / 2, 220, { align: 'center' })
    doc.setFontSize(14)
    doc.text(`Email: ${user.email}`, w / 2, 250, { align: 'center' })

    // Statement
    doc.setFontSize(12)
    doc.text(`Все задания выполнены (${completedCount}/${TOTAL_TASKS}).`, w / 2, 290, { align: 'center' })

    // Footer
    const date = new Date().toLocaleDateString()
    doc.setFontSize(10)
    doc.text(`Дата: ${date}`, 60, h - 60)
    doc.text('AdalAzamat', w - 60, h - 60, { align: 'right' })

    doc.save(filename)
  }

  return (
    <section className="max-w-xl mx-auto">
      <h2 className="text-2xl font-semibold mb-2">{t('certificate.title')}</h2>
      {!user ? (
        <p className="text-slate-700">{t('certificate.needAuth')}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-slate-700">
            {t('certificate.status', { done: String(completedCount), total: String(TOTAL_TASKS) })}
          </p>
          {!allDone ? (
            <div className="p-3 rounded bg-yellow-50 text-yellow-900 border border-yellow-200">
              {t('certificate.notReady')}
            </div>
          ) : (
            <button onClick={generate} className="inline-flex items-center justify-center rounded-md bg-green-600 px-4 py-2 text-white text-sm font-medium hover:bg-green-700">
              {t('certificate.download')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
