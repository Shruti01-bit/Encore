import { describe, expect, it } from 'vitest'
import { bookingBlockReason, dayBoundary, fromLocalInputValue, toLocalInputValue } from '../utils/format'
import { getErrorMessage } from '../services/api'
import { validateTickets } from '../pages/BookingPage'
import { validateRegistration } from '../pages/RegisterPage'
import { validateEvent } from '../components/EventForm'
import { makeEvent } from './utils'

describe('bookingBlockReason', () => {
  it('allows booking an upcoming event with seats', () => {
    expect(bookingBlockReason(makeEvent())).toBeNull()
  })
  it('blocks a sold-out event', () => {
    expect(bookingBlockReason(makeEvent({ available_seats: 0 }))).toBe('Sold out')
  })
  it('blocks an event that has started, even with seats left', () => {
    const started = makeEvent({ date_time: new Date(Date.now() - 60_000).toISOString() })
    expect(bookingBlockReason(started)).toBe('Event has started')
  })
})

describe('date helpers', () => {
  it('round-trips a datetime-local value through ISO', () => {
    const iso = fromLocalInputValue('2031-05-04T18:30')
    expect(toLocalInputValue(iso)).toBe('2031-05-04T18:30')
  })
  it('turns a date into the start and end of that local day', () => {
    expect(new Date(dayBoundary('2031-05-04')).getHours()).toBe(0)
    expect(new Date(dayBoundary('2031-05-04', true)).getHours()).toBe(23)
    expect(dayBoundary('')).toBe('')
  })
})

describe('validateTickets', () => {
  it.each([
    ['', 'Enter how many tickets you want.'],
    ['0', 'Tickets must be a whole number of at least 1.'],
    ['-2', 'Tickets must be a whole number of at least 1.'],
    ['1.5', 'Tickets must be a whole number of at least 1.'],
    ['6', 'Only 5 seats are available.'],
  ])('rejects %j', (raw, message) => {
    expect(validateTickets(raw, 5)).toBe(message)
  })
  it('accepts a whole number within the seats available', () => {
    expect(validateTickets('5', 5)).toBeNull()
  })
})

describe('validateRegistration', () => {
  const valid = { name: 'Alice', email: 'alice@example.com', password: 'password1', confirm: 'password1' }
  it('accepts valid input', () => {
    expect(validateRegistration(valid)).toEqual({})
  })
  it('reports every problem', () => {
    expect(validateRegistration({ name: ' ', email: 'nope', password: 'short', confirm: 'x' })).toEqual({
      name: 'Name is required.',
      email: 'Enter a valid email address.',
      password: 'Password must be at least 8 characters.',
      confirm: 'Passwords do not match.',
    })
  })
})

describe('validateEvent', () => {
  const valid = {
    event_code: 'ROCK-1', name: 'Rock', venue: 'Arena', category: 'concert',
    date_time: '2031-01-01T20:00', ticket_price: '10.50', available_seats: '100',
  }
  it('accepts a valid event', () => {
    expect(validateEvent(valid)).toEqual({})
  })
  it('rejects bad codes, past dates, bad prices and bad seats', () => {
    const errors = validateEvent({
      ...valid, event_code: 'bad code', date_time: '2000-01-01T10:00', ticket_price: '1.234', available_seats: '2.5',
    })
    expect(Object.keys(errors).sort()).toEqual(['available_seats', 'date_time', 'event_code', 'ticket_price'])
  })
  it('does not require seats when editing', () => {
    expect(validateEvent({ ...valid, available_seats: '' }, { isEdit: true })).toEqual({})
  })
})

describe('getErrorMessage', () => {
  it('uses a string detail from the API', () => {
    expect(getErrorMessage({ response: { data: { detail: 'Not enough seats' } } })).toBe('Not enough seats')
  })
  it('summarises a validation error list', () => {
    const error = { response: { data: { detail: [{ loc: ['body', 'tickets'], msg: 'Input should be greater than or equal to 1' }] } } }
    expect(getErrorMessage(error)).toBe('tickets: Input should be greater than or equal to 1')
  })
  it('explains when the server cannot be reached', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/)
  })
})
