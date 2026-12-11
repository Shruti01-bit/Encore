import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CategoryBadge from '../components/CategoryBadge'
import { Alert, Spinner } from '../components/Feedback'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { bookTickets } from '../services/bookingService'
import { getEvent } from '../services/eventService'
import { bookingBlockReason, formatDateTime, formatPrice } from '../utils/format'

export function validateTickets(raw, available) {
  if (raw === '' || raw === null) return 'Enter how many tickets you want.'
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1) return 'Tickets must be a whole number of at least 1.'
  if (n > available) return `Only ${available} ${available === 1 ? 'seat is' : 'seats are'} available.`
  return null
}

/** Choose a ticket quantity, see the total, confirm the booking. */
export default function BookingPage() {
  const { id } = useParams()
  const loader = useCallback(() => getEvent(id), [id])
  const { data: event, error, loading, reload, setData } = useAsync(loader, [loader])
  const [tickets, setTickets] = useState('1')
  const [fieldError, setFieldError] = useState('')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [booking, setBooking] = useState(null)

  if (loading && !event) return <Spinner label="Loading event…" />
  if (error) return <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>

  if (booking) return <BookingConfirmation booking={booking} />

  const blocked = bookingBlockReason(event)
  const count = Number(tickets)
  const total = Number.isInteger(count) && count > 0 ? count * Number(event.ticket_price) : 0

  function changeBy(delta) {
    const next = Math.min(Math.max((Number.parseInt(tickets, 10) || 0) + delta, 1), Math.max(event.available_seats, 1))
    setTickets(String(next))
    setFieldError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validateTickets(tickets, event.available_seats)
    setFieldError(problem || '')
    if (problem) return

    setSubmitting(true)
    setServerError('')
    try {
      setBooking(await bookTickets(event.id, count))
    } catch (err) {
      setServerError(getErrorMessage(err))
      // Seats may have changed meanwhile (someone else booked): refresh the numbers.
      getEvent(event.id).then(setData).catch(() => {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <Link to={`/events/${event.id}`} className="text-sm font-medium text-muted hover:text-ink">← Event details</Link>
      <div>
        <h1 className="text-4xl font-bold">Book tickets</h1>
        <p className="mt-1 text-muted">Choose how many seats you&apos;d like.</p>
      </div>

      <section className="card p-6" aria-label="Event summary">
        <div className="mb-2 flex items-center gap-2"><CategoryBadge category={event.category} /></div>
        <h2 className="text-2xl font-semibold">{event.name}</h2>
        <p className="mt-1 text-sm text-muted">{formatDateTime(event.date_time)} · {event.venue}</p>
        <p className="mt-3 text-sm">
          <span className="font-semibold">{formatPrice(event.ticket_price)}</span> per ticket ·{' '}
          <span className="font-semibold">{event.available_seats}</span> seats left
        </p>
      </section>

      {blocked ? (
        <Alert>{blocked === 'Sold out' ? 'This event is sold out.' : 'This event has already started and can no longer be booked.'}</Alert>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="card grid gap-5 p-6">
          {serverError && <Alert>{serverError}</Alert>}
          <div>
            <label htmlFor="tickets" className="label">Number of tickets</label>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary h-11 w-11 p-0 text-lg" onClick={() => changeBy(-1)} aria-label="One ticket fewer">−</button>
              <input
                id="tickets"
                type="number"
                inputMode="numeric"
                min="1"
                max={event.available_seats}
                step="1"
                className="input w-28 text-center text-lg font-semibold"
                value={tickets}
                onChange={(e) => { setTickets(e.target.value); setFieldError('') }}
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={fieldError ? 'tickets-error' : undefined}
              />
              <button type="button" className="btn-secondary h-11 w-11 p-0 text-lg" onClick={() => changeBy(1)} aria-label="One ticket more">+</button>
            </div>
            {fieldError && <p id="tickets-error" className="mt-2 text-sm font-medium text-red-700">{fieldError}</p>}
          </div>

          <div className="flex items-center justify-between border-t border-dashed border-line pt-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total</p>
              <p className="font-display text-3xl font-semibold" data-testid="booking-total">{formatPrice(total)}</p>
            </div>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

function BookingConfirmation({ booking }) {
  return (
    <div className="mx-auto grid max-w-xl gap-6 text-center">
      <div className="card p-8" role="status">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-2xl text-success" aria-hidden="true">✓</div>
        <h1 className="text-3xl font-bold">You&apos;re going!</h1>
        <p className="mt-2 text-muted">
          Booking #{booking.id} confirmed: {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
          <span className="font-semibold text-ink">{booking.event.name}</span>.
        </p>
        <p className="mt-4 font-display text-2xl font-semibold">{formatPrice(booking.total_price)}</p>
        <p className="text-sm text-muted">{formatDateTime(booking.event.date_time)} · {booking.event.venue}</p>
      </div>
      <div className="flex justify-center gap-3">
        <Link to="/bookings" className="btn-primary">View my bookings</Link>
        <Link to="/" className="btn-secondary">Browse more events</Link>
      </div>
    </div>
  )
}
