import { useEffect, useState, useRef, useMemo } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { valuesMeta as valuesMeta, getQuestions } from '../data/questions.js'
import { QuestionBlock } from '../components/tests/QuestionBlock.jsx'
import { AttemptsList } from '../components/tests/AttemptsList.jsx'
import { AttemptReview } from '../components/tests/AttemptReview.jsx'
import WideAuraShell from '../components/WideAuraShell.jsx'
import { FadeIn } from '../components/ui/FadeIn.jsx'

// Refactored Tests page: questions & metadata centralized in src/data/questions.js
// Large inline arrays removed to keep component lean and maintainable.

export default function Tests() {
  const values = valuesMeta
  const [activeTab, setActiveTab] = useState(values[0].key)
  const [testStarted, setTestStarted] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResult, setShowResult] = useState(false)
  const [saving, setSaving] = useState(false)
  const [attempts, setAttempts] = useState([])
  const attemptsCacheRef = useRef({}) // { valueKey: [attempts] }
  const [reviewAttempt, setReviewAttempt] = useState(null)
  const [unansweredIndex, setUnansweredIndex] = useState(null)
  const [forceUnansweredHighlight, setForceUnansweredHighlight] = useState(false)
  const questionRefs = useRef([])
  const { user } = useAuth()

  const questions = useMemo(() => getQuestions(activeTab), [activeTab])

  const handleOption = (qIdx, oIdx) => {
    const updated = [...answers]
    updated[qIdx] = oIdx
    setAnswers(updated)
  }

  const handleFinish = async () => {
    // Проверяем все ответы
    const firstUnanswered = answers.findIndex(a => a == null)
    if (firstUnanswered !== -1) {
      // Подсветить ВСЕ неотвеченные красным
      setForceUnansweredHighlight(true)
      setUnansweredIndex(firstUnanswered)
      try { questionRefs.current[firstUnanswered]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
      return
    }
    setForceUnansweredHighlight(false)
    setUnansweredIndex(null)
    setShowResult(true)
    // Сразу выходим из режима прохождения, чтобы список попыток был виден
    setTestStarted(false)
    if (!user) return
    try {
      setSaving(true)
      const resp = await api.saveTestAttempt(activeTab, answers)
      if (resp.attempts) {
        const withKey = resp.attempts.map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
        setAttempts(withKey)
        attemptsCacheRef.current[activeTab] = withKey
      } else {
        const data = await api.getTestAttempts(activeTab)
        const list = (data.attempts || []).map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
        setAttempts(list)
        attemptsCacheRef.current[activeTab] = list
      }
    } catch (e) {
      console.error(e)
      alert(e.data?.error || 'Не удалось сохранить попытку')
    } finally {
      setSaving(false)
    }
  }

  const handleRestart = () => {
    // Перезапуск текущего выбранного valueKey без смены вкладки
    setTestStarted(true)
    setAnswers(Array(getQuestions(activeTab).length).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
    setUnansweredIndex(null)
    setForceUnansweredHighlight(false)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }

  const handleRepeatSameAttempt = (attempt) => {
    if (attempt?.valueKey) {
      setActiveTab(attempt.valueKey)
    }
    // Открываем тест сразу
    setTestStarted(true)
    const qLen = getQuestions(attempt?.valueKey || activeTab).length
    setAnswers(Array(qLen).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
    setUnansweredIndex(null)
    setForceUnansweredHighlight(false)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }

  // initial load for all attempts once
  useEffect(() => {
    let ignore = false
    async function bootstrap() {
      if (!user) { attemptsCacheRef.current = {}; setAttempts([]); return }
      try {
        const data = await api.getAllTestAttempts()
        if (ignore) return
        // data.attempts = { valueKey: [ ... ] }
        attemptsCacheRef.current = data.attempts || {}
        // нормализуем valueKey
        Object.keys(attemptsCacheRef.current).forEach(k => {
          attemptsCacheRef.current[k] = (attemptsCacheRef.current[k] || []).map(a => a.valueKey ? a : { ...a, valueKey: k })
        })
        setAttempts((attemptsCacheRef.current[activeTab] || []))
      } catch (e) {
        if (!ignore) {
          attemptsCacheRef.current = {}
          setAttempts([])
        }
      }
    }
    bootstrap()
    return () => { ignore = true }
  }, [user])

  // when activeTab changes, just read from cache; lazy fetch if not present
  useEffect(() => {
    if (!user) return
    const cached = attemptsCacheRef.current[activeTab]
    if (cached) {
      setAttempts(cached)
      setReviewAttempt(null)
      return
    }
    let ignore = false
    ;(async () => {
      try {
        const data = await api.getTestAttempts(activeTab)
        if (ignore) return
  const list = (data.attempts || []).map(a => a.valueKey ? a : { ...a, valueKey: activeTab })
  attemptsCacheRef.current[activeTab] = list
  setAttempts(list)
        setReviewAttempt(null)
      } catch (e) {
        if (!ignore) setAttempts([])
      }
    })()
    return () => { ignore = true }
  }, [activeTab, user])

  const correctCount = useMemo(() => answers.filter((ans, idx) => ans === questions[idx]?.correct).length, [answers, questions])
  const percent = questions.length ? Math.round((correctCount / questions.length) * 100) : 0
  const answeredCount = answers.filter(a => a != null).length

  return (
    <WideAuraShell title="Тесты по ценностям" maxInner="max-w-5xl" topGap="tight">
      {/* Верхняя панель: навигация или прогресс. Прогресс фиксируется немного ниже navbar (navbar имеет z-50, поэтому здесь z-40) */}
      {!testStarted || showResult ? (
        <div className="sticky top-[4rem] z-40 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b">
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
                    setTestStarted(false)
                    setAnswers(Array(getQuestions(v.key).length).fill(null))
                    setShowResult(false)
                    setReviewAttempt(null)
                    setUnansweredIndex(null)
                    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
                  }}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </nav>
        </div>
      ) : (
        <div className="sticky top-[4rem] z-40 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b shadow-sm">
          <div className="pt-2 pb-2 px-2 md:px-4">
            <ol className="flex flex-wrap gap-2" aria-label="Прогресс по вопросам">
              {questions.map((q, idx) => {
                const answered = answers[idx] != null
                const isCurrentUnanswered = unansweredIndex === idx
                // После завершения теста показываем правильность в цветах
                const showCorrectness = showResult
                let stateClass = ''
                if (showCorrectness) {
                  if (answers[idx] == null) {
                    stateClass = 'bg-slate-100 text-slate-400 border-slate-300'
                  } else if (answers[idx] === q.correct) {
                    stateClass = 'bg-green-500 text-white border-green-600 animate-[pop_0.35s_ease]' // правильный
                  } else {
                    stateClass = 'bg-red-500 text-white border-red-600 animate-[pop_0.35s_ease]'
                  }
                } else if (answered) {
                  stateClass = 'bg-green-500 text-white border-green-600'
                } else if (isCurrentUnanswered) {
                  stateClass = 'bg-yellow-200 text-slate-800 border-yellow-400 ring-2 ring-yellow-400'
                } else {
                  stateClass = 'bg-slate-100 text-slate-500 border-slate-300'
                }
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => {
                        // Скроллим так, чтобы вопрос был по центру, а не под перекрытием
                        try { questionRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
                      }}
                      className={`w-8 h-8 flex items-center justify-center rounded-full text-xs font-medium border select-none transition-colors duration-300 ease-out focus:outline-none focus:ring-2 focus:ring-green-500 ${stateClass}`}
                      title={`Вопрос ${idx + 1}`}
                      aria-label={`Вопрос ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mt-1 text-[11px] text-slate-600 tracking-tight">Отвечено: {answeredCount}/{questions.length}</div>
          </div>
          {/* Кастомная keyframes для pop анимации */}
          <style>{`@keyframes pop{0%{transform:scale(.75);opacity:.4}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}`}</style>
        </div>
      )}
      <div className="mt-6 p-6 bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/60">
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
              <AttemptsList
                activeTab={activeTab}
                attempts={attempts}
                onSelectAttempt={(a) => { setReviewAttempt(a); setTestStarted(false); setShowResult(false) }}
              />
            )}
          </>
        )}
        {questions.length > 0 && testStarted && !showResult && (
          <form
            onSubmit={e => {
              e.preventDefault()
              handleFinish()
            }}
          >
            {/* Основной список вопросов (прогресс вынесен в sticky header выше) */}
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
              <button
                type="button"
                className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300"
                onClick={() => {
                  const i = answers.findIndex(a => a == null)
                  if (i !== -1) {
                    try { questionRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
                    setUnansweredIndex(i)
                    setForceUnansweredHighlight(true)
                  }
                }}
              >К первому неотвеченному</button>
              <button
                type="button"
                className="px-3 py-1 rounded bg-slate-200 hover:bg-slate-300"
                onClick={() => { try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {} }}
              >Наверх</button>
            </div>
            {unansweredIndex != null && (
              <div className="text-sm text-red-600 mb-3">
                Ответьте на все вопросы (не отвечен № {unansweredIndex + 1}).
              </div>
            )}
            {/* Sticky action bar */}
            <div className="h-32" />
            {/* Sticky bar moved outside card (placeholder removed here) */}
          </form>
        )}
        {questions.length > 0 && showResult && !reviewAttempt && (
          <div>
            <FadeIn index={0}>
              <div className="text-xl font-semibold mb-4">Ваш результат: {percent}%</div>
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
        {questions.length === 0 && (
          <div>
            <p>Тест для этой ценности пока не добавлен.</p>
          </div>
        )}
      </div>
      {/* Global bottom sticky bar spanning full inner width (matches top progress bar) */}
      {testStarted && !showResult && (
        <div className="sticky bottom-0 z-40 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75 border-t">
          <div className="max-w-5xl mx-auto px-2 md:px-0 py-3 flex items-center justify-center">
            <button
              type="button"
              onClick={handleFinish}
              className={`px-10 md:px-12 py-3 rounded-full text-sm md:text-base font-semibold text-white tracking-tight focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 transition-colors shadow-sm ${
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
      )}
    </WideAuraShell>
  )
}
