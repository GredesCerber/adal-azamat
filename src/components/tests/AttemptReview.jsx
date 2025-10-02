import React from 'react'

export function AttemptReview({ attempt, questions, onClose, onNew }) {
  if (!attempt) return null
  return (
    <div>
      <div className="text-xl font-semibold mb-4">Разбор попытки #{attempt.id}</div>
      <div className="mb-2 text-slate-600">Результат: {attempt.result.percent}% ({attempt.result.correctCount}/{attempt.result.total})</div>
      <div className="space-y-3 mb-6">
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
      <button onClick={onClose} className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400 mr-3">Закрыть разбор</button>
      <button onClick={onNew} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Новая попытка</button>
    </div>
  )
}
