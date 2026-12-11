const CURRENCY = import.meta.env.VITE_CURRENCY || 'USD'

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
})
const priceFormat = new Intl.NumberFormat(undefined, { style: 'currency', currency: CURRENCY })

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other']

export function formatDateTime(iso) {
  return dateTimeFormat.format(new Date(iso))
}

export function formatPrice(value) {
  return priceFormat.format(Number(value))
}

export function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
}

export function hasStarted(event, now = new Date()) {
  return new Date(event.date_time) <= now
}

export function isSoldOut(event) {
  return event.available_seats <= 0
}

/** Why an event cannot be booked, or null if it can. */
export function bookingBlockReason(event, now = new Date()) {
  if (hasStarted(event, now)) return 'Event has started'
  if (isSoldOut(event)) return 'Sold out'
  return null
}

/** ISO timestamp -> value for <input type="datetime-local"> in the user's time zone. */
export function toLocalInputValue(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** <input type="datetime-local"> value (local time) -> ISO timestamp in UTC. */
export function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : ''
}

/** <input type="date"> value -> ISO timestamp at the start or end of that local day. */
export function dayBoundary(value, end = false) {
  if (!value) return ''
  const [y, m, d] = value.split('-').map(Number)
  const date = end ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d, 0, 0, 0, 0)
  return date.toISOString()
}
