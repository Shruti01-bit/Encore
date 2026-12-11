import { useId } from 'react'

/** Label + input + error message, wired together for screen readers. */
export default function FormField({ label, error, hint, as = 'input', children, className = '', ...inputProps }) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const Component = as
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      <Component
        id={id}
        className="input"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      >
        {children}
      </Component>
      {hint && !error && <p id={hintId} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={errorId} className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  )
}
