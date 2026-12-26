import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../services/api'
import EventCard from '../components/EventCard'
import { EmptyState, LoadingSpinner } from '../components/CommonUI'

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [events, setEvents] = useState([])
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [prevPage, setPrevPage] = useState(null)
  const [loading, setLoading] = useState(true)

  const [categories, setCategories] = useState([])
  const [colleges, setColleges] = useState([])
  const [cities, setCities] = useState([])

  // Filter state synced from URL
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const category = searchParams.get('category') || ''
  const college = searchParams.get('college') || ''
  const city = searchParams.get('city') || ''
  const date = searchParams.get('date') || ''
  const sort = searchParams.get('sort') || 'upcoming'
  const page = Number(searchParams.get('page') || 1)

  // Load filter metadata once
  useEffect(() => {
    Promise.all([
      api.get('/events/categories/'),
      api.get('/colleges/'),
      api.get('/events/cities/'),
    ])
      .then(([catRes, colRes, cityRes]) => {
        setCategories(catRes.data || [])
        setColleges(colRes.data || [])
        setCities(cityRes.data?.cities || [])
      })
      .catch(() => {})
  }, [])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearch('')
    setSearchParams({})
  }

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (searchParams.get('search')) params.set('search', searchParams.get('search'))
      if (category) params.set('category', category)
      if (college) params.set('college', college)
      if (city) params.set('city', city)
      if (date) params.set('date', date)
      if (sort) params.set('sort', sort)
      params.set('page', String(page))

      const res = await api.get(`/events/?${params.toString()}`)
      setEvents(res.data.results || [])
      setCount(res.data.count || 0)
      setNextPage(res.data.next)
      setPrevPage(res.data.previous)
    } catch (err) {
      console.error(err)
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [searchParams, category, college, city, date, sort, page])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateParam('search', search.trim())
  }

  const hasActiveFilters = !!(searchParams.get('search') || category || college || city || date)
  const totalPages = Math.max(Math.ceil(count / 9), 1)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Explore Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse {count} approved college {count === 1 ? 'event' : 'events'} across hackathons, workshops, fests & more.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="input-field !w-auto !py-2"
          >
            <option value="upcoming">Upcoming Soon</option>
            <option value="popular">Most Popular</option>
            <option value="deadline">Closing Soon</option>
            <option value="newest">Recently Added</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card mb-8 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" />
            Search & Filters
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <X className="h-3.5 w-3.5" /> Clear all
            </button>
          )}
        </div>

        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event title, skill, topic..."
              className="input-field !pl-10"
            />
          </div>

          <select
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={college}
            onChange={(e) => updateParam('college', e.target.value)}
            className="input-field"
          >
            <option value="">All Colleges</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.short_name || c.name}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => updateParam('city', e.target.value)}
            className="input-field"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => updateParam('date', e.target.value)}
            className="input-field"
            title="Filter by event date"
          />
        </form>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Searching events..." />
      ) : events.length === 0 ? (
        <EmptyState
          title="No matching events found"
          description="Try broadening your search terms or clearing a filter to discover more college events."
          action={
            <button onClick={clearFilters} className="btn-primary">
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                disabled={!prevPage}
                onClick={() => updateParam('page', String(page - 1))}
                className="btn-secondary !px-4 !py-2"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={!nextPage}
                onClick={() => updateParam('page', String(page + 1))}
                className="btn-secondary !px-4 !py-2"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
