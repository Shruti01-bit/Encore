import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as eventService from '../services/eventService'
import { USER, apiError, makeEvent, renderApp } from './utils'

vi.mock('../services/eventService')

describe('Events homepage', () => {
  it('shows a loading state, then every upcoming event', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([
      makeEvent({ id: 1, name: 'Rock Night' }),
      makeEvent({ id: 2, name: 'Tech Summit', category: 'conference' }),
    ])
    renderApp('/', { user: USER })

    expect(screen.getByRole('status')).toHaveTextContent('Loading events')
    expect(await screen.findByRole('article', { name: 'Rock Night' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Tech Summit' })).toBeInTheDocument()
    expect(screen.getByText('2 events coming up')).toBeInTheDocument()
  })

  it('shows an empty state when there are no events', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([])
    renderApp('/', { user: USER })
    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument()
  })

  it('shows an error with a retry button when loading fails', async () => {
    vi.mocked(eventService.listEvents)
      .mockRejectedValueOnce(apiError(500, 'Server exploded'))
      .mockResolvedValueOnce([makeEvent()])
    const { user } = renderApp('/', { user: USER })

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('article', { name: 'Rock Night' })).toBeInTheDocument()
  })

  it('disables Book for sold-out and started events only', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([
      makeEvent({ id: 1, name: 'Open Event' }),
      makeEvent({ id: 2, name: 'Full Event', available_seats: 0 }),
      makeEvent({ id: 3, name: 'Started Event', date_time: new Date(Date.now() - 60_000).toISOString() }),
    ])
    renderApp('/', { user: USER })

    const open = await screen.findByRole('article', { name: 'Open Event' })
    expect(within(open).getByRole('button', { name: 'Book Open Event' })).toBeEnabled()
    const full = screen.getByRole('article', { name: 'Full Event' })
    expect(within(full).getByRole('button', { name: /Sold out/ })).toBeDisabled()
    const started = screen.getByRole('article', { name: 'Started Event' })
    expect(within(started).getByRole('button', { name: /Event has started/ })).toBeDisabled()
  })

  it('opens the booking page from the Book button', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([makeEvent({ id: 5, name: 'Jazz' })])
    vi.mocked(eventService.getEvent).mockResolvedValue(makeEvent({ id: 5, name: 'Jazz' }))
    const { user } = renderApp('/', { user: USER })

    await user.click(await screen.findByRole('button', { name: 'Book Jazz' }))
    expect(await screen.findByRole('heading', { name: 'Book tickets' })).toBeInTheDocument()
    expect(eventService.getEvent).toHaveBeenCalledWith('5')
  })

  it('searches with the chosen filters and can clear them', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([makeEvent({ name: 'Rock Night' })])
    vi.mocked(eventService.searchEvents).mockResolvedValue([])
    const { user } = renderApp('/', { user: USER })
    await screen.findByRole('article', { name: 'Rock Night' })

    await user.type(screen.getByLabelText('Event name'), 'jazz')
    await user.selectOptions(screen.getByLabelText('Category'), 'concert')
    await user.click(screen.getByRole('button', { name: /More filters/ }))
    await user.type(screen.getByLabelText('Venue'), 'arena')
    await user.type(screen.getByLabelText('Max price'), '80')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('No events match your search')).toBeInTheDocument()
    expect(eventService.searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'jazz', category: 'concert', venue: 'arena', max_price: '80', date_from: '', date_to: '' }),
    )

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(await screen.findByRole('article', { name: 'Rock Night' })).toBeInTheDocument()
  })

  it('rejects an inverted price range without calling the API', async () => {
    vi.mocked(eventService.listEvents).mockResolvedValue([])
    const { user } = renderApp('/', { user: USER })
    await user.click(screen.getByRole('button', { name: /More filters/ }))
    await user.type(screen.getByLabelText('Min price'), '100')
    await user.type(screen.getByLabelText('Max price'), '10')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByText(/Minimum price must not be greater/)).toBeInTheDocument()
    expect(eventService.searchEvents).not.toHaveBeenCalled()
  })
})

describe('Event details page', () => {
  it('shows the event and a Book tickets link', async () => {
    vi.mocked(eventService.getEvent).mockResolvedValue(makeEvent({ id: 3, name: 'Hamlet', venue: 'Royal Theatre' }))
    renderApp('/events/3', { user: USER })

    expect(await screen.findByRole('heading', { name: 'Hamlet' })).toBeInTheDocument()
    expect(screen.getByText('Royal Theatre')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book tickets' })).toHaveAttribute('href', '/events/3/book')
  })

  it('shows a 404 message for an unknown event', async () => {
    vi.mocked(eventService.getEvent).mockRejectedValue(apiError(404, 'Event 99 not found'))
    renderApp('/events/99', { user: USER })
    expect(await screen.findByRole('alert')).toHaveTextContent('Event 99 not found')
  })
})
