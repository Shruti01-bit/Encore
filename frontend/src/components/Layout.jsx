import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${isActive ? 'bg-ink text-white' : 'text-ink/70 hover:text-ink'}`

export default function Layout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const links = isAuthenticated ? (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>Events</NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>My Bookings</NavLink>
      {isAdmin && <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>Admin</NavLink>}
    </>
  ) : (
    <>
      <NavLink to="/login" className={linkClass} onClick={() => setOpen(false)}>Log in</NavLink>
      <NavLink to="/register" className={linkClass} onClick={() => setOpen(false)}>Sign up</NavLink>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-base text-white" aria-hidden="true">E</span>
            Encore
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{links}</nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated && (
              <>
                <span className="text-sm text-muted">
                  {user.name}
                  {isAdmin && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-white">Admin</span>}
                </span>
                <button type="button" className="btn-secondary px-4 py-1.5" onClick={handleLogout}>Log out</button>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary px-3 py-1.5 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            Menu
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
            {links}
            {isAuthenticated && (
              <button type="button" className="btn-secondary mt-2" onClick={handleLogout}>Log out</button>
            )}
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Encore · Event Ticket Booking
      </footer>
    </div>
  )
}
