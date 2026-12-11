import { useState } from 'react'
import { CATEGORIES, capitalize } from '../utils/format'

export const EMPTY_FILTERS = {
  name: '', venue: '', category: '', date_from: '', date_to: '', min_price: '', max_price: '',
}

/** Search & filter form. Calls onSearch(filters) on submit and onClear() on reset. */
export default function EventFilters({ onSearch, onClear }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [showMore, setShowMore] = useState(false)
  const [error, setError] = useState('')

  const update = (field) => (e) => setFilters((f) => ({ ...f, [field]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    if (filters.date_from && filters.date_to && filters.date_from > filters.date_to) {
      return setError('"From" date must be on or before the "To" date.')
    }
    if (filters.min_price !== '' && filters.max_price !== '' && Number(filters.min_price) > Number(filters.max_price)) {
      return setError('Minimum price must not be greater than maximum price.')
    }
    setError('')
    onSearch(filters)
  }

  function handleClear() {
    setFilters(EMPTY_FILTERS)
    setError('')
    onClear()
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 sm:p-5" role="search" aria-label="Search events">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="f-name" className="sr-only">Event name</label>
          <input id="f-name" className="input" placeholder="Search by event name" value={filters.name} onChange={update('name')} />
        </div>
        <div>
          <label htmlFor="f-category" className="sr-only">Category</label>
          <select id="f-category" className="input" value={filters.category} onChange={update('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">Search</button>
          <button type="button" className="btn-secondary" onClick={handleClear}>Clear</button>
        </div>
      </div>

      <button
        type="button"
        className="mt-3 text-sm font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
        aria-expanded={showMore}
        onClick={() => setShowMore((v) => !v)}
      >
        {showMore ? 'Fewer filters' : 'More filters (venue, dates, price)'}
      </button>

      {showMore && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <label htmlFor="f-venue" className="label">Venue</label>
            <input id="f-venue" className="input" placeholder="Any venue" value={filters.venue} onChange={update('venue')} />
          </div>
          <div>
            <label htmlFor="f-from" className="label">From</label>
            <input id="f-from" type="date" className="input" value={filters.date_from} onChange={update('date_from')} />
          </div>
          <div>
            <label htmlFor="f-to" className="label">To</label>
            <input id="f-to" type="date" className="input" value={filters.date_to} onChange={update('date_to')} />
          </div>
          <div>
            <label htmlFor="f-min" className="label">Min price</label>
            <input id="f-min" type="number" min="0" step="0.01" className="input" value={filters.min_price} onChange={update('min_price')} />
          </div>
          <div>
            <label htmlFor="f-max" className="label">Max price</label>
            <input id="f-max" type="number" min="0" step="0.01" className="input" value={filters.max_price} onChange={update('max_price')} />
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
    </form>
  )
}
