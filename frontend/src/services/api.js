import axios from 'axios'

export const TOKEN_KEY = 'encore.token'
export const USER_KEY = 'encore.user'

/** Shared Axios instance for every call to the FastAPI backend. */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // An expired or invalid token: tell the app so it can sign the user out.
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('auth:expired'))
    }
    return Promise.reject(error)
  },
)

/** Turn any API error into one readable sentence for the UI. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return error?.request ? 'Cannot reach the server. Is the backend running?' : fallback
  }
  const detail = error.response.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0]
    const field = Array.isArray(first.loc) ? first.loc.filter((p) => p !== 'body' && p !== 'query').join('.') : ''
    const message = (first.msg || '').replace(/^Value error, /, '')
    return field ? `${field}: ${message}` : message || fallback
  }
  return fallback
}

export default api
