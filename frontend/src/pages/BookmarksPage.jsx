import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Trash2, ArrowRight } from 'lucide-react'
import api, { getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import EventCard from '../components/EventCard'
import { LoadingSpinner, EmptyState } from '../components/CommonUI'

export default function BookmarksPage() {
  const toast = useToast()
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)

  const loadBookmarks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/bookmarks/')
      setBookmarks(res.data || [])
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadBookmarks()
  }, [loadBookmarks])

  const removeBookmark = async (bmId) => {
    try {
      await api.delete(`/bookmarks/${bmId}/`)
      setBookmarks((prev) => prev.filter((b) => b.id !== bmId))
      toast.info('Removed from bookmarks.')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner label="Loading saved events..." />

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Saved Bookmarks</h1>
        <p className="mt-1 text-sm text-slate-500">
          Events you saved for later. Bookmarks also help improve your AI recommendations.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarked events yet"
          description="Click the bookmark icon on any event card to save it here."
          action={
            <Link to="/events" className="btn-primary">
              Browse Events <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {bookmarks.map((bm) => (
            <div key={bm.id} className="relative">
              <EventCard
                event={{ ...bm.event_detail, is_bookmarked: true, user_bookmark_id: bm.id }}
                onBookmarkChange={(_, isNowSaved) => {
                  if (!isNowSaved) setBookmarks((prev) => prev.filter((item) => item.id !== bm.id))
                }}
              />
              <button
                onClick={() => removeBookmark(bm.id)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove Saved Event
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
