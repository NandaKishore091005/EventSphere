import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Calendar,
  Users,
  Eye,
  TrendingUp,
  Edit3,
  Trash2,
  Ban,
  Upload,
  ExternalLink,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import api, { getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import { formatDate, toDateTimeLocal } from '../utils/format'
import { LoadingSpinner, StatCard, StatusBadge, Modal, EmptyState } from '../components/CommonUI'

const EMPTY_FORM = {
  title: '',
  short_description: '',
  description: '',
  category: '',
  college: '',
  event_date: '',
  end_date: '',
  venue: '',
  city: '',
  registration_deadline: '',
  capacity: 100,
  entry_fee: 0,
  tags: '',
  poster: null,
}

export default function OrganizerDashboard() {
  const toast = useToast()
  const [events, setEvents] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [categories, setCategories] = useState([])
  const [colleges, setColleges] = useState([])
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [attendeeModal, setAttendeeModal] = useState({ open: false, title: '', list: [], loading: false })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [evRes, anRes, catRes, colRes] = await Promise.all([
        api.get('/events/my-events/'),
        api.get('/events/organizer-analytics/'),
        api.get('/events/categories/'),
        api.get('/colleges/'),
      ])
      setEvents(evRes.data.results || [])
      setAnalytics(anRes.data)
      setCategories(catRes.data || [])
      setColleges(colRes.data || [])
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openCreate = () => {
    setEditingId(null)
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.id || '',
      college: colleges[0]?.id || '',
      city: colleges[0]?.city || '',
    })
    setFormOpen(true)
  }

  const openEdit = (ev) => {
    setEditingId(ev.id)
    setForm({
      title: ev.title,
      short_description: ev.short_description || '',
      description: ev.description,
      category: ev.category,
      college: ev.college,
      event_date: toDateTimeLocal(ev.event_date),
      end_date: ev.end_date ? toDateTimeLocal(ev.end_date) : '',
      venue: ev.venue,
      city: ev.city,
      registration_deadline: toDateTimeLocal(ev.registration_deadline),
      capacity: ev.capacity,
      entry_fee: ev.entry_fee,
      tags: ev.tags || '',
      poster: null,
    })
    setFormOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([key, val]) => {
        if (key === 'poster') {
          if (val) fd.append('poster', val)
        } else if (val !== '' && val !== null && val !== undefined) {
          if (['event_date', 'end_date', 'registration_deadline'].includes(key)) {
            fd.append(key, new Date(val).toISOString())
          } else {
            fd.append(key, val)
          }
        }
      })

      if (editingId) {
        await api.patch(`/events/${editingId}/`, fd)
        toast.success('Event updated successfully!')
      } else {
        await api.post('/events/', fd)
        toast.success('Event submitted! It will appear publicly once approved by an admin.')
      }
      setFormOpen(false)
      loadData()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = async (ev) => {
    if (!window.confirm(`Cancel "${ev.title}"? Registered students will see the cancelled status.`)) return
    try {
      await api.post(`/events/${ev.id}/cancel/`)
      toast.info('Event cancelled.')
      loadData()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleDelete = async (ev) => {
    if (!window.confirm(`Permanently delete "${ev.title}"? This cannot be undone.`)) return
    try {
      await api.delete(`/events/${ev.id}/`)
      toast.success('Event deleted.')
      loadData()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const openAttendees = async (ev) => {
    setAttendeeModal({ open: true, title: ev.title, list: [], loading: true })
    try {
      const res = await api.get(`/events/${ev.id}/attendees/`)
      setAttendeeModal({ open: true, title: ev.title, list: res.data.results || [], loading: false })
    } catch (err) {
      toast.error(getErrorMessage(err))
      setAttendeeModal({ open: false, title: '', list: [], loading: false })
    }
  }

  if (loading) return <LoadingSpinner label="Loading organizer dashboard..." />

  const summary = analytics?.summary || {}

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Organizer Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create events, upload posters, manage attendees, and track performance.
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Create New Event
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Calendar} label="Total Events" value={summary.total_events || 0} subtext={`${summary.pending_events || 0} pending approval`} color="indigo" />
        <StatCard icon={Users} label="Registrations" value={summary.total_registrations || 0} subtext="Across all events" color="emerald" />
        <StatCard icon={Eye} label="Total Views" value={summary.total_views || 0} subtext="Student page visits" color="sky" />
        <StatCard icon={TrendingUp} label="Avg Fill Rate" value={`${summary.fill_rate || 0}%`} subtext="Seat utilization" color="violet" />
      </div>

      {/* Performance Analytics Chart */}
      {analytics?.chart_data?.length > 0 && (
        <div className="card mb-8 p-6">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Event Performance Analytics</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.chart_data} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="registrations" name="Registrations" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="views" name="Views" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="bookmarks" name="Bookmarks" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Events Management Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">My Events ({events.length})</h2>
        </div>

        {events.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No events created yet"
              description="Publish your first hackathon, workshop, or fest to reach students across colleges."
              action={
                <button onClick={openCreate} className="btn-primary">
                  <Plus className="h-4 w-4" /> Create Event
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-4 py-3.5">Views</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={ev.display_poster || ev.poster_url || '/posters/default-event.svg'}
                          alt={ev.title}
                          className="h-12 w-20 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">{ev.title}</p>
                          <p className="text-xs text-slate-500">
                            {ev.category_name} · {ev.city}
                          </p>
                          {ev.status === 'rejected' && ev.rejection_reason && (
                            <p className="mt-0.5 text-xs font-medium text-rose-600">Reason: {ev.rejection_reason}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs font-medium text-slate-600">
                      {formatDate(ev.event_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs font-bold text-slate-800">
                      {ev.registered_count} / {ev.capacity}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">{ev.views_count}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openAttendees(ev)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          title="View registered students"
                        >
                          <Users className="inline h-3.5 w-3.5" /> List
                        </button>
                        <Link
                          to={`/events/${ev.id}`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Preview"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          onClick={() => openEdit(ev)}
                          className="rounded-lg border border-slate-200 p-1.5 text-brand-600 hover:bg-brand-50"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {ev.status !== 'cancelled' && (
                          <button
                            onClick={() => handleCancel(ev)}
                            className="rounded-lg border border-slate-200 p-1.5 text-amber-600 hover:bg-amber-50"
                            title="Cancel Event"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(ev)}
                          className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete Event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Event Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Event Details' : 'Create New Event'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Event Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. National AI & Cloud Hackathon 2027"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Category</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">College</label>
              <select
                required
                value={form.college}
                onChange={(e) => {
                  const sel = colleges.find((c) => String(c.id) === e.target.value)
                  setForm({ ...form, college: e.target.value, city: form.city || sel?.city || '' })
                }}
                className="input-field"
              >
                <option value="">Select college</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>{c.short_name || c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Event Start Date & Time</label>
              <input
                type="datetime-local"
                required
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Registration Deadline</label>
              <input
                type="datetime-local"
                required
                value={form.registration_deadline}
                onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Venue</label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Auditorium, Block B"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">City</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Hyderabad"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Seat Capacity</label>
              <input
                type="number"
                required
                min={1}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Entry Fee (₹, 0 for Free)</label>
              <input
                type="number"
                min={0}
                value={form.entry_fee}
                onChange={(e) => setForm({ ...form, entry_fee: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Short Summary</label>
              <input
                type="text"
                value={form.short_description}
                onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                placeholder="One-sentence hook shown on event cards"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Full Description</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe schedule, tracks, eligibility, prizes, and takeaways..."
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Keywords / Tags (comma-separated, powers AI matching)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="artificial intelligence, python, hackathon, web development"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Upload Event Poster (Optional)</label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50/40">
                <Upload className="h-4 w-4 text-brand-600" />
                <span>{form.poster ? form.poster.name : 'Choose JPG, PNG, or WEBP poster image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setForm({ ...form, poster: e.target.files?.[0] || null })}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Registered Students Modal */}
      <Modal
        open={attendeeModal.open}
        onClose={() => setAttendeeModal({ ...attendeeModal, open: false })}
        title={`Registered Students — ${attendeeModal.title}`}
      >
        {attendeeModal.loading ? (
          <LoadingSpinner label="Loading attendees..." />
        ) : attendeeModal.list.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No students have registered for this event yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">College / Dept</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendeeModal.list.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-3 font-semibold text-slate-900">{s.full_name}</td>
                    <td className="px-3 py-3 text-slate-600">{s.email}</td>
                    <td className="px-3 py-3 text-slate-600">{[s.college, s.department].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="px-3 py-3"><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  )
}
