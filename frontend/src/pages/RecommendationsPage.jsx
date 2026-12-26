import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, MapPin, Sliders, Activity } from 'lucide-react'
import api from '../services/api'
import EventCard from '../components/EventCard'
import { LoadingSpinner, EmptyState } from '../components/CommonUI'

export default function RecommendationsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/recommendations/?limit=12')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingSpinner label="Running TF-IDF cosine similarity engine..." />

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* AI Engine Summary Banner */}
      <div className="mb-8 overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-600 via-brand-700 to-sky-600 p-7 text-white shadow-card sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {data?.algorithm || 'TF-IDF Vectorization + Cosine Similarity'}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your Personalized Event Feed
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-100 sm:text-base">
              We vectorize event titles, categories, descriptions, and tags using Scikit-learn TF-IDF, then rank
              matches via cosine similarity against your interests, past registrations, bookmarks, location, and seat availability.
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-brand-50 lg:self-center"
          >
            <Sliders className="h-4 w-4" />
            Tune My Interests
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-5 text-xs font-semibold">
          {data?.city_preference && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
              <MapPin className="h-3.5 w-3.5" /> Preferred City: {data.city_preference}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
            <Activity className="h-3.5 w-3.5" /> {data?.interactions_analyzed || 0} Interactions Analyzed
          </span>
          {data?.interests_used?.map((interest) => (
            <span key={interest} className="rounded-full bg-white/20 px-3 py-1">
              {interest}
            </span>
          ))}
        </div>
      </div>

      {!data?.results?.length ? (
        <EmptyState
          title="No recommendations available yet"
          description="Update your interests in your profile to help our AI match the best upcoming events for you."
          action={
            <Link to="/profile" className="btn-primary">
              Select Interests
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.results.map((event) => (
            <EventCard key={event.id} event={event} showMatchScore />
          ))}
        </div>
      )}
    </div>
  )
}
