import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import EventForm from '../components/EventForm'
import { Alert, Spinner } from '../components/Feedback'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { getEvent, updateEvent } from '../services/eventService'

export default function EditEventPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const loader = useCallback(() => getEvent(id), [id])
  const { data: event, error, loading, reload } = useAsync(loader, [loader])
  const [serverError, setServerError] = useState('')

  async function handleSubmit(payload) {
    setServerError('')
    try {
      await updateEvent(id, payload)
      navigate('/admin')
    } catch (err) {
      setServerError(getErrorMessage(err))
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <Link to="/admin" className="text-sm font-medium text-muted hover:text-ink">← Admin dashboard</Link>
      <h1 className="text-4xl font-bold">Edit event</h1>
      {loading && !event && <Spinner label="Loading event…" />}
      {error && <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>}
      {event && (
        <>
          <p className="text-sm text-muted">Seats ({event.available_seats} available) are changed from the dashboard with “Add seats”.</p>
          <EventForm key={event.id} event={event} onSubmit={handleSubmit} submitLabel="Save changes" serverError={serverError} />
        </>
      )}
    </div>
  )
}
