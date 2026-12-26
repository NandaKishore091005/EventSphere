import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, MapPin, CalendarCheck, XCircle, ArrowRight } from 'lucide-react'
import api, { getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import { formatDateTime } from '../utils/format'
import { LoadingSpinner, EmptyState, StatusBadge } from '../components/CommonUI'

export default function MyRegistrationsPage() {
  const toast = useToast()
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const loadRegistrations = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/registrations/')
      setRegistrations(res.data || [])
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadRegistrations()
  }, [loadRegistrations])

  const handleCancel = async (regId, title) => {
    if (!window.confirm(`Cancel your registration for "${title}"?`)) return
    setBusyId(regId)
    try {
      await api.delete(`/registrations/${regId}/`)
      toast.info(`Registration cancelled for "${title}".`)
      setRegistrations((prev) => prev.map((r) => (r.id === regId ? { ...r, status: 'cancelled' } : r)))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <LoadingSpinner label="Loading your registrations..." />

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Registrations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Track all your registered college events, statuses, dates, and venues.
        </p>
      </div>

      {registrations.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No event registrations yet"
          description="Explore upcoming hackathons, workshops, and fests to reserve your first seat."
          action={
            <Link to="/events" className="btn-primary">
              Explore Events <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const ev = reg.event_detail
            if (!ev) return null
            const isPast = new Date(ev.event_date) <= new Date()
            return (
              <div
                key={reg.id}
                className="card flex flex-col gap-4 overflow-hidden p-4 transition hover:shadow-card sm:flex-row sm:items-center sm:p-5"
              >
                <Link to={`/events/${ev.id}`} className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-48">
                  <img
                    src={ev.display_poster || ev.poster_url || '/posters/default-event.svg'}
                    alt={ev.title}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={reg.status} />
                    <span className="text-xs font-semibold text-slate-500">{ev.category_name}</span>
                  </div>
                  <Link
                    to={`/events/${ev.id}`}
                    className="mt-1.5 block truncate text-lg font-bold text-slate-900 hover:text-brand-600"
                  >
                    {ev.title}
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-brand-500" />
                      {formatDateTime(ev.event_date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {ev.venue}, {ev.city}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <Link to={`/events/${ev.id}`} className="btn-secondary !px-4 !py-2 !text-xs">
                    View Event
                  </Link>
                  {reg.status === 'registered' && !isPast && (
                    <button
                      onClick={() => handleCancel(reg.id, ev.title)}
                      disabled={busyId === reg.id}
                      className="btn-secondary !px-4 !py-2 !text-xs !text-rose-600 hover:!bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {busyId === reg.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
