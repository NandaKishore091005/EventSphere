import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Calendar, MapPin, Users, Sparkles, ArrowUpRight } from 'lucide-react'
import { formatDate, formatPrice } from '../utils/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api, { getErrorMessage } from '../services/api'

export default function EventCard({ event, onBookmarkChange, showMatchScore = false }) {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [bookmarked, setBookmarked] = useState(!!event.is_bookmarked)
  const [bookmarkId, setBookmarkId] = useState(event.user_bookmark_id || null)
  const [busy, setBusy] = useState(false)

  const handleBookmark = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isAuthenticated) {
      toast.info('Please sign in to bookmark events.')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      if (bookmarked && bookmarkId) {
        await api.delete(`/bookmarks/${bookmarkId}/`)
        setBookmarked(false)
        setBookmarkId(null)
        toast.info('Removed from bookmarks.')
      } else {
        const res = await api.post('/bookmarks/', { event: event.id })
        setBookmarked(true)
        setBookmarkId(res.data.bookmark.id)
        toast.success('Event saved to your bookmarks!')
      }
      if (onBookmarkChange) onBookmarkChange(event.id, !bookmarked)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const seatsLeft = event.available_seats ?? Math.max(event.capacity - (event.registered_count || 0), 0)
  const isFull = seatsLeft <= 0

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-hover"
    >
      {/* Poster Image */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <img
          src={event.display_poster || event.poster_url || '/posters/default-event.svg'}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />

        {/* Top badges */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {showMatchScore && event.match_score && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brand-700 shadow-sm backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                {event.match_score}% Match
              </span>
            )}
            {event.is_featured && !showMatchScore && (
              <span className="rounded-full bg-amber-400/95 px-2.5 py-1 text-xs font-bold text-amber-950 shadow-sm">
                Featured
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleBookmark}
            disabled={busy}
            className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition-all ${
              bookmarked
                ? 'bg-brand-600 text-white shadow-md'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-brand-600'
            }`}
            aria-label={bookmarked ? 'Remove bookmark' : 'Save bookmark'}
          >
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom price pill */}
        <div className="absolute bottom-3 right-3">
          <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {formatPrice(event.entry_fee)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide"
            style={{
              backgroundColor: `${event.category_color || '#4f46e5'}15`,
              color: event.category_color || '#4f46e5',
            }}
          >
            {event.category_name}
          </span>
          <span className="truncate text-xs font-semibold text-slate-500">
            {event.college_short_name || event.college_name}
          </span>
        </div>

        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
          {event.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {event.short_description || event.description}
        </p>

        {/* AI Recommendation explanation chip */}
        {showMatchScore && event.match_reasons?.length > 0 && (
          <div className="mt-3 rounded-xl bg-brand-50/70 px-3 py-2 text-[11px] font-medium text-brand-800">
            {event.match_reasons[0]}
          </div>
        )}

        <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-500" />
            <span className="font-medium">{formatDate(event.event_date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className={`inline-flex items-center gap-1 font-semibold ${isFull ? 'text-rose-600' : 'text-emerald-600'}`}>
              <Users className="h-3.5 w-3.5" />
              {isFull ? 'Full' : `${seatsLeft} seats left`}
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand-600 transition-transform group-hover:translate-x-0.5">
              View Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
