import { api } from '/src/api.js'
import { FadeIn } from '@shared/ui/FadeIn.jsx'

export function AttemptsList({ activeTab, attempts, onSelectAttempt }) {
  if (!attempts?.length) return null

  return (
    <div className="mt-6">
      <h3 className="font-semibold mb-2">Ваши попытки</h3>
      <ul className="space-y-2 max-h-60 overflow-auto pr-1">
        {[...attempts].reverse().map((a, idx) => (
          <FadeIn as="li" key={a.id} index={idx} className="border rounded p-2 text-sm flex items-center justify-between">
            <div>
              <div>#{a.id} • {new Date(a.ts).toLocaleString()}</div>
              <div className="text-slate-600">{a.result.percent}% ({a.result.correctCount}/{a.result.total})</div>
            </div>
            <button
              onClick={async () => {
                try {
                  const full = await api.getTestAttempt(activeTab, a.id)
                  onSelectAttempt(full.attempt || a)
                } catch {
                  onSelectAttempt(a)
                }
              }}
              className="ml-4 inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-green-50 text-green-700 ring-1 ring-green-300 hover:bg-green-100 hover:ring-green-400 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-green-500 transition"
            >
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              Разбор
            </button>
          </FadeIn>
        ))}
      </ul>
    </div>
  )
}

export default AttemptsList
