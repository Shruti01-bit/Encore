import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as authService from '../services/authService'
import * as eventService from '../services/eventService'
import { TOKEN_KEY } from '../services/api'
import { USER, apiError, renderApp } from './utils'

vi.mock('../services/authService')
vi.mock('../services/eventService')

beforeEach(() => {
  vi.mocked(eventService.listEvents).mockResolvedValue([])
})

describe('Login page', () => {
  it('shows validation messages and does not call the API when fields are empty', async () => {
    const { user } = renderApp('/login')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('logs in, stores the token and opens the events page', async () => {
    vi.mocked(authService.login).mockResolvedValue({ access_token: 'jwt-123', token_type: 'bearer', user: USER })
    const { user } = renderApp('/login')

    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: /what's on next/i })).toBeInTheDocument()
    expect(authService.login).toHaveBeenCalledWith('alice@example.com', 'Password123!')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-123')
  })

  it('shows the server error for wrong credentials', async () => {
    vi.mocked(authService.login).mockRejectedValue(apiError(401, 'Invalid email or password'))
    const { user } = renderApp('/login')

    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })
})

describe('Registration page', () => {
  it('validates the form before calling the API', async () => {
    const { user } = renderApp('/register')
    await user.type(screen.getByLabelText('Full name'), 'Alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'password1')
    await user.type(screen.getByLabelText('Confirm password'), 'password2')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('registers and sends the user to log in with a success message', async () => {
    vi.mocked(authService.register).mockResolvedValue({ ...USER })
    const { user } = renderApp('/register')

    await user.type(screen.getByLabelText('Full name'), 'Alice Smith')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'password1')
    await user.type(screen.getByLabelText('Confirm password'), 'password1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText(/Account created/)).toBeInTheDocument()
    expect(authService.register).toHaveBeenCalledWith('Alice Smith', 'alice@example.com', 'password1')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('shows a duplicate email error from the API', async () => {
    vi.mocked(authService.register).mockRejectedValue(apiError(409, 'An account with this email already exists'))
    const { user } = renderApp('/register')

    await user.type(screen.getByLabelText('Full name'), 'Alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'password1')
    await user.type(screen.getByLabelText('Confirm password'), 'password1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('already exists'))
  })
})
