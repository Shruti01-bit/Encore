import { useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryBadge from '../components/CategoryBadge'
import { Alert, EmptyState, Spinner } from '../components/Feedback'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { addSeats, deleteEvent, listEvents } from '../services/eventService'
import { formatDateTime, formatPrice } from '../utils/format'

export default function AdminDashboardPage() {
  const { data: events, error, loading, reload, setData } = useAsync(listEvents, [])
  const [message, setMessage] = useState(null)

  async function handleDelete(event) {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return
    setMessage(null)
    try {
      await deleteEvent(event.id)
      setData((list) => list.filter((e) => e.id !== event.id))
      setMessage({ kind: 'success', text: `"${event.name}" was deleted.` })
    } catch (err) {
      setMessage({ kind: 'error', text: getErrorMessage(err) })
    }
  }

  function handleSeatsAdded(updated, added) {
    setData((list) => list.map((e) => (e.id === updated.id ? updated : e)))
    setMessage({ kind: 'success', text: `Added ${added} seats to "${updated.name}". Now ${updated.available_seats} available.` })
  }

  const totalSeats = events?.reduce((sum, e) => sum + e.available_seats, 0) ?? 0
  const soldOut = events?.filter((e) => e.available_seats === 0).length ?? 0

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Admin</p>
          <h1 className="text-4xl font-bold">Manage events</h1>
        </div>
        <Link to="/admin/events/new" className="btn-primary">+ New event</Link>
      </div>

      {events && (
        <dl className="grid grid-cols-3 gap-3">
          <Stat label="Upcoming events" value={events.length} />
          <Stat label="Seats on sale" value={totalSeats} />
          <Stat label="Sold out" value={soldOut} />
        </dl>
      )}

      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {loading && !events && <Spinner label="Loading events…" />}
      {error && <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>}
      {events && events.length === 0 && (
        <EmptyState title="No upcoming events" action={<Link to="/admin/events/new" className="btn-primary">Create the first one</Link>}>
          Create an event to start selling tickets.
        </EmptyState>
      )}

      {events && events.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Event</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Price</th>
                <th scope="col" className="px-4 py-3">Seats</th>
                <th scope="col" className="px-4 py-3">Add seats</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{event.name}</p>
                    <p className="flex items-center gap-2 text-xs text-muted">
                      <span className="font-mono">{event.event_code}</span>
                      <CategoryBadge category={event.category} />
                    </p>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(event.date_time)}</td>
                  <td className="px-4 py-3">{formatPrice(event.ticket_price)}</td>
                  <td className="px-4 py-3 font-semibold">{event.available_seats}</td>
                  <td className="px-4 py-3"><AddSeatsForm event={event} onAdded={handleSeatsAdded} onError={(text) => setMessage({ kind: 'error', text })} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/events/${event.id}/edit`} className="btn-secondary px-3 py-1.5" aria-label={`Edit ${event.name}`}>Edit</Link>
                      <button type="button" className="btn-danger px-3 py-1.5" onClick={() => handleDelete(event)} aria-label={`Delete ${event.name}`}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="card p-4">
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-semibold">{value}</dd>
    </div>
  )
}

function AddSeatsForm({ event, onAdded, onError }) {
  const [seats, setSeats] = useState('')
  const [busy, setBusy] = useState(false)
  const inputId = `seats-${event.id}`

  async function handleSubmit(e) {
    e.preventDefault()
    const n = Number(seats)
    if (!Number.isInteger(n) || n < 1) return onError('Seats to add must be a whole number of at least 1.')
    setBusy(true)
    try {
      onAdded(await addSeats(event.id, n), n)
      setSeats('')
    } catch (err) {
      onError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <label htmlFor={inputId} className="sr-only">Seats to add to {event.name}</label>
      <input id={inputId} type="number" min="1" step="1" className="input w-20 px-2 py-1.5" value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="50" />
      <button type="submit" className="btn-secondary px-3 py-1.5" disabled={busy || !seats}>Add</button>
    </form>
  )
}
