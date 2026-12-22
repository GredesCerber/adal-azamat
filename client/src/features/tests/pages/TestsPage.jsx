import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { valuesMeta } from '../../../data/questions.js'
import { getValueBySlug } from '../../../data/values.js'
import { QuestionBlock, AttemptsList, AttemptReview } from '@features/tests/components'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { Button } from '@shared/ui/Button.jsx'
import { Sparkline } from '@shared/ui/Sparkline.jsx'
import { useAuth } from '@shared/context/auth/AuthProvider.jsx'
import { useProgress } from '@shared/context/progress/ProgressProvider.jsx'
import { PASS_THRESHOLD } from '@shared/constants/tests.js'
import { useI18n, errorKey } from '../../../i18n.jsx'
import { useTestAttempts } from '../hooks/useTestAttempts.js'
import { readDraft, writeDraft, clearDraft, hasDraft, lastDraftKey } from '../draft.js'

const CARD = 'rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 p-4 sm:p-6'

export default function TestsPage() {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const { isTestPassed, addPassedTestKey } = useProgress()
  const [params] = useSearchParams()
  const [valueKey, setValueKey] = useState(() => {
    const wanted = params.get('value') || lastDraftKey()
    return valuesMeta.find((v) => v.key === wanted)?.key || valuesMeta[0].key
  })
  const [view, setView] = useState('select') // select | running | result | review
  const [answers, setAnswers] = useState([])
  const [showMissing, setShowMissing] = useState(false)
  const [attempt, setAttempt] = useState(null)
  const [error, setError] = useState('')
  const questionRefs = useRef([])
  const resultRef = useRef(null)
  const { questions, attempts, loading, loadFailed, retry, saving, submit } = useTestAttempts(valueKey, { user, addPassedTestKey })

  // Signing out drops whatever was on screen.
  useEffect(() => { setView('select'); setAttempt(null) }, [user?.email])

  useEffect(() => { if (view === 'result') resultRef.current?.focus() }, [view])

  const title = (slug) => getValueBySlug(slug).title[lang]
  const current = valuesMeta.find((v) => v.key === valueKey)
  const answered = answers.filter((a) => a != null).length
  const passed = attempt?.result.percent >= PASS_THRESHOLD
  const saved = user ? readDraft(user.email, valueKey) : undefined

  const goTo = (idx) => {
    const block = questionRefs.current[idx]
    block?.scrollIntoView?.({ block: 'center' })
    block?.querySelector('input')?.focus({ preventScroll: true })
  }

  const start = () => {
    setAnswers(saved?.length === questions.length ? saved : Array(questions.length).fill(null))
    setShowMissing(false)
    setError('')
    setAttempt(null)
    setView('running')
    window.scrollTo?.({ top: 0 })
  }

  const select = (question, option) => {
    const next = answers.map((a, i) => (i === question ? option : a))
    setAnswers(next)
    writeDraft(user.email, valueKey, next)
  }

  const finish = async (event) => {
    event.preventDefault()
    const firstEmpty = answers.findIndex((a) => a == null)
    if (firstEmpty !== -1) {
      setShowMissing(true)
      goTo(firstEmpty)
      return
    }
    setError('')
    try {
      setAttempt(await submit(answers))
      clearDraft(valueKey)
      setView('result')
      window.scrollTo?.({ top: 0 })
    } catch (e) {
      setError(e.status ? errorKey(e) : 'tests.submitError')
    }
  }

  return (
    <WideAuraShell title={t('tests.title')} maxInner="max-w-3xl" topGap="tight">
      <div className="space-y-6">
        {view === 'select' && (
          <>
            <section className={CARD}>
              <h2 className="text-lg font-semibold">{t('tests.choose')}</h2>
              <p className="mt-1 text-sm text-slate-600">{t('tests.rule', { threshold: PASS_THRESHOLD })}</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {valuesMeta.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    aria-pressed={v.key === valueKey}
                    onClick={() => setValueKey(v.key)}
                    className={`flex min-h-[64px] flex-col items-start justify-center gap-1 rounded-xl border px-4 py-3 text-left ${v.key === valueKey ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-300 bg-white hover:border-emerald-500'}`}
                  >
                    <span className="font-medium leading-snug">{title(v.slug)}</span>
                    {isTestPassed(v.key) && <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">✓ {t('tests.passed')}</span>}
                  </button>
                ))}
              </div>
              <div className="mt-5">
                {!user && hasDraft() && <p role="alert" className="mb-2 text-sm font-medium text-amber-800">{t('tests.draftKept')}</p>}
                {!user ? (
                  <p className="text-sm">{t('tests.signIn')} <Link to="/login" state={{ from: `/tests?value=${valueKey}` }} className="inline-flex min-h-[44px] items-center font-semibold underline">{t('auth.login')}</Link></p>
                ) : loadFailed ? (
                  <p role="alert" className="text-sm text-red-700">{t('tests.loadError')} <Button variant="secondary" size="sm" onClick={retry}>{t('tests.retry')}</Button></p>
                ) : (
                  <Button size="lg" onClick={start} disabled={loading}>{loading ? t('common.loading') : t(saved ? 'tests.resume' : 'tests.start')}</Button>
                )}
              </div>
            </section>
            {attempts.length > 0 && (
              <section className={CARD}>
                <div className="mb-4 max-w-[240px]">
                  <Sparkline data={attempts.slice(-24).map((a) => a.result.percent)} passThreshold={PASS_THRESHOLD} />
                </div>
                <AttemptsList attempts={attempts} onSelectAttempt={(a) => { setAttempt(a); setView('review') }} />
              </section>
            )}
          </>
        )}

        {view === 'running' && (
          <form onSubmit={finish} noValidate className="space-y-4">
            <div className="sticky top-0 lg:top-[7.5rem] z-40 rounded-2xl bg-white p-3 shadow ring-1 ring-slate-200">
              <p className="font-medium text-sm">{title(current.slug)}</p>
              <p className="text-sm text-slate-600">{t('tests.answered', { done: answered, total: questions.length })}</p>
              <ol className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                {questions.map((_, idx) => (
                  <li key={idx}>
                    <button type="button" onClick={() => goTo(idx)} aria-label={t('tests.goTo', { n: idx + 1 })} className={`h-11 w-11 shrink-0 rounded-full border text-sm font-semibold ${answers[idx] != null ? 'bg-emerald-700 border-emerald-800 text-white' : 'bg-amber-100 border-amber-600 text-slate-900'}`}>
                      {idx + 1}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            {questions.map((question, idx) => (
              <QuestionBlock
                key={idx}
                idx={idx}
                question={question}
                selected={answers[idx]}
                missing={showMissing && answers[idx] == null}
                onSelect={select}
                qRef={(el) => { questionRefs.current[idx] = el }}
              />
            ))}
            {error && <p role="alert" className="field-error">{t(error)}</p>}
            <div className="flex flex-wrap justify-center gap-3">
              <Button type="submit" size="lg" disabled={saving}>{saving ? t('tests.saving') : t('tests.finish')}</Button>
              <Button variant="secondary" size="lg" disabled={saving} onClick={() => setView('select')}>{t('common.back')}</Button>
            </div>
          </form>
        )}

        {view === 'result' && attempt && (
          <section className={`${CARD} text-center`}>
            <h2 ref={resultRef} tabIndex={-1} className={`text-2xl font-semibold ${passed ? 'text-emerald-800' : 'text-amber-800'}`}>
              {t(passed ? 'tests.resultPassed' : 'tests.resultFailed')}
            </h2>
            <p className="mt-2">{t('tests.score', { correct: attempt.result.correctCount, total: attempt.result.total, percent: attempt.result.percent })}</p>
            {!passed && <p className="mt-2 text-sm text-slate-600">{t('tests.reread')}</p>}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {passed ? (
                <Button onClick={() => setView('review')}>{t('tests.review')}</Button>
              ) : (
                <Button as={Link} to={`/values/${current.slug}`} className="hover:no-underline">{t('tests.readValue')}</Button>
              )}
              <Button variant="secondary" onClick={start}>{t('tests.restart')}</Button>
              <Button variant="secondary" onClick={() => setView('select')}>{t('tests.another')}</Button>
              <Button as={Link} to="/certificate" variant="ghost" className="underline">{t('nav.certificate')}</Button>
            </div>
          </section>
        )}

        {view === 'review' && attempt && (
          <section className={CARD}>
            <AttemptReview attempt={attempt} questions={questions} onClose={() => setView('select')} onRepeat={start} />
          </section>
        )}
      </div>
    </WideAuraShell>
  )
}
