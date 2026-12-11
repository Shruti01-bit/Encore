import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as eventService from '../services/eventService'
import * as bookingService from '../services/bookingService'
import { TOKEN_KEY } from '../services/api'
import { ADMIN, USER, renderApp } from './utils'

vi.mock('../services/eventService')
vi.mock('../services/bookingService')

beforeEach(() => {
  vi.mocked(eventService.listEvents).mockResolvedValue([])
  vi.mocked(bookingService.getMyBookings).mockResolvedValue([])
})

describe('Navigation and route guards', () => {
  it('sends anonymous visitors to the login page', async () => {
    renderApp('/bookings')
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(bookingService.getMyBookings).not.toHaveBeenCalled()
  })

  it('shows user links but no Admin link to a normal user', async () => {
    renderApp('/', { user: USER })
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toHaveTextContent('Events')
    expect(nav).toHaveTextContent('My Bookings')
    expect(nav).not.toHaveTextContent('Admin')
  })

  it('redirects a normal user away from admin pages', async () => {
    renderApp('/admin', { user: USER })
    expect(await screen.findByRole('heading', { name: /what's on next/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Manage events' })).not.toBeInTheDocument()
  })

  it('lets an admin open the dashboard from the nav', async () => {
    const { user } = renderApp('/', { user: ADMIN })
    await user.click(screen.getByRole('link', { name: 'Admin' }))
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument()
  })

  it('navigates to My Bookings', async () => {
    const { user } = renderApp('/', { user: USER })
    await user.click(screen.getByRole('link', { name: 'My Bookings' }))
    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument()
  })

  it('logs out and returns to the login page', async () => {
    const { user } = renderApp('/', { user: USER })
    await user.click(screen.getAllByRole('button', { name: 'Log out' })[0])
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('shows a not-found page for unknown URLs', () => {
    renderApp('/nope', { user: USER })
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
