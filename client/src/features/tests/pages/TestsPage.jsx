import { useMemo, useRef, useState, useEffect } from "react"
import { valuesMeta, getQuestions } from "../../../data/questions.js"
import { QuestionBlock, AttemptsList, AttemptReview } from "@features/tests/components"
import WideAuraShell from "@shared/layout/WideAuraShell.jsx"
import { FadeIn } from "@shared/ui/FadeIn.jsx"
import { Sparkline } from "@shared/ui/Sparkline.jsx"
import { useAuth } from "@shared/context/auth/AuthProvider.jsx"
import { useProgress } from "@shared/context/progress/ProgressProvider.jsx"
import { PASS_THRESHOLD } from "@shared/constants/tests.js"
import { useTestAttempts } from "../hooks/useTestAttempts.js"

const LAYOUT_WRAP = "-mx-5 md:-mx-8 px-5 md:px-8"
const CONTENT_CARD = "rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/60"
const VIEW = {
  SELECT: "select",
  IN_PROGRESS: "in-progress",
  RESULT: "result",
  REVIEW: "review",
}

export default function TestsPage() {
  const values = valuesMeta
  const [activeValueKey, setActiveValueKey] = useState(values[0].key)
  const [view, setView] = useState(VIEW.SELECT)
  const [answers, setAnswers] = useState([])
  const [unansweredIdx, setUnansweredIdx] = useState(null)
  const [forceHighlight, setForceHighlight] = useState(false)
  const [resultSummary, setResultSummary] = useState(null)
  const questionRefs = useRef([])
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0)

  const { user } = useAuth()
  const { isTestPassed, addPassedTestKey } = useProgress()

  const questions = useMemo(() => getQuestions(activeValueKey), [activeValueKey])
  const answeredCount = answers.filter(answer => answer != null).length
  const completionPercent = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0
  const correctCount = useMemo(
    () => answers.filter((answer, idx) => answer === questions[idx]?.correct).length,
    [answers, questions],
  )
  const percentScore = questions.length ? Math.round((correctCount / questions.length) * 100) : 0
  const hasUnanswered = answeredCount < questions.length

  const {
    attempts,
    offlineMode,
    reviewAttempt,
    setReviewAttempt,
    saving,
    percentHistory,
    saveAttempt,
  } = useTestAttempts(activeValueKey, questions, answers, { user, addPassedTestKey })

  const currentValue = values.find(value => value.key === activeValueKey)

  const startTest = () => {
    setAnswers(Array(getQuestions(activeValueKey).length).fill(null))
    setUnansweredIdx(null)
    setForceHighlight(false)
    setResultSummary(null)
    setView(VIEW.IN_PROGRESS)
    setReviewAttempt(null)
    questionRefs.current = []
  setCurrentQuestionIdx(0)
    try {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {}
  }

  const finishTest = async () => {
    const firstEmpty = answers.findIndex(answer => answer == null)
    if (firstEmpty !== -1) {
      setForceHighlight(true)
      setUnansweredIdx(firstEmpty)
      try {
        questionRefs.current[firstEmpty]?.scrollIntoView({ behavior: "smooth", block: "center" })
      } catch {}
      return
    }

    setForceHighlight(false)
    setUnansweredIdx(null)
    setResultSummary({
      percent: percentScore,
      correct: correctCount,
      total: questions.length,
      passed: percentScore >= PASS_THRESHOLD,
    })
    setView(VIEW.RESULT)
    await saveAttempt()
  }

  const restartTest = () => {
    setAnswers(Array(getQuestions(activeValueKey).length).fill(null))
    setUnansweredIdx(null)
    setForceHighlight(false)
    setResultSummary(null)
    setView(VIEW.IN_PROGRESS)
    questionRefs.current = []
  setCurrentQuestionIdx(0)
    try {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {}
  }

  const handleSelectValue = valueKey => {
    // Prevent switching tests while one is in progress
    if (view === VIEW.IN_PROGRESS) return
    setActiveValueKey(valueKey)
    setAnswers([])
    setUnansweredIdx(null)
    setForceHighlight(false)
    setResultSummary(null)
    setView(VIEW.SELECT)
    setReviewAttempt(null)
    questionRefs.current = []
  }

  const handleOptionSelect = (questionIdx, optionIdx) => {
    setAnswers(prev => {
      const next = [...prev]
      next[questionIdx] = optionIdx
      return next
    })
    if (unansweredIdx === questionIdx) setUnansweredIdx(null)
    if (forceHighlight) setForceHighlight(false)
    setCurrentQuestionIdx(questionIdx)
  }

  const scrollToQuestion = idx => {
    try {
      questionRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "center" })
      setCurrentQuestionIdx(idx)
    } catch {}
  }

  const handleGoFirstUnanswered = () => {
    const targetIdx = answers.findIndex(answer => answer == null)
    if (targetIdx !== -1) {
      setUnansweredIdx(targetIdx)
      setForceHighlight(true)
      try {
        questionRefs.current[targetIdx]?.scrollIntoView({ behavior: "smooth", block: "center" })
        setCurrentQuestionIdx(targetIdx)
      } catch {}
    }
  }

  const handleOpenAttempt = attempt => {
    setReviewAttempt(attempt)
    setView(VIEW.REVIEW)
  }

  const handleCloseReview = () => {
    setReviewAttempt(null)
    setView(VIEW.SELECT)
  }

  const handleRepeatAttempt = attempt => {
    const valueKey = attempt?.valueKey || activeValueKey
    setActiveValueKey(valueKey)
    setAnswers(Array(getQuestions(valueKey).length).fill(null))
    setUnansweredIdx(null)
    setForceHighlight(false)
    setResultSummary(null)
    setReviewAttempt(null)
    setView(VIEW.IN_PROGRESS)
    questionRefs.current = []
    try {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {}
  }

  const activeView = reviewAttempt ? VIEW.REVIEW : view
  const stickyTop = "calc(env(safe-area-inset-top, 0px) + 4rem + 12px)"
  const topBarRef = useRef(null)
  const measureRef = useRef(null)
  const [topBarHeight, setTopBarHeight] = useState(0)

  // Use ResizeObserver to keep measured height up-to-date so the fixed top bar doesn't overlap content
  useEffect(() => {
    const el = measureRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      try {
        const h = el.getBoundingClientRect().height || 0
        setTopBarHeight(h)
      } catch (e) {}
    })
    ro.observe(el)
    // initial measure
    try { setTopBarHeight(el.getBoundingClientRect().height || 0) } catch (e) {}
    return () => ro.disconnect()
  }, [view, questions.length])

  return (
    <WideAuraShell title="Тесты по ценностям" maxInner="max-w-5xl" topGap="tight">
      <div className="space-y-8">
        {activeView !== VIEW.IN_PROGRESS && (
          <>
            <section className={LAYOUT_WRAP}>
              <div className={`${CONTENT_CARD} p-5 sm:p-6`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Выбор теста</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Каждый тест содержит 15 вопросов. Для успешного прохождения необходимо набрать не менее {PASS_THRESHOLD}%.
                    </p>
                  </div>
                  {user && percentHistory.length > 0 && (
                    <div className="w-full max-w-[220px]">
                      <Sparkline data={percentHistory.slice(-24)} passThreshold={PASS_THRESHOLD} />
                    </div>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {values.map(value => {
                    const isActive = value.key === activeValueKey
                    return (
                      <button
                        key={value.key}
                        type="button"
                        onClick={() => handleSelectValue(value.key)}
                        aria-disabled={view === VIEW.IN_PROGRESS}
                        disabled={view === VIEW.IN_PROGRESS}
                        className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                          isActive
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-medium leading-snug">{value.label}</span>
                          {isTestPassed(value.key) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">✓ {PASS_THRESHOLD}%+</span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {questions.length === 0 && (
                  <p className="mt-4 text-sm text-slate-600">Для выбранной ценности пока нет тестовых вопросов.</p>
                )}

                {questions.length > 0 && (
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div />
                    <button
                      type="button"
                      onClick={startTest}
                      className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400"
                    >
                      Начать тест
                    </button>
                  </div>
                )}
              </div>
            </section>

            {user && attempts.length > 0 && (
              <section className={LAYOUT_WRAP}>
                <div className={`${CONTENT_CARD} p-5 sm:p-6`}>
                  <AttemptsList
                    activeTab={activeValueKey}
                    attempts={attempts}
                    onSelectAttempt={handleOpenAttempt}
                  />
                </div>
              </section>
            )}
          </>
        )}

        {offlineMode && (
          <section className={LAYOUT_WRAP}>
            <div className={`${CONTENT_CARD} border border-yellow-200 bg-yellow-50/90 p-4 text-sm text-yellow-900`}>
              <p className="font-semibold">Оффлайн режим</p>
              <p className="mt-1">Сервер временно недоступен. Результат этой попытки виден только сейчас и не сохранён — пройдите тест ещё раз, когда связь восстановится.</p>
            </div>
          </section>
        )}

        {activeView === VIEW.IN_PROGRESS && (
          <div className={LAYOUT_WRAP}>
            {/* measuring element - invisible but occupies same height as the real top bar */}
            <div ref={measureRef} className="invisible pointer-events-none">
              <div className={`${CONTENT_CARD} mx-auto max-w-3xl rounded-3xl rounded-b-lg border border-emerald-100/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75 p-4`}> 
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm font-medium text-slate-700">{currentValue?.label}</div>
                </div>
                <div className="mt-3 overflow-x-auto overflow-y-hidden py-3">
                  <ol className="flex gap-3 items-center px-1 justify-center mx-auto" style={{ maxWidth: '820px' }}>
                    {questions.map((q, idx) => (
                      <li key={idx}>
                        <div className="w-9 h-9 rounded-full" />
                      </li>
                    ))}
                  </ol>
                </div>
                {/* removed progress fill line - only dots remain */}
              </div>
            </div>
            <div ref={topBarRef} className="fixed z-40 left-0 right-0 flex justify-center" style={{ top: stickyTop }}>
              <div className={`${CONTENT_CARD} mx-auto max-w-3xl rounded-3xl rounded-b-lg border border-emerald-100/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75 p-4 shadow-sm`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm font-medium text-slate-700">{currentValue?.label}</div>
                </div>
                {/* Dots navigator */}
                <div className="mt-3 overflow-x-auto overflow-y-hidden py-3">
                  <ol className="flex gap-3 items-center px-1 justify-center mx-auto" style={{ maxWidth: '820px' }}>
                    {questions.map((q, idx) => {
                      const answered = answers[idx] != null
                      const isCurrent = idx === currentQuestionIdx
                      // answered -> green, unanswered -> yellow
                      const baseClass = answered
                        ? 'bg-emerald-500 border-emerald-600 text-white'
                        : 'bg-yellow-300 border-yellow-400 text-slate-800'
                      const focusRing = isCurrent ? 'ring-2 ring-yellow-400' : ''
                      return (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => {
                              // navigate and clear forced highlight when user jumps
                              setForceHighlight(false)
                              scrollToQuestion(idx)
                            }}
                            className={`flex items-center justify-center w-9 h-9 rounded-full border ${baseClass} ${focusRing} transition-transform transform hover:scale-110 focus:outline-none text-sm font-semibold`}
                            title={`Вопрос ${idx + 1}`}
                            aria-label={`Перейти к вопросу ${idx + 1}`}
                          >
                            {idx + 1}
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              </div>
            </div>
          </div>
  )}

        <section className={LAYOUT_WRAP}>
          <div className={`${CONTENT_CARD} p-5 sm:p-6`}>
            {activeView === VIEW.IN_PROGRESS && (
              <form
                onSubmit={event => {
                  event.preventDefault()
                  finishTest()
                }}
                className="space-y-6 pb-8"
              >
                {questions.map((question, idx) => (
                  <FadeIn
                    key={idx}
                    as={QuestionBlock}
                    index={idx}
                    idx={idx}
                    question={question}
                    selected={answers[idx]}
                    unanswered={unansweredIdx === idx}
                    forceUnansweredHighlight={forceHighlight && answers[idx] == null}
                    onSelect={handleOptionSelect}
                    qRef={element => (questionRefs.current[idx] = element)}
                  />
                ))}
                {/* finish button: rendered in-flow after the questions */}
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={finishTest}
                    disabled={saving}
                    aria-live="polite"
                    className={`inline-flex items-center justify-center rounded-full px-8 py-2 text-sm font-semibold text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400 disabled:cursor-not-allowed ${hasUnanswered ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                  >
                    {saving ? "Сохраняем..." : "Завершить тест"}
                  </button>
                </div>
              </form>
            )}

            {activeView === VIEW.RESULT && resultSummary && (
              <ResultSummary
                summary={resultSummary}
                onGoReview={() => setView(VIEW.REVIEW)}
                onRestart={restartTest}
                onSelectAnother={() => setView(VIEW.SELECT)}
              />
            )}

            {activeView === VIEW.REVIEW && reviewAttempt && (
              <AttemptReview
                attempt={reviewAttempt}
                questions={getQuestions(reviewAttempt.valueKey)}
                onClose={handleCloseReview}
                onRepeat={() => handleRepeatAttempt(reviewAttempt)}
              />
            )}
          </div>
        </section>
      </div>

    </WideAuraShell>
  )
}

function ResultSummary({ summary, onGoReview, onRestart, onSelectAnother }) {
  const { percent, correct, total, passed } = summary

  return (
    <div className="space-y-6">
  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ваш результат</div>
        <div className="mt-4 text-5xl font-semibold text-slate-800">{percent}%</div>
        <div className="mt-1 text-sm text-slate-600">
          Правильных ответов {correct} из {total}. Проходной балл — {PASS_THRESHOLD}%.
        </div>
        <div
          className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold ${
            passed ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
          }`}
        >
          {passed ? "Тест пройден!" : "Недостаточно баллов"}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onGoReview}
          className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700"
        >
          Просмотреть попытку
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400"
        >
          Пройти ещё раз
        </button>
        <button
          type="button"
          onClick={onSelectAnother}
          className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700"
        >
          Выбрать другой тест
        </button>
      </div>
    </div>
  )
}
