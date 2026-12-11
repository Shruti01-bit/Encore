import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { Alert } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/api'
import { AuthShell } from './LoginPage'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateRegistration(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Name is required.'
  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  if (values.password.length < 8) errors.password = 'Password must be at least 8 characters.'
  else if (values.password.length > 72) errors.password = 'Password must be at most 72 characters.'
  if (values.confirm !== values.password) errors.confirm = 'Passwords do not match.'
  return errors
}

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateRegistration(values)
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setServerError('')
    try {
      await register(values.name.trim(), values.email.trim(), values.password)
      navigate('/login', { state: { registered: true } })
    } catch (error) {
      setServerError(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Book seats for concerts, conferences, sports and theatre.">
      {serverError && <Alert>{serverError}</Alert>}
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <FormField label="Full name" autoComplete="name" value={values.name} onChange={update('name')} error={errors.name} />
        <FormField label="Email" type="email" autoComplete="email" value={values.email} onChange={update('email')} error={errors.email} />
        <FormField label="Password" type="password" autoComplete="new-password" value={values.password} onChange={update('password')} error={errors.password} hint="At least 8 characters" />
        <FormField label="Confirm password" type="password" autoComplete="new-password" value={values.confirm} onChange={update('confirm')} error={errors.confirm} />
        <button type="submit" className="btn-primary mt-2 w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="text-center text-sm text-muted">
        Already registered? <Link to="/login" className="font-semibold text-accent hover:underline">Log in</Link>
      </p>
    </AuthShell>
  )
}
