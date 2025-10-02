import React from 'react'

// forceUnansweredHighlight: глобальная подсветка (когда жмём завершить и есть пропуски)
export function QuestionBlock({ idx, question, selected, onSelect, unanswered, qRef, forceUnansweredHighlight }) {
  return (
    <div
      ref={qRef}
      className={`mb-6 rounded p-2 -m-2 ${unanswered || forceUnansweredHighlight ? 'ring-2 ring-red-400 bg-red-50' : ''}`}
    >
      <div className="font-medium mb-2">{idx + 1}. {question.q}</div>
      <div className="grid gap-2">
        {question.options.map((opt, oIdx) => {
          const isSel = selected === oIdx
          return (
            <button
              type="button"
              key={oIdx}
              onClick={() => onSelect(idx, oIdx)}
              className={`text-left px-3 py-2 rounded border transition-colors text-sm ${isSel ? 'bg-yellow-200 border-yellow-400 shadow-inner' : 'bg-slate-50 hover:bg-yellow-50 border-slate-200'}`}
            >
              <span className="font-mono mr-2">{String.fromCharCode(97 + oIdx)})</span>{opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}
