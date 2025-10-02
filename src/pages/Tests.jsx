import { useEffect, useState, useRef, useMemo } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { valuesMeta as valuesMeta, getQuestions } from '../data/questions.js'
import { QuestionBlock } from '../components/tests/QuestionBlock.jsx'
import { AttemptsList } from '../components/tests/AttemptsList.jsx'
import { AttemptReview } from '../components/tests/AttemptReview.jsx'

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
      setUnansweredIndex(firstUnanswered)
      // Прокрутка к вопросу
      try { questionRefs.current[firstUnanswered]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
      return
    }
    setUnansweredIndex(null)
    setShowResult(true)
    // Сразу выходим из режима прохождения, чтобы список попыток был виден
    setTestStarted(false)
    if (!user) return
    try {
      setSaving(true)
      const resp = await api.saveTestAttempt(activeTab, answers)
      if (resp.attempts) {
        setAttempts(resp.attempts)
        attemptsCacheRef.current[activeTab] = resp.attempts
      } else {
        const data = await api.getTestAttempts(activeTab)
        setAttempts(data.attempts || [])
        attemptsCacheRef.current[activeTab] = data.attempts || []
      }
    } catch (e) {
      console.error(e)
      alert(e.data?.error || 'Не удалось сохранить попытку')
    } finally {
      setSaving(false)
    }
  }

  const handleRestart = () => {
    setTestStarted(false)
    setAnswers(Array(questions.length).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
    setUnansweredIndex(null)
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
        setAttempts(attemptsCacheRef.current[activeTab] || [])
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
        attemptsCacheRef.current[activeTab] = data.attempts || []
        setAttempts(data.attempts || [])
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
    <section>
      <h2 className="text-2xl font-semibold mb-6">Тесты по ценностям</h2>
      {/* Навигация по вкладкам: переносится, залипает наверху при прокрутке */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
        <nav
          aria-label="Ценности"
          role="tablist"
          className="border-b mb-4 pt-2 pb-3"
        >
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
      <div className="p-4 bg-white rounded shadow">
        {questions.length > 0 && !testStarted && (
          <>
            {!showResult && (
              <button
                className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
                onClick={() => { setReviewAttempt(null); setTestStarted(true); setShowResult(false); setAnswers(Array(questions.length).fill(null)) }}
              >Пройти тест</button>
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
            <div className="mb-4 text-sm text-slate-600">Прогресс: {answeredCount}/{questions.length} ({questions.length ? Math.round((answeredCount / questions.length) * 100) : 0}%)</div>
            {questions.map((q, idx) => (
              <QuestionBlock
                key={idx}
                idx={idx}
                question={q}
                selected={answers[idx]}
                unanswered={unansweredIndex === idx}
                onSelect={handleOption}
                qRef={el => (questionRefs.current[idx] = el)}
              />
            ))}
            {unansweredIndex != null && (
              <div className="text-sm text-red-600 mb-3">
                Ответьте на все вопросы (не отвечен № {unansweredIndex + 1}).
              </div>
            )}
            <button
              type="submit"
              aria-disabled={answers.some(a => a == null) ? 'false' : 'false'}
              className={`px-6 py-2 rounded text-white font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                answers.some(a => a == null)
                  ? 'bg-yellow-400 hover:bg-yellow-500 focus:ring-yellow-600'
                  : 'bg-green-600 hover:bg-green-700 focus:ring-green-600'
              }`}
              title={answers.some(a => a == null) ? 'Ответьте на все вопросы чтобы завершить' : 'Завершить тест'}
            >
              {answers.some(a => a == null) ? 'Заполните все и завершите' : 'Завершить тест'}
            </button>
          </form>
        )}
        {questions.length > 0 && showResult && !reviewAttempt && (
          <div>
            <div className="text-xl font-semibold mb-4">Ваш результат: {percent}%</div>
            <div className="mb-4">Правильных ответов: {correctCount} из {questions.length}</div>
            <div className="mb-6 space-y-3">
              {questions.map((q, idx) => {
                const userAns = answers[idx]
                const isCorrect = userAns === q.correct
                return (
                  <div key={idx} className={`p-3 rounded border ${isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                    <div className="font-medium mb-1">{idx + 1}. {q.q}</div>
                    <div className="text-sm mb-1">Ваш ответ: {userAns != null ? q.options[userAns] : '—'}</div>
                    {!isCorrect && <div className="text-sm">Правильный ответ: {q.options[q.correct]}</div>}
                  </div>
                )
              })}
            </div>
            <button className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400" onClick={handleRestart}>Пройти ещё раз</button>
            {saving && <div className="text-xs text-slate-500 mt-2">Сохранение...</div>}
          </div>
        )}
        {reviewAttempt && (
          <AttemptReview
            attempt={reviewAttempt}
            questions={questions}
            onClose={() => setReviewAttempt(null)}
            onNew={handleRestart}
          />
        )}
        {questions.length === 0 && (
          <div>
            <p>Тест для этой ценности пока не добавлен.</p>
          </div>
        )}
      </div>
    </section>
  )
}
