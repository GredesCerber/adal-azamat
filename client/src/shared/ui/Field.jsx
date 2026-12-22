import { useId } from 'react'

// A labelled input with its error message right under it.
export function Field({ label, error, hint, onChange, ...props }) {
  const id = useId()
  const note = error || hint
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        className="field"
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
      {note && <p id={`${id}-note`} className={error ? 'field-error' : 'mt-1 text-sm text-slate-600'}>{note}</p>}
    </div>
  )
}
