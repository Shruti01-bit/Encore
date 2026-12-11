import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as bookingService from '../services/bookingService'
import { USER, apiError, makeBooking, renderApp } from './utils'

vi.mock('../services/bookingService')

describe('My Bookings page', () => {
  it('shows an empty state when the user has no bookings', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([])
    renderApp('/bookings', { user: USER })
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse events' })).toBeInTheDocument()
  })

  it('shows Cancel only on bookings that can still be cancelled', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([
      makeBooking({ id: 1, can_cancel: true }),
      makeBooking({ id: 2, status: 'cancelled', can_cancel: false }),
      makeBooking({ id: 3, can_cancel: false }), // event already started
    ])
    renderApp('/bookings', { user: USER })

    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[0]).getByRole('button', { name: /Cancel booking #1/ })).toBeInTheDocument()
    expect(within(items[1]).queryByRole('button')).not.toBeInTheDocument()
    expect(within(items[1]).getByText('cancelled')).toBeInTheDocument()
    expect(within(items[2]).queryByRole('button')).not.toBeInTheDocument()
  })

  it('cancels a booking after confirmation and shows the new status', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([makeBooking({ id: 1 })])
    vi.mocked(bookingService.cancelBooking).mockResolvedValue(makeBooking({ id: 1, status: 'cancelled', can_cancel: false }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user } = renderApp('/bookings', { user: USER })

    await user.click(await screen.findByRole('button', { name: /Cancel booking #1/ }))

    expect(await screen.findByText(/Booking #1 cancelled/)).toBeInTheDocument()
    expect(bookingService.cancelBooking).toHaveBeenCalledWith(1)
    expect(screen.getByText('cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cancel booking/ })).not.toBeInTheDocument()
  })

  it('does nothing when the user dismisses the confirmation', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([makeBooking({ id: 1 })])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { user } = renderApp('/bookings', { user: USER })

    await user.click(await screen.findByRole('button', { name: /Cancel booking #1/ }))
    expect(bookingService.cancelBooking).not.toHaveBeenCalled()
  })

  it('shows the API error if cancellation is refused', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([makeBooking({ id: 1 })])
    vi.mocked(bookingService.cancelBooking).mockRejectedValue(
      apiError(400, 'Bookings can only be cancelled before the event starts'),
    )
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { user } = renderApp('/bookings', { user: USER })

    await user.click(await screen.findByRole('button', { name: /Cancel booking #1/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('before the event starts')
  })
})
