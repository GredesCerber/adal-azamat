import React from 'react'

// forceUnansweredHighlight: глобальная подсветка (когда жмём завершить и есть пропуски)
export function QuestionBlock({ idx, question, selected, onSelect, unanswered, qRef, forceUnansweredHighlight }) {
  const attention = unanswered || forceUnansweredHighlight
  return (
    <div
      ref={qRef}
      className={`relative rounded-2xl p-5 md:p-6 transition ring-1 ring-slate-200/60 bg-white shadow-sm hover:shadow-md ${attention ? 'ring-red-400 bg-red-50' : 'hover:ring-emerald-300'} `}
    >
      <div className="font-semibold mb-3 leading-snug text-emerald-800">{idx + 1}. {question.q}</div>
      <div className="grid gap-2">
        {question.options.map((opt, oIdx) => {
          const isSel = selected === oIdx
          return (
            <button
              type="button"
              key={oIdx}
              onClick={() => onSelect(idx, oIdx)}
              className={`text-left px-4 py-2.5 rounded-lg border transition-colors text-sm font-medium tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${isSel ? 'bg-yellow-200/90 border-yellow-400 shadow-inner' : 'bg-slate-50 hover:bg-yellow-50 border-slate-200'}`}
            >
              <span className="font-mono mr-2 opacity-70">{String.fromCharCode(97 + oIdx)})</span>{opt}
            </button>
          )
        })}
      </div>
      {attention && (
        <div className="mt-3 text-xs font-medium text-red-600">Ответьте на вопрос</div>
      )}
    </div>
  )
}
