import { Link, useNavigate } from 'react-router-dom'
import CategoryBadge from './CategoryBadge'
import { bookingBlockReason, formatDateTime, formatPrice } from '../utils/format'

/** An event shown as a ticket: details on the left, price and the Book button on the stub. */
export default function EventCard({ event }) {
  const navigate = useNavigate()
  const blocked = bookingBlockReason(event)
  const fewLeft = !blocked && event.available_seats <= 10

  return (
    <article className="card group relative flex flex-col overflow-hidden sm:flex-row" aria-label={event.name}>
      <div className="flex-1 p-5">
        <div className="mb-3 flex items-center gap-2">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-xs text-muted">{event.event_code}</span>
        </div>
        <h3 className="text-xl font-semibold leading-snug">
          <Link to={`/events/${event.id}`} className="hover:text-accent">
            {event.name}
          </Link>
        </h3>
        <p className="mt-2 text-sm text-muted">{formatDateTime(event.date_time)}</p>
        <p className="text-sm text-muted">{event.venue}</p>
      </div>

      {/* Perforated edge between the ticket body and its stub */}
      <div className="relative hidden border-l border-dashed border-line sm:block" aria-hidden="true">
        <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border border-line bg-paper" />
        <span className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full border border-line bg-paper" />
      </div>
      <div className="border-t border-dashed border-line sm:hidden" aria-hidden="true" />

      <div className="flex items-center justify-between gap-4 p-5 sm:w-48 sm:flex-col sm:items-stretch sm:justify-center sm:text-center">
        <div>
          <p className="font-display text-2xl font-semibold">{formatPrice(event.ticket_price)}</p>
          <p className={`text-xs ${fewLeft ? 'font-semibold text-accent' : 'text-muted'}`}>
            {blocked === 'Sold out' ? 'No seats left' : `${event.available_seats} seats left`}
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={Boolean(blocked)}
          onClick={() => navigate(`/events/${event.id}/book`)}
          aria-label={blocked ? `${event.name}: ${blocked}` : `Book ${event.name}`}
        >
          {blocked || 'Book'}
        </button>
      </div>
    </article>
  )
}
