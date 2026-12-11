import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as eventService from '../services/eventService'
import { ADMIN, apiError, makeEvent, renderApp } from './utils'

vi.mock('../services/eventService')

describe('Admin dashboard', () => {
  beforeEach(() => {
    vi.mocked(eventService.listEvents).mockResolvedValue([
      makeEvent({ id: 1, name: 'Rock Night', available_seats: 10 }),
      makeEvent({ id: 2, name: 'Tech Summit', available_seats: 0 }),
    ])
  })

  it('lists events with summary numbers', async () => {
    renderApp('/admin', { user: ADMIN })
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText('Sold out').nextSibling).toHaveTextContent('1')
  })

  it('deletes an event after confirmation', async () => {
    vi.mocked(eventService.deleteEvent).mockResolvedValue()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user } = renderApp('/admin', { user: ADMIN })

    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))

    expect(eventService.deleteEvent).toHaveBeenCalledWith(1)
    expect(await screen.findByText('"Rock Night" was deleted.')).toBeInTheDocument()
    expect(screen.queryByText('Rock Night')).not.toBeInTheDocument()
  })

  it('shows why a delete was refused', async () => {
    vi.mocked(eventService.deleteEvent).mockRejectedValue(apiError(409, 'This event has confirmed bookings'))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user } = renderApp('/admin', { user: ADMIN })

    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('confirmed bookings')
  })

  it('adds seats to an event', async () => {
    vi.mocked(eventService.addSeats).mockResolvedValue(makeEvent({ id: 2, name: 'Tech Summit', available_seats: 50 }))
    const { user } = renderApp('/admin', { user: ADMIN })

    const row = (await screen.findByText('Tech Summit')).closest('tr')
    await user.type(within(row).getByLabelText('Seats to add to Tech Summit'), '50')
    await user.click(within(row).getByRole('button', { name: 'Add' }))

    expect(eventService.addSeats).toHaveBeenCalledWith(2, 50)
    expect(await screen.findByText(/Added 50 seats to "Tech Summit"/)).toBeInTheDocument()
  })
})

describe('Create and edit event', () => {
  it('validates the form, then sends a well-formed payload', async () => {
    vi.mocked(eventService.createEvent).mockResolvedValue(makeEvent())
    vi.mocked(eventService.listEvents).mockResolvedValue([])
    const { user } = renderApp('/admin/events/new', { user: ADMIN })

    await user.click(screen.getByRole('button', { name: 'Create event' }))
    expect(screen.getByText('Event code is required.')).toBeInTheDocument()
    expect(eventService.createEvent).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Event code'), 'jazz-01')
    await user.type(screen.getByLabelText('Event name'), 'Jazz Night')
    await user.type(screen.getByLabelText('Venue'), 'Blue Room')
    await user.selectOptions(screen.getByLabelText('Category'), 'concert')
    await user.type(screen.getByLabelText('Date and time'), '2031-06-01T20:00')
    await user.type(screen.getByLabelText('Ticket price'), '30')
    await user.type(screen.getByLabelText('Seats available'), '120')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(eventService.createEvent).toHaveBeenCalledWith({
      event_code: 'jazz-01',
      name: 'Jazz Night',
      venue: 'Blue Room',
      category: 'concert',
      date_time: new Date('2031-06-01T20:00').toISOString(),
      ticket_price: '30',
      available_seats: 120,
    })
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument()
  })

  it('shows a duplicate event code error from the API', async () => {
    vi.mocked(eventService.createEvent).mockRejectedValue(apiError(409, "An event with code 'JAZZ-01' already exists"))
    const { user } = renderApp('/admin/events/new', { user: ADMIN })

    await user.type(screen.getByLabelText('Event code'), 'JAZZ-01')
    await user.type(screen.getByLabelText('Event name'), 'Jazz Night')
    await user.type(screen.getByLabelText('Venue'), 'Blue Room')
    await user.type(screen.getByLabelText('Date and time'), '2031-06-01T20:00')
    await user.type(screen.getByLabelText('Ticket price'), '30')
    await user.type(screen.getByLabelText('Seats available'), '120')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists')
  })

  it('loads an event for editing and saves changes without touching seats', async () => {
    vi.mocked(eventService.getEvent).mockResolvedValue(makeEvent({ id: 9, name: 'Old Name' }))
    vi.mocked(eventService.updateEvent).mockResolvedValue(makeEvent({ id: 9, name: 'New Name' }))
    vi.mocked(eventService.listEvents).mockResolvedValue([])
    const { user } = renderApp('/admin/events/9/edit', { user: ADMIN })

    const name = await screen.findByLabelText('Event name')
    expect(name).toHaveValue('Old Name')
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument()

    await user.clear(name)
    await user.type(name, 'New Name')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(eventService.updateEvent).toHaveBeenCalledWith('9', expect.objectContaining({ name: 'New Name' }))
    expect(eventService.updateEvent.mock.calls[0][1]).not.toHaveProperty('available_seats')
  })
})
