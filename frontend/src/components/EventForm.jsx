import { useState } from 'react'
import FormField from './FormField'
import { CATEGORIES, capitalize, fromLocalInputValue, toLocalInputValue } from '../utils/format'

const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/

function initialValues(event) {
  return {
    event_code: event?.event_code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    date_time: toLocalInputValue(event?.date_time),
    ticket_price: event?.ticket_price ?? '',
    available_seats: event?.available_seats ?? '',
  }
}

export function validateEvent(values, { isEdit = false, now = new Date() } = {}) {
  const errors = {}
  const code = values.event_code.trim()
  if (!code) errors.event_code = 'Event code is required.'
  else if (code.length < 2 || code.length > 30 || !CODE_PATTERN.test(code)) {
    errors.event_code = 'Use 2–30 letters, numbers or hyphens (e.g. ROCK-2027).'
  }
  if (!values.name.trim()) errors.name = 'Name is required.'
  if (!values.venue.trim()) errors.venue = 'Venue is required.'
  if (!values.date_time) errors.date_time = 'Date and time are required.'
  else if (new Date(values.date_time) <= now) errors.date_time = 'Date and time must be in the future.'

  const price = Number(values.ticket_price)
  if (values.ticket_price === '' || Number.isNaN(price)) errors.ticket_price = 'Ticket price is required.'
  else if (price < 0) errors.ticket_price = 'Price cannot be negative.'
  else if (!/^\d+(\.\d{1,2})?$/.test(String(values.ticket_price))) errors.ticket_price = 'Use at most two decimal places.'

  if (!isEdit) {
    const seats = Number(values.available_seats)
    if (values.available_seats === '' || !Number.isInteger(seats) || seats < 0) {
      errors.available_seats = 'Seats must be a whole number of 0 or more.'
    }
  }
  return errors
}

/**
 * Create / edit form for events. On edit, seats are not editable here
 * (the admin dashboard's "Add seats" action handles that).
 */
export default function EventForm({ event, onSubmit, submitLabel, serverError }) {
  const isEdit = Boolean(event)
  const [values, setValues] = useState(() => initialValues(event))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateEvent(values, { isEdit })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload = {
      event_code: values.event_code.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      date_time: fromLocalInputValue(values.date_time),
      ticket_price: String(values.ticket_price),
    }
    if (!isEdit) payload.available_seats = Number(values.available_seats)

    setSubmitting(true)
    try {
      await onSubmit(payload)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card grid gap-5 p-6 sm:grid-cols-2">
      {serverError && <div className="sm:col-span-2" role="alert"><p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{serverError}</p></div>}
      <FormField label="Event code" value={values.event_code} onChange={update('event_code')} error={errors.event_code} hint="Unique, e.g. ROCK-2027" />
      <FormField label="Category" as="select" value={values.category} onChange={update('category')}>
        {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
      </FormField>
      <FormField label="Event name" className="sm:col-span-2" value={values.name} onChange={update('name')} error={errors.name} />
      <FormField label="Venue" className="sm:col-span-2" value={values.venue} onChange={update('venue')} error={errors.venue} />
      <FormField label="Date and time" type="datetime-local" value={values.date_time} onChange={update('date_time')} error={errors.date_time} hint="Your local time" />
      <FormField label="Ticket price" type="number" min="0" step="0.01" value={values.ticket_price} onChange={update('ticket_price')} error={errors.ticket_price} />
      {!isEdit && (
        <FormField label="Seats available" type="number" min="0" step="1" value={values.available_seats} onChange={update('available_seats')} error={errors.available_seats} />
      )}
      <div className="flex justify-end gap-3 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
