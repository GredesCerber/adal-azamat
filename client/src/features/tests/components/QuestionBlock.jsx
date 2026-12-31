import { useId } from 'react'
import { useI18n } from '../../../i18n.jsx'

// The options are shown rotated by the question number, so that the right one does not keep one
// position through a whole test. An answer is still the option's index in the question bank.
export const optionOrder = (idx, count) => Array.from({ length: count }, (_, i) => (i + idx) % count)

export function QuestionBlock({ idx, question, selected, onSelect, missing, qRef }) {
  const { t, lang } = useI18n()
  const [text, ...options] = question[lang]
  const noteId = useId()

  return (
    <fieldset ref={qRef} aria-describedby={missing ? noteId : undefined} className={`scroll-mt-40 rounded-2xl p-4 md:p-6 ring-1 ${missing ? 'ring-red-500 bg-red-50' : 'ring-slate-200 bg-white'}`}>
      <legend className="float-left w-full font-semibold mb-3 leading-snug text-emerald-900">{idx + 1}. {text}</legend>
      <div className="grid gap-2 clear-both">
        {optionOrder(idx, options.length).map((oIdx) => (
          <label key={oIdx} className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${selected === oIdx ? 'bg-amber-100 border-amber-600' : 'bg-slate-50 border-slate-300 hover:bg-amber-50'}`}>
            <input type="radio" name={`q${idx}`} value={oIdx} checked={selected === oIdx} onChange={() => onSelect(idx, oIdx)} className="h-4 w-4 shrink-0 accent-emerald-700" />
            <span>{options[oIdx]}</span>
          </label>
        ))}
      </div>
      {missing && <p id={noteId} className="field-error">{t('tests.answerIt')}</p>}
    </fieldset>
  )
}

export default QuestionBlock
