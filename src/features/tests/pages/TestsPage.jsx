import { useEffect, useMemo, useRef, useState } from 'react'
import { valuesMeta as valuesMeta, getQuestions } from '../../../data/questions.js'
import { QuestionBlock, AttemptsList, AttemptReview } from '@features/tests/components'
import WideAuraShell from '@shared/layout/WideAuraShell.jsx'
import { FadeIn } from '@shared/ui/FadeIn.jsx'
import { Sparkline } from '@shared/ui/Sparkline.jsx'
// Use root-relative imports (Vite resolves /src/*) to avoid fragile deep relative paths that broke production build
import { useAuth } from '/src/auth.jsx'
import { useProgress } from '/src/progress.jsx'
import { PASS_THRESHOLD } from '@shared/constants/tests.js'
import { useTestAttempts } from '../hooks/useTestAttempts.js'

export default function TestsPage() {
  const STICKY_TOP_OFFSET = 'calc(env(safe-area-inset-top, 0px) + 4rem + 12px)'
  const STICKY_BOTTOM_OFFSET = 'calc(env(safe-area-inset-bottom, 0px) + 16px)'
  const values = valuesMeta
  const [activeTab, setActiveTab] = useState(values[0].key)
  const [testStarted, setTestStarted] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResult, setShowResult] = useState(false)
  const [unansweredIndex, setUnansweredIndex] = useState(null)
  const [forceUnansweredHighlight, setForceUnansweredHighlight] = useState(false)
  // Simplified: no smart affix, just one sticky bar depending on state.
  const questionRefs = useRef([])
  const { user } = useAuth()
  const { isTestPassed, addPassedTestKey } = useProgress()
  const questions = useMemo(() => getQuestions(activeTab), [activeTab])
  const correctCount = useMemo(() => answers.filter((ans, idx) => ans === questions[idx]?.correct).length, [answers, questions])
  const percent = questions.length ? Math.round((correctCount / questions.length) * 100) : 0
  const answeredCount = answers.filter(a => a != null).length

  const {
    attempts,
    offlineMode,
    reviewAttempt,
    setReviewAttempt,
    attemptEvents,
    setAttemptEvents,
    saving,
    percentHistory,
    saveAttempt,
  } = useTestAttempts(activeTab, questions, answers, { user, addPassedTestKey })

  // Debug flags preserved
  const DEBUG_TESTS = (() => {
    try {
      const qs = new URLSearchParams(window.location.search)
      if (qs.get('testsDebug') === '0') return false
      if (qs.has('testsDebug') || qs.get('debugTests') === '1') return true
      if (window.__TESTS_DEBUG === true) return true
      if (localStorage.getItem('TESTS_DEBUG') === '1') return true
      return false
    } catch { return false }
  })()
  useEffect(() => {
    try {
      window.__TESTS_DEBUG = DEBUG_TESTS
      window.__testsToggleDebug = () => {
        try {
          const next = !(localStorage.getItem('TESTS_DEBUG') === '1')
          localStorage.setItem('TESTS_DEBUG', next ? '1' : '0')
          window.location.reload()
        } catch {}
      }
    } catch {}
  }, [DEBUG_TESTS])

  const handleOption = (qIdx, oIdx) => {
    const updated = [...answers]
    updated[qIdx] = oIdx
    setAnswers(updated)
  }

  const handleFinish = async () => {
    const firstUnanswered = answers.findIndex(a => a == null)
    if (firstUnanswered !== -1) {
      setForceUnansweredHighlight(true)
      setUnansweredIndex(firstUnanswered)
      try { questionRefs.current[firstUnanswered]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
      return
    }
    setForceUnansweredHighlight(false)
    setUnansweredIndex(null)
    setShowResult(true)
    setTestStarted(false)
    await saveAttempt()
  }

  const handleRestart = () => {
    setTestStarted(true)
    setAnswers(Array(getQuestions(activeTab).length).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
    setUnansweredIndex(null)
    setForceUnansweredHighlight(false)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }

  const handleRepeatSameAttempt = (attempt) => {
    if (attempt?.valueKey) setActiveTab(attempt.valueKey)
    setTestStarted(true)
    const qLen = getQuestions(attempt?.valueKey || activeTab).length
    setAnswers(Array(qLen).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
    setUnansweredIndex(null)
    setForceUnansweredHighlight(false)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }

  // (Removed smart affix IntersectionObserver logic for simplicity)

  return (
    <WideAuraShell title="Тесты по ценностям" maxInner="max-w-5xl" topGap="tight">
      {/* Sticky tab bar (value selector) – top offset matches navbar (h-16). Using top-16 instead of arbitrary bracket class for better Tailwind safelist reliability. */}
      {!testStarted || showResult ? (
        <div className="sticky top-16 z-50" style={{ top: STICKY_TOP_OFFSET, marginBottom: '-12px' }}>
          <div className="-mx-5 md:-mx-8 px-5 md:px-8">
            <div className="bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b rounded-t-[2.5rem]">
              <nav aria-label="Ценности" role="tablist" className="pt-2 pb-3 px-2 md:px-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {values.map((v) => (
                    <button
                      key={v.key}
                      role="tab"
                      aria-selected={activeTab === v.key}
                      className={`w-full justify-center text-center leading-snug px-4 py-3 rounded-lg ring-1 transition-colors ${
                        activeTab === v.key
                          ? 'ring-green-500 text-green-700 bg-green-50'
                          : 'ring-transparent text-slate-700 hover:text-green-700 hover:bg-green-50'
                      }`}
                      onClick={() => {
                        setActiveTab(v.key)
                        setAnswers(Array(getQuestions(v.key).length).fill(null))
                        setShowResult(false)
                        setReviewAttempt(null)
                        setUnansweredIndex(null)
                        try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{v.label}</span>
                        {isTestPassed(v.key) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold px-2 py-0.5">✓ {PASS_THRESHOLD}%+</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </nav>
            </div>
          </div>
        </div>
      ) : (
        <div className="sticky top-16 z-50" style={{ top: STICKY_TOP_OFFSET }}>
          <div className="-mx-5 md:-mx-8 px-5 md:px-8">
            <div className="bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b shadow-sm rounded-t-[2.5rem]">
              <div className="pt-2 pb-2 px-2 md:px-4 max-w-5xl mx-auto">
                <ol className="flex flex-wrap gap-2" aria-label="Прогресс по вопросам">
                  {questions.map((q, idx) => {
                    const answered = answers[idx] != null
                    const isCurrentUnanswered = unansweredIndex === idx
                    const showCorrectness = showResult
                    let stateClass = ''
                    if (showCorrectness) {
                      if (answers[idx] == null) stateClass = 'bg-slate-100 text-slate-400 border-slate-300'
                      else if (answers[idx] === q.correct) stateClass = 'bg-green-500 text-white border-green-600 animate-[pop_0.35s_ease]'
                      else stateClass = 'bg-red-500 text-white border-red-600 animate-[pop_0.35s_ease]'
                    } else if (answered) stateClass = 'bg-green-500 text-white border-green-600'
                    else if (isCurrentUnanswered) stateClass = 'bg-yellow-200 text-slate-800 border-yellow-400 ring-2 ring-yellow-400'
                    else stateClass = 'bg-slate-100 text-slate-500 border-slate-300'
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => { try { questionRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {} }}
                          className={`w-8 h-8 flex items-center justify-center rounded-full text-xs font-medium border select-none transition-colors duration-300 ease-out focus:outline-none focus:ring-2 focus:ring-green-500 ${stateClass}`}
                          title={`Вопрос ${idx + 1}`}
                          aria-label={`Вопрос ${idx + 1}`}
                        >{idx + 1}</button>
                      </li>
                    )
                  })}
                </ol>
                <div className="mt-1 text-[11px] text-slate-600 tracking-tight">Отвечено: {answeredCount}/{questions.length}</div>
              </div>
            </div>
          </div>
          <style>{`@keyframes pop{0%{transform:scale(.75);opacity:.4}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}`}</style>
        </div>
      )}
      {/* No spacer needed: using sticky (not fixed) so it occupies normal flow under the title */}
      <div className="mt-6 p-6 bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60">
        {offlineMode && (
          <div className="mb-5 p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-sm text-yellow-800 flex flex-col gap-1">
            <strong className="font-semibold">Оффлайн режим</strong>
            <span>Сервер недоступен: попытки не сохраняются и история может быть пустой. Когда соединение восстановится — перезагрузите страницу.</span>
          </div>
        )}
        {questions.length > 0 && !testStarted && (
          <>
            {!showResult && (
              <div className="flex justify-center mb-6">
                <button
                  className="bg-green-600 text-white px-10 py-3 rounded-lg shadow-sm hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 text-lg font-medium transition"
                  onClick={() => { setReviewAttempt(null); setTestStarted(true); setShowResult(false); setAnswers(Array(questions.length).fill(null)) }}
                >Пройти тест</button>
              </div>
            )}
            {user && attempts.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="sr-only">История попыток</h3>
                  {percentHistory.length > 1 && (
                    <Sparkline data={percentHistory.slice(-24)} passThreshold={PASS_THRESHOLD} />
                  )}
                </div>
                <AttemptsList
                  activeTab={activeTab}
                  attempts={attempts}
                  onSelectAttempt={(a) => { setReviewAttempt(a); setTestStarted(false); setShowResult(false) }}
                />
              </div>
            )}
          </>
        )}
        {questions.length > 0 && testStarted && !showResult && (
          <form onSubmit={e => { e.preventDefault(); handleFinish() }}>
            <div className="space-y-6">
              {questions.map((q, idx) => (
                <FadeIn key={idx} index={idx} as={QuestionBlock}
                  idx={idx}
                  question={q}
                  selected={answers[idx]}
                  unanswered={unansweredIndex === idx}
                  forceUnansweredHighlight={forceUnansweredHighlight && answers[idx] == null}
                  onSelect={handleOption}
                  qRef={el => (questionRefs.current[idx] = el)} />
              ))}
            </div>
            <div className="flex gap-3 mt-6 mb-4 text-xs">
              <button type="button" className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300" onClick={() => {
                const i = answers.findIndex(a => a == null)
                if (i !== -1) {
                  try { questionRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
                  setUnansweredIndex(i)
                  setForceUnansweredHighlight(true)
                }
              }}>К первому неотвеченному</button>
              <button type="button" className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300" onClick={() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {} }}>Наверх</button>
            </div>
            {unansweredIndex != null && (
              <div className="text-sm text-red-600 mb-3">Ответьте на все вопросы (не отвечен № {unansweredIndex + 1}).</div>
            )}
            <div className="sticky z-40" style={{ bottom: STICKY_BOTTOM_OFFSET, marginTop: '-12px' }}>
              <div className="-mx-5 md:-mx-8 px-5 md:px-8">
                <div className="bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 border-t shadow-lg rounded-t-3xl px-3 md:px-0 py-3 flex items-center justify-center gap-4">
                  <div className="hidden md:flex text-xs text-slate-500">
                    Отвечено: {answeredCount}/{questions.length}
                  </div>
                  <button
                    type="button"
                    onClick={handleFinish}
                    className={`px-8 md:px-10 py-3 rounded-full text-sm md:text-base font-semibold text-white tracking-tight focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 transition-colors shadow-sm ${
                      answers.some(a => a == null)
                        ? 'bg-yellow-500 hover:bg-yellow-600 focus-visible:ring-yellow-600'
                        : 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-600'
                    }`}
                    title={answers.some(a => a == null) ? 'Ответьте на все вопросы чтобы завершить' : 'Завершить тест'}
                  >
                    {answers.some(a => a == null) ? 'Заполните и завершите' : 'Завершить тест'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
        {questions.length > 0 && showResult && !reviewAttempt && (
          <div>
            <FadeIn index={0}>
              <div className="text-xl font-semibold mb-2">Ваш результат: {percent}%</div>
              <div className="mb-4">
                {percent >= PASS_THRESHOLD ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white py-1 px-3 text-xs font-semibold tracking-wide shadow-sm">✓ Тест пройден (≥ {PASS_THRESHOLD}%)</span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white py-1 px-3 text-xs font-semibold tracking-wide shadow-sm">✕ Недостаточно (нужно ≥ {PASS_THRESHOLD}%)</span>
                )}
              </div>
              <div className="mb-4">Правильных ответов: {correctCount} из {questions.length}</div>
            </FadeIn>
            <div className="mb-6 space-y-3">
              {questions.map((q, idx) => {
                const userAns = answers[idx]
                const isCorrect = userAns === q.correct
                return (
                  <FadeIn key={idx} index={idx + 1}>
                    <div className={`p-3 rounded border ${isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                      <div className="font-medium mb-1">{idx + 1}. {q.q}</div>
                      <div className="text-sm mb-1">Ваш ответ: {userAns != null ? q.options[userAns] : '—'}</div>
                      {!isCorrect && <div className="text-sm">Правильный ответ: {q.options[q.correct]}</div>}
                    </div>
                  </FadeIn>
                )
              })}
            </div>
            <button className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400" onClick={handleRestart}>Повторить тест</button>
            {saving && <div className="text-xs text-slate-500 mt-2">Сохранение...</div>}
          </div>
        )}
        {reviewAttempt && (
          <AttemptReview
            attempt={reviewAttempt}
            questions={questions}
            onClose={() => setReviewAttempt(null)}
            onRepeat={handleRepeatSameAttempt}
          />
        )}
        {questions.length === 0 && <div><p>Тест для этой ценности пока не добавлен.</p></div>}
      </div>
      {attemptEvents.length > 0 && (
        <div className="mt-10 mb-16">
          <div className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-2">
            <span>Журнал попыток (порог {PASS_THRESHOLD}%)</span>
            <button type="button" onClick={() => { try { navigator.clipboard.writeText(JSON.stringify(attemptEvents, null, 2)) } catch {} }} className="text-[10px] px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700">Скопировать JSON</button>
            <button type="button" onClick={() => setAttemptEvents([])} className="text-[10px] px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700">Очистить</button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 text-[11px] max-h-60 overflow-auto space-y-1 font-mono leading-snug">
            {[...attemptEvents].slice().reverse().map((ev,i) => (
              <div key={i} className="flex gap-3 items-center">
                <span className="text-slate-400 shrink-0">{new Date(ev.ts).toLocaleTimeString()}</span>
                <span className={['px-1 rounded text-[9px] uppercase tracking-wide', ev.passed ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'].join(' ')}>{ev.passed ? 'PASS' : 'FAIL'}</span>
                <span className="text-slate-700">{ev.percent}% ({ev.correct}/{ev.total}) • {ev.valueKey}</span>
                <span className="text-slate-400">#{ev.id}</span>
              </div>
            ))}
          </div>
          {DEBUG_TESTS && <div className="mt-2 text-[10px] text-slate-500">Toggle: window.__testsToggleDebug()</div>}
        </div>
      )}
    </WideAuraShell>
  )
}
