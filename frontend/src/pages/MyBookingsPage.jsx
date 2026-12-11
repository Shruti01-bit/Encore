import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, EmptyState, Spinner } from '../components/Feedback'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { cancelBooking, getMyBookings } from '../services/bookingService'
import { formatDateTime, formatPrice } from '../utils/format'

export default function MyBookingsPage() {
  const { data: bookings, error, loading, reload, setData } = useAsync(getMyBookings, [])
  const [pendingId, setPendingId] = useState(null)
  const [message, setMessage] = useState(null)

  async function handleCancel(booking) {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for "${booking.event.name}"?`)) return
    setPendingId(booking.id)
    setMessage(null)
    try {
      const updated = await cancelBooking(booking.id)
      setData((list) => list.map((b) => (b.id === updated.id ? updated : b)))
      setMessage({ kind: 'success', text: `Booking #${updated.id} cancelled. Your seats have been released.` })
    } catch (err) {
      setMessage({ kind: 'error', text: getErrorMessage(err) })
      reload()
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl font-bold">My bookings</h1>
        <p className="mt-1 text-muted">Bookings can be cancelled any time before the event starts.</p>
      </div>

      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {loading && !bookings && <Spinner label="Loading your bookings…" />}
      {error && <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>}

      {bookings && bookings.length === 0 && (
        <EmptyState title="No bookings yet" action={<Link to="/" className="btn-primary">Browse events</Link>}>
          When you book tickets they will show up here.
        </EmptyState>
      )}

      {bookings && bookings.length > 0 && (
        <ul className="grid gap-3">
          {bookings.map((b) => (
            <li key={b.id} className={`card flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${b.status === 'cancelled' ? 'opacity-70' : ''}`}>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={b.status} />
                  <span className="font-mono text-xs text-muted">Booking #{b.id} · {b.event.event_code}</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold">{b.event.name}</h2>
                <p className="text-sm text-muted">{formatDateTime(b.event.date_time)} · {b.event.venue}</p>
                <p className="mt-1 text-xs text-muted">Booked {formatDateTime(b.booked_at)}</p>
              </div>
              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="text-right">
                  <p className="font-display text-xl font-semibold">{formatPrice(b.total_price)}</p>
                  <p className="text-xs text-muted">{b.tickets} × {formatPrice(b.unit_price)}</p>
                </div>
                {b.can_cancel && (
                  <button
                    type="button"
                    className="btn-danger"
                    disabled={pendingId === b.id}
                    onClick={() => handleCancel(b)}
                    aria-label={`Cancel booking #${b.id} for ${b.event.name}`}
                  >
                    {pendingId === b.id ? 'Cancelling…' : 'Cancel'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const style = status === 'confirmed' ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-700'
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}>{status}</span>
}
