import { useCallback, useState } from 'react'
import EventCard from '../components/EventCard'
import EventFilters from '../components/EventFilters'
import { Alert, EmptyState, Spinner } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import useAsync from '../hooks/useAsync'
import { getErrorMessage } from '../services/api'
import { listEvents, searchEvents } from '../services/eventService'
import { dayBoundary } from '../utils/format'

/** Homepage: every upcoming event, with search and filters. */
export default function EventsPage() {
  const { user } = useAuth()
  const [filters, setFilters] = useState(null) // null = no search, show everything

  const loader = useCallback(() => {
    if (!filters) return listEvents()
    return searchEvents({
      ...filters,
      date_from: dayBoundary(filters.date_from),
      date_to: dayBoundary(filters.date_to, true),
    })
  }, [filters])
  const { data: events, error, loading, reload } = useAsync(loader, [loader])

  return (
    <div className="grid gap-8">
      <section className="grid gap-2">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Hi {user?.name?.split(' ')[0]}</p>
        <h1 className="text-4xl font-bold sm:text-5xl">What&apos;s on next</h1>
        <p className="max-w-xl text-muted">Pick an event, choose how many seats you want, and you&apos;re in.</p>
      </section>

      <EventFilters onSearch={(f) => setFilters({ ...f })} onClear={() => setFilters(null)} />

      <section aria-labelledby="results-heading" aria-busy={loading}>
        <h2 id="results-heading" className="sr-only">Events</h2>
        {loading && !events && <Spinner label="Loading events…" />}
        {error && <Alert onRetry={reload}>{getErrorMessage(error)}</Alert>}
        {events && events.length === 0 && (
          <EmptyState title={filters ? 'No events match your search' : 'No upcoming events yet'}>
            {filters ? 'Try different filters or clear the search.' : 'Check back soon — new events are added regularly.'}
          </EmptyState>
        )}
        {events && events.length > 0 && (
          <>
            <p className="mb-3 text-sm text-muted">{events.length} {events.length === 1 ? 'event' : 'events'}{filters ? ' found' : ' coming up'}</p>
            <div className={`grid gap-4 lg:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
              {events.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
