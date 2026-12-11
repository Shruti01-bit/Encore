import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import CategoryBadge from '../components/CategoryBadge'
import { Alert, Spinner } from '../components/Feedback'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { getEvent } from '../services/eventService'
import { bookingBlockReason, formatDateTime, formatPrice } from '../utils/format'

export default function EventDetailsPage() {
  const { id } = useParams()
  const loader = useCallback(() => getEvent(id), [id])
  const { data: event, error, loading, reload } = useAsync(loader, [loader])

  if (loading && !event) return <Spinner label="Loading event…" />
  if (error) return <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>

  const blocked = bookingBlockReason(event)

  return (
    <div className="grid gap-6">
      <Link to="/" className="text-sm font-medium text-muted hover:text-ink">← All events</Link>
      <article className="card overflow-hidden">
        <div className="bg-ink px-6 py-10 text-white sm:px-10">
          <div className="mb-4 flex items-center gap-3">
            <CategoryBadge category={event.category} />
            <span className="font-mono text-xs text-white/60">{event.event_code}</span>
          </div>
          <h1 className="text-4xl font-bold sm:text-5xl">{event.name}</h1>
        </div>
        <dl className="grid gap-6 p-6 sm:grid-cols-4 sm:p-10">
          <Detail label="When">{formatDateTime(event.date_time)}</Detail>
          <Detail label="Where">{event.venue}</Detail>
          <Detail label="Price per ticket">{formatPrice(event.ticket_price)}</Detail>
          <Detail label="Seats available">{event.available_seats}</Detail>
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-line px-6 py-5 sm:px-10">
          <p className="text-sm text-muted">{blocked ? `${blocked} — booking is closed.` : 'Seats are confirmed instantly.'}</p>
          {blocked ? (
            <button type="button" className="btn-primary" disabled>{blocked}</button>
          ) : (
            <Link to={`/events/${event.id}/book`} className="btn-primary">Book tickets</Link>
          )}
        </div>
      </article>
    </div>
  )
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  )
}
