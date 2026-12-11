import api from './api'

export async function bookTickets(eventId, tickets) {
  const { data } = await api.post(`/api/events/${eventId}/book`, { tickets })
  return data
}

export async function getMyBookings() {
  const { data } = await api.get('/api/bookings/me')
  return data
}

export async function cancelBooking(bookingId) {
  const { data } = await api.post(`/api/bookings/${bookingId}/cancel`)
  return data
}
