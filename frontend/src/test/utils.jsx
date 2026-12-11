import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { AuthProvider } from '../context/AuthContext'
import { TOKEN_KEY, USER_KEY } from '../services/api'

export const USER = { id: 1, name: 'Alice Smith', email: 'alice@example.com', role: 'user' }
export const ADMIN = { id: 2, name: 'Ada Admin', email: 'admin@example.com', role: 'admin' }

const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString()

export function makeEvent(overrides = {}) {
  return {
    id: 1,
    event_code: 'ROCK-1',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date_time: inDays(10),
    ticket_price: '50.00',
    available_seats: 100,
    created_at: inDays(-1),
    updated_at: inDays(-1),
    ...overrides,
  }
}

export function makeBooking(overrides = {}) {
  return {
    id: 7,
    user_id: USER.id,
    event_id: 1,
    tickets: 2,
    unit_price: '50.00',
    total_price: '100.00',
    status: 'confirmed',
    booked_at: inDays(-1),
    cancelled_at: null,
    can_cancel: true,
    event: { id: 1, event_code: 'ROCK-1', name: 'Rock Night', venue: 'City Arena', category: 'concert', date_time: inDays(10) },
    ...overrides,
  }
}

/** Render the whole app at `route`, optionally signed in as `user`. */
export function renderApp(route = '/', { user = null } = {}) {
  if (user) {
    localStorage.setItem(TOKEN_KEY, 'test-token')
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    ),
  }
}

/** A rejected Axios-style error carrying a FastAPI `detail`. */
export function apiError(status, detail) {
  const error = new Error(`Request failed with status ${status}`)
  error.response = { status, data: { detail } }
  return error
}
