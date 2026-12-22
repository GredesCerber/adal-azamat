import { useEffect, useRef } from 'react'
import { Button } from '@shared/ui/Button.jsx'
import { useI18n, formatDateTime } from '../../../i18n.jsx'

export function AttemptReview({ attempt, questions, onClose, onRepeat }) {
  const { t, lang } = useI18n()
  const titleRef = useRef(null)
  useEffect(() => { titleRef.current?.focus() }, [attempt.id])

  return (
    <div>
      <h2 ref={titleRef} tabIndex={-1} className="text-xl font-semibold">{t('tests.reviewTitle')}</h2>
      <p className="mb-4 text-slate-600">
        {formatDateTime(lang, attempt.ts)} · {t('tests.score', { correct: attempt.result.correctCount, total: attempt.result.total, percent: attempt.result.percent })}
      </p>
      <ol className="space-y-3 mb-6">
        {attempt.result.perQuestion.map((r) => {
          const [text, ...options] = questions[r.idx]?.[lang] || []
          return (
            <li key={r.idx} className={`p-3 rounded-lg border ${r.isCorrect ? 'border-emerald-500 bg-emerald-50' : 'border-red-400 bg-red-50'}`}>
              <p className="font-medium mb-1">{r.idx + 1}. {text}</p>
              <p className="text-sm"><span aria-hidden="true">{r.isCorrect ? '✓ ' : '✗ '}</span>{t('tests.yourAnswer')}: {r.answer != null ? options[r.answer] : '—'}</p>
              {!r.isCorrect && r.correct != null && <p className="text-sm">{t('tests.rightAnswer')}: {options[r.correct]}</p>}
            </li>
          )
        })}
      </ol>
      {attempt.result.perQuestion.some((r) => !r.isCorrect && r.correct == null) && (
        <p className="mb-4 text-sm text-slate-600">{t('tests.keyHidden')}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onRepeat}>{t('tests.restart')}</Button>
        <Button variant="secondary" onClick={onClose}>{t('common.close')}</Button>
      </div>
    </div>
  )
}

export default AttemptReview
