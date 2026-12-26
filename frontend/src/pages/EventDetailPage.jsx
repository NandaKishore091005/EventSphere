import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Bookmark,
  CheckCircle2,
  Building2,
  Mail,
  Tag,
  AlertTriangle,
  Eye,
} from 'lucide-react'
import api, { getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDateTime, formatPrice } from '../utils/format'
import { LoadingSpinner, StatusBadge } from '../components/CommonUI'

export default function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [registering, setRegistering] = useState(false)
  const [bookmarking, setBookmarking] = useState(false)
  const [error, setError] = useState('')

  const fetchEvent = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get(`/events/${id}/`)
      setEvent(res.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Event not found.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchEvent()
  }, [fetchEvent])

  const handleRegister = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a student to register for events.')
      navigate('/login')
      return
    }
    setRegistering(true)
    try {
      const res = await api.post('/registrations/', { event: event.id })
      toast.success(res.data.message || 'Registered successfully!')
      setEvent((prev) => ({
        ...prev,
        is_registered: true,
        user_registration_id: res.data.registration.id,
        registered_count: (prev.registered_count || 0) + 1,
        available_seats: Math.max((prev.available_seats || 1) - 1, 0),
      }))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setRegistering(false)
    }
  }

  const handleCancelRegistration = async () => {
    if (!event?.user_registration_id) return
    setRegistering(true)
    try {
      await api.delete(`/registrations/${event.user_registration_id}/`)
      toast.info('Your registration has been cancelled.')
      setEvent((prev) => ({
        ...prev,
        is_registered: false,
        user_registration_id: null,
        registered_count: Math.max((prev.registered_count || 1) - 1, 0),
        available_seats: (prev.available_seats || 0) + 1,
      }))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setRegistering(false)
    }
  }

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save bookmarks.')
      return
    }
    setBookmarking(true)
    try {
      if (event.is_bookmarked && event.user_bookmark_id) {
        await api.delete(`/bookmarks/${event.user_bookmark_id}/`)
        setEvent((prev) => ({ ...prev, is_bookmarked: false, user_bookmark_id: null }))
        toast.info('Removed from bookmarks.')
      } else {
        const res = await api.post('/bookmarks/', { event: event.id })
        setEvent((prev) => ({
          ...prev,
          is_bookmarked: true,
          user_bookmark_id: res.data.bookmark.id,
        }))
        toast.success('Event bookmarked!')
      }
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBookmarking(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading event details..." />

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="card p-10">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">Event Unavailable</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <Link to="/events" className="btn-primary mt-6">
            Back to Events
          </Link>
        </div>
      </div>
    )
  }

  const deadlinePassed = new Date(event.registration_deadline) < new Date()
  const seatsLeft = event.available_seats ?? 0
  const capacityPercent = Math.min(100, Math.round(((event.registered_count || 0) / Math.max(event.capacity, 1)) * 100))
  const tagList = (event.tags || '').split(',').map((t) => t.trim()).filter(Boolean)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Explore Events
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Poster Card */}
          <div className="card overflow-hidden">
            <div className="aspect-[16/9] w-full bg-slate-100">
              <img
                src={event.display_poster || event.poster_url || '/posters/default-event.svg'}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: `${event.category_color || '#4f46e5'}15`,
                    color: event.category_color || '#4f46e5',
                  }}
                >
                  {event.category_name}
                </span>
                {event.status !== 'approved' && <StatusBadge status={event.status} />}
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Eye className="h-3.5 w-3.5" /> {event.views_count} views
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {event.title}
              </h1>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-600">
                <Building2 className="h-4 w-4 text-brand-600" />
                {event.college_name}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-lg font-bold text-slate-900">About This Event</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                  {event.description}
                </p>
              </div>

              {tagList.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-6">
                  <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Tag className="h-3.5 w-3.5" /> Topics & Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {tagList.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Organizer Card */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900">Organizer Information</h2>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-base font-extrabold text-brand-700">
                  {event.organizer_name?.charAt(0)?.toUpperCase() || 'O'}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{event.organizer_name}</p>
                  <p className="text-xs font-medium text-slate-500">{event.organizer_org}</p>
                </div>
              </div>
              <a
                href={`mailto:${event.organizer_email}`}
                className="btn-secondary !py-2 !text-xs"
              >
                <Mail className="h-3.5 w-3.5" /> Contact Organizer
              </a>
            </div>
          </div>
        </div>

        {/* Right Sticky Action Card */}
        <div className="lg:col-span-1">
          <div className="card sticky top-24 space-y-5 p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entry Fee</p>
                <p className="text-2xl font-extrabold text-slate-900">{formatPrice(event.entry_fee)}</p>
              </div>
              <button
                onClick={handleToggleBookmark}
                disabled={bookmarking}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                  event.is_bookmarked
                    ? 'border-brand-200 bg-brand-50 text-brand-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
                aria-label="Toggle bookmark"
              >
                <Bookmark className={`h-5 w-5 ${event.is_bookmarked ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Date & Time</p>
                  <p className="font-semibold text-slate-900">{formatDateTime(event.event_date)}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Venue & City</p>
                  <p className="font-semibold text-slate-900">{event.venue}</p>
                  <p className="text-xs text-slate-500">{event.city}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Registration Deadline</p>
                  <p className={`font-semibold ${deadlinePassed ? 'text-rose-600' : 'text-slate-900'}`}>
                    {formatDateTime(event.registration_deadline)}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                    <Users className="h-3.5 w-3.5" /> Seats Filled
                  </span>
                  <span className="font-bold text-slate-900">
                    {event.registered_count} / {event.capacity}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      seatsLeft === 0 ? 'bg-rose-500' : 'bg-brand-600'
                    }`}
                    style={{ width: `${capacityPercent}%` }}
                  />
                </div>
                <p className={`mt-1.5 text-xs font-semibold ${seatsLeft === 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {seatsLeft === 0 ? 'Event is at full capacity' : `${seatsLeft} seats remaining`}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2">
              {event.is_registered ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-4 w-4" /> You are registered!
                  </div>
                  <button
                    onClick={handleCancelRegistration}
                    disabled={registering}
                    className="btn-secondary w-full !text-rose-600 hover:!bg-rose-50"
                  >
                    {registering ? 'Updating...' : 'Cancel Registration'}
                  </button>
                </div>
              ) : event.status !== 'approved' ? (
                <div className="rounded-xl bg-amber-50 px-4 py-3 text-center text-xs font-semibold text-amber-800">
                  Registration opens once approved by admin.
                </div>
              ) : deadlinePassed ? (
                <button disabled className="btn-secondary w-full cursor-not-allowed">
                  Registration Closed
                </button>
              ) : seatsLeft <= 0 ? (
                <button disabled className="btn-secondary w-full cursor-not-allowed">
                  Event Full
                </button>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={registering || (isAuthenticated && user?.role === 'organizer' && user?.id === event.organizer)}
                  className="btn-primary w-full !py-3 text-base"
                >
                  {registering ? 'Registering...' : 'Register Now'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
