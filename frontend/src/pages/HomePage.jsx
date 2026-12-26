import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Sparkles,
  TrendingUp,
  Calendar,
  ArrowRight,
  Code2,
  Cpu,
  Terminal,
  Music,
  Trophy,
  Briefcase,
  Mic,
  GraduationCap,
  Users,
  Building2,
} from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import EventCard from '../components/EventCard'
import { LoadingSpinner } from '../components/CommonUI'

const CATEGORY_ICONS = {
  Code2,
  Cpu,
  Terminal,
  Music,
  Trophy,
  Briefcase,
  Sparkles,
  Mic,
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [summary, setSummary] = useState(null)
  const [recommendations, setRecommendations] = useState([])
  const [recMeta, setRecMeta] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function loadHome() {
      try {
        const [homeRes, recRes] = await Promise.all([
          api.get('/events/home/'),
          api.get('/recommendations/?limit=3'),
        ])
        if (!active) return
        setSummary(homeRes.data)
        setRecommendations(recRes.data.results || [])
        setRecMeta(recRes.data)
      } catch (err) {
        console.error('Failed to load homepage data:', err)
      } finally {
        if (active) setLoading(false)
      }
    }
    loadHome()
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const q = searchQuery.trim()
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events')
  }

  return (
    <div className="animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(79,70,229,0.10),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.08),_transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered College Event Discovery Platform
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Discover Events.{' '}
              <span className="bg-gradient-to-r from-brand-600 to-sky-500 bg-clip-text text-transparent">
                Explore Opportunities.
              </span>{' '}
              Build Your Future.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Find hackathons, workshops, coding battles, cultural fests, and career summits across top colleges —
              personalized using TF-IDF & cosine similarity recommendations.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-card sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hackathons, AI workshops, cultural fests, colleges..."
                  className="w-full bg-transparent py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary !px-6 !py-3">
                Explore Events
              </button>
            </form>

            {/* Quick Stats */}
            {summary?.stats && (
              <div className="mx-auto mt-10 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { icon: Calendar, value: `${summary.stats.total_events}+`, label: 'Active Events' },
                  { icon: Building2, value: `${summary.stats.total_colleges}`, label: 'Partner Colleges' },
                  { icon: GraduationCap, value: `${summary.stats.total_students}+`, label: 'Students' },
                  { icon: Users, value: `${summary.stats.total_registrations}+`, label: 'Registrations' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-100 bg-slate-50/80 px-3 py-3.5">
                    <stat.icon className="mx-auto h-4 w-4 text-brand-600" />
                    <p className="mt-1 text-xl font-extrabold text-slate-900">{stat.value}</p>
                    <p className="text-[11px] font-semibold text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Curating campus events for you..." />
      ) : (
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
          {/* Popular Categories */}
          {summary?.categories?.length > 0 && (
            <section>
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Popular Categories</h2>
                  <p className="mt-1 text-sm text-slate-500">Jump straight into the events that match your vibe.</p>
                </div>
                <Link to="/events" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 sm:inline-flex">
                  View all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                {summary.categories.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon] || Calendar
                  return (
                    <Link
                      key={cat.id}
                      to={`/events?category=${cat.slug}`}
                      className="card group flex items-center gap-3.5 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                        style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{cat.name}</p>
                        <p className="text-xs font-medium text-slate-500">
                          {cat.events_count} {cat.events_count === 1 ? 'event' : 'events'}
                        </p>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          {/* AI Recommended Section */}
          {recommendations.length > 0 && (
            <section className="rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50/70 via-white to-sky-50/60 p-6 sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-700 shadow-sm ring-1 ring-brand-100">
                    <Sparkles className="h-3.5 w-3.5" />
                    {recMeta?.personalized
                      ? `Personalized for ${user?.full_name?.split(' ')[0]}`
                      : 'Smart ML Picks'}
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                    Recommended For You
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {recMeta?.personalized
                      ? `Powered by ${recMeta.algorithm} using your interests${recMeta.city_preference ? ` & location (${recMeta.city_preference})` : ''}.`
                      : 'Sign in and select your interests to unlock personalized TF-IDF event matching.'}
                  </p>
                </div>
                <Link
                  to={isAuthenticated ? '/recommendations' : '/register'}
                  className="btn-primary self-start sm:self-auto"
                >
                  {isAuthenticated ? 'See All Picks' : 'Personalize Feed'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {recommendations.map((event) => (
                  <EventCard key={event.id} event={event} showMatchScore />
                ))}
              </div>
            </section>
          )}

          {/* Featured Events */}
          {summary?.featured?.length > 0 && (
            <section>
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Featured Events</h2>
                  <p className="mt-1 text-sm text-slate-500">Handpicked flagship experiences across partner campuses.</p>
                </div>
                <Link to="/events?sort=popular" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
                  Browse all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {summary.featured.slice(0, 3).map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {/* Trending Events */}
          {summary?.trending?.length > 0 && (
            <section>
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600">
                    <TrendingUp className="h-4 w-4" /> Hot on Campus
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Trending Events</h2>
                </div>
                <Link to="/events?sort=popular" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
                  More trending <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {summary.trending.slice(0, 3).map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Events */}
          {summary?.upcoming?.length > 0 && (
            <section>
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Upcoming Events</h2>
                  <p className="mt-1 text-sm text-slate-500">Reserve your seat before registration deadlines close.</p>
                </div>
                <Link to="/events?sort=upcoming" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
                  Full calendar <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {summary.upcoming.slice(0, 6).map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {/* CTA Banner for Organizers */}
          <section className="overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-white shadow-card sm:px-12">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Hosting a college fest, workshop, or hackathon?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Create an organizer account to publish events, upload posters, track registrations live,
                  and reach students whose interests actually match your event.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/register?role=organizer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-100"
                >
                  Become an Organizer
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Explore Events
                </Link>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
