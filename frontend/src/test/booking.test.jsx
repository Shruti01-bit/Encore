import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as bookingService from '../services/bookingService'
import * as eventService from '../services/eventService'
import { USER, apiError, makeBooking, makeEvent, renderApp } from './utils'

vi.mock('../services/eventService')
vi.mock('../services/bookingService')

function openBookingPage(event = makeEvent({ id: 4, ticket_price: '25.00', available_seats: 5 })) {
  vi.mocked(eventService.getEvent).mockResolvedValue(event)
  return renderApp(`/events/${event.id}/book`, { user: USER })
}

describe('Ticket booking page', () => {
  it('updates the total as the ticket count changes', async () => {
    const { user } = openBookingPage()
    const input = await screen.findByLabelText('Number of tickets')
    const total = screen.getByTestId('booking-total')
    expect(total).toHaveTextContent('25.00')

    await user.click(screen.getByRole('button', { name: 'One ticket more' }))
    expect(input).toHaveValue(2)
    expect(total).toHaveTextContent('50.00')

    await user.clear(input)
    await user.type(input, '4')
    expect(total).toHaveTextContent('100.00')
  })

  it.each([
    ['0', 'Tickets must be a whole number of at least 1.'],
    ['6', 'Only 5 seats are available.'],
  ])('rejects %s tickets without calling the API', async (value, message) => {
    const { user } = openBookingPage()
    const input = await screen.findByLabelText('Number of tickets')
    await user.clear(input)
    await user.type(input, value)
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(screen.getByText(message)).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(bookingService.bookTickets).not.toHaveBeenCalled()
  })

  it('books the tickets and shows a confirmation', async () => {
    vi.mocked(bookingService.bookTickets).mockResolvedValue(
      makeBooking({ id: 42, tickets: 3, total_price: '75.00', event: { ...makeEvent({ name: 'Rock Night' }) } }),
    )
    const { user } = openBookingPage()
    const input = await screen.findByLabelText('Number of tickets')
    await user.clear(input)
    await user.type(input, '3')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('heading', { name: /You're going/ })).toBeInTheDocument()
    expect(screen.getByText(/Booking #42 confirmed: 3 tickets/)).toBeInTheDocument()
    expect(bookingService.bookTickets).toHaveBeenCalledWith(4, 3)
    expect(screen.getByRole('link', { name: 'View my bookings' })).toBeInTheDocument()
  })

  it('shows the API error when seats ran out meanwhile, and refreshes the seat count', async () => {
    vi.mocked(bookingService.bookTickets).mockRejectedValue(
      apiError(409, 'Not enough seats available: requested 2, only 1 left'),
    )
    const { user } = openBookingPage()
    await screen.findByLabelText('Number of tickets')
    vi.mocked(eventService.getEvent).mockResolvedValue(makeEvent({ id: 4, available_seats: 1 }))
    await user.click(screen.getByRole('button', { name: 'One ticket more' }))
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('only 1 left')
    expect(await screen.findByText('1')).toBeInTheDocument()
  })

  it('does not offer booking for a sold-out event', async () => {
    openBookingPage(makeEvent({ id: 4, available_seats: 0 }))
    expect(await screen.findByText('This event is sold out.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm booking' })).not.toBeInTheDocument()
  })

  it('does not offer booking for an event that has started', async () => {
    openBookingPage(makeEvent({ id: 4, date_time: new Date(Date.now() - 60_000).toISOString() }))
    expect(await screen.findByText(/already started/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm booking' })).not.toBeInTheDocument()
  })
})
