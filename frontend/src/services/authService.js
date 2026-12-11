import api from './api'

export async function login(email, password) {
  const { data } = await api.post('/api/auth/login', { email, password })
  return data // { access_token, token_type, user }
}

export async function register(name, email, password) {
  const { data } = await api.post('/api/auth/register', { name, email, password })
  return data
}
