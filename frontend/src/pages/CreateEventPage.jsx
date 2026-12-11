import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import EventForm from '../components/EventForm'
import { getErrorMessage } from '../services/api'
import { createEvent } from '../services/eventService'

export default function CreateEventPage() {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')

  async function handleSubmit(payload) {
    setServerError('')
    try {
      await createEvent(payload)
      navigate('/admin')
    } catch (err) {
      setServerError(getErrorMessage(err))
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <Link to="/admin" className="text-sm font-medium text-muted hover:text-ink">← Admin dashboard</Link>
      <h1 className="text-4xl font-bold">New event</h1>
      <EventForm onSubmit={handleSubmit} submitLabel="Create event" serverError={serverError} />
    </div>
  )
}
