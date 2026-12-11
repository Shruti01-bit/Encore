import api from './api'

export async function listEvents() {
  const { data } = await api.get('/api/events')
  return data
}

/** filters: { name, venue, category, date_from, date_to, min_price, max_price } — empty values are dropped. */
export async function searchEvents(filters) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  )
  const { data } = await api.get('/api/events/search', { params })
  return data
}

export async function getEvent(id) {
  const { data } = await api.get(`/api/events/${id}`)
  return data
}

export async function createEvent(payload) {
  const { data } = await api.post('/api/events', payload)
  return data
}

export async function updateEvent(id, payload) {
  const { data } = await api.put(`/api/events/${id}`, payload)
  return data
}

export async function deleteEvent(id) {
  await api.delete(`/api/events/${id}`)
}

export async function addSeats(id, seats) {
  const { data } = await api.post(`/api/events/${id}/add-seats`, { seats })
  return data
}
