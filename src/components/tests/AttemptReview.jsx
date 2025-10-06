import React, { useEffect, useRef } from 'react'

export function AttemptReview({ attempt, questions, onClose, onRepeat }) {
  const closeBtnRef = useRef(null)
  useEffect(() => {
    if (attempt) {
      // Фокус на кнопку закрытия
      setTimeout(() => { try { closeBtnRef.current?.focus() } catch {} }, 0)
      const keyHandler = (e) => {
        if (e.key === 'Escape') { onClose?.() }
      }
      window.addEventListener('keydown', keyHandler)
      return () => window.removeEventListener('keydown', keyHandler)
    }
  }, [attempt, onClose])

  if (!attempt) return null

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center px-3 py-8 overflow-y-auto bg-black/40 backdrop-blur-sm"
      aria-modal="true"
      role="dialog"
      aria-label={`Разбор попытки #${attempt.id}`}
      onMouseDown={(e) => {
        // клик по фону закрывает
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-xl border border-slate-200 animate-[modalIn_.35s_cubic-bezier(.4,0,.2,1)]">
        {/* Close button */}
        <button
          ref={closeBtnRef}
            type="button"
            aria-label="Закрыть"
            className="absolute top-2 right-2 p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            onClick={onClose}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 0 1 1.414 0L10 8.586l4.293-4.293a1 1 0 1 1 1.414 1.414L11.414 10l4.293 4.293a1 1 0 0 1-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 0 1-1.414-1.414L8.586 10 4.293 5.707a1 1 0 0 1 0-1.414Z" clipRule="evenodd" /></svg>
        </button>
        <div className="p-6 pt-8">
          <div className="text-xl font-semibold mb-2">Разбор попытки #{attempt.id}</div>
          <div className="mb-4 text-slate-600">Результат: {attempt.result.percent}% ({attempt.result.correctCount}/{attempt.result.total})</div>
          <div className="space-y-3 mb-8">
            {attempt.result.perQuestion.map(r => {
              const q = questions[r.idx]
              return (
                <div key={r.idx} className={`p-3 rounded border ${r.isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className="font-medium mb-1">{r.idx + 1}. {q?.q}</div>
                  <div className="text-sm mb-1">Ответ пользователя: {r.answer != null ? q?.options[r.answer] : '—'}</div>
                  {!r.isCorrect && <div className="text-sm">Правильный: {q?.options[r.correct]}</div>}
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-3 pb-1">
            {onRepeat && (
              <button
                onClick={() => onRepeat(attempt)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-400/40 transition text-sm font-medium"
              >
                <span className="w-2 h-2 rounded-full bg-white"></span>
                Повторить тест
              </button>
            )}
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-slate-200 text-slate-800 hover:bg-slate-300 focus:outline-none focus:ring-4 focus:ring-slate-400/40 transition text-sm font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-slate-500"></span>
              Закрыть
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes modalIn_{0%{transform:translateY(12px);opacity:0}100%{transform:translateY(0);opacity:1}}`}</style>
    </div>
  )
}
