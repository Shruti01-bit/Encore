import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { Alert } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/api'

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const found = {}
    if (!values.email.trim()) found.email = 'Email is required.'
    if (!values.password) found.password = 'Password is required.'
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setServerError('')
    try {
      await login(values.email.trim(), values.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (error) {
      setServerError(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to browse events and manage your tickets.">
      {location.state?.registered && <Alert kind="success">Account created — you can log in now.</Alert>}
      {serverError && <Alert>{serverError}</Alert>}
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <FormField label="Email" type="email" autoComplete="email" value={values.email} onChange={update('email')} error={errors.email} />
        <FormField label="Password" type="password" autoComplete="current-password" value={values.password} onChange={update('password')} error={errors.password} />
        <button type="submit" className="btn-primary mt-2 w-full" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="text-center text-sm text-muted">
        New here? <Link to="/register" className="font-semibold text-accent hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  )
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="mx-auto grid max-w-md gap-5 py-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
      </div>
      <div className="card grid gap-5 p-6 sm:p-8">{children}</div>
    </div>
  )
}
