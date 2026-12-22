import { Button } from '@shared/ui/Button.jsx'
import { useI18n, formatDateTime } from '../../../i18n.jsx'

export function AttemptsList({ attempts, onSelectAttempt }) {
  const { t, lang } = useI18n()
  if (!attempts?.length) return null

  return (
    <div>
      <h2 className="font-semibold mb-2">{t('tests.attempts')}</h2>
      <ul className="space-y-2 max-h-72 overflow-auto pr-1">
        {[...attempts].reverse().map((a) => (
          <li key={a.id} className="border rounded-lg p-3 text-sm flex flex-wrap items-center justify-between gap-2">
            <div>
              <div>{formatDateTime(lang, a.ts)}</div>
              <div className="text-slate-600">{t('tests.score', { correct: a.result.correctCount, total: a.result.total, percent: a.result.percent })}</div>
            </div>
            {a.result.perQuestion && <Button variant="subtle" size="sm" onClick={() => onSelectAttempt(a)}>{t('tests.review')}</Button>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default AttemptsList
