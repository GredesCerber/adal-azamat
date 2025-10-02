import React from 'react'
import { api } from '../../api'

export function AttemptsList({ activeTab, attempts, onSelectAttempt }) {
  if (!attempts || attempts.length === 0) return null
  return (
    <div className="mt-6">
      <h3 className="font-semibold mb-2">Ваши попытки</h3>
      <ul className="space-y-2 max-h-60 overflow-auto pr-1">
        {[...attempts].slice().reverse().map(a => (
          <li key={a.id} className="border rounded p-2 text-sm flex items-center justify-between">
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
              className="text-green-700 hover:underline ml-2"
            >Разбор</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
