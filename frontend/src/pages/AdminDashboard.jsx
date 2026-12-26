import { useState, useEffect, useCallback } from 'react'
import {
  Users,
  Calendar,
  Clock,
  Building2,
  CheckCircle2,
  XCircle,
  Trash2,
  Plus,
  UserCheck,
  ShieldCheck,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import api, { getErrorMessage } from '../services/api'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/format'
import { LoadingSpinner, StatCard, StatusBadge, Modal } from '../components/CommonUI'

const PIE_COLORS = ['#4f46e5', '#f59e0b', '#e11d48', '#64748b']

export default function AdminDashboard() {
  const toast = useToast()
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)

  const [dashboard, setDashboard] = useState(null)
  const [pending, setPending] = useState([])
  const [allEvents, setAllEvents] = useState([])
  const [users, setUsers] = useState([])
  const [colleges, setColleges] = useState([])
  const [categories, setCategories] = useState([])

  const [rejectModal, setRejectModal] = useState({ open: false, event: null, reason: '' })
  const [collegeForm, setCollegeForm] = useState({ name: '', short_name: '', city: '', state: '' })
  const [catForm, setCatForm] = useState({ name: '', icon: 'Calendar', color: '#4f46e5', description: '' })

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [dashRes, pendRes, evRes, usrRes, colRes, catRes] = await Promise.all([
        api.get('/admin/dashboard/'),
        api.get('/admin/pending-events/'),
        api.get('/admin/events/'),
        api.get('/admin/users/'),
        api.get('/colleges/'),
        api.get('/events/categories/'),
      ])
      setDashboard(dashRes.data)
      setPending(pendRes.data.results || [])
      setAllEvents(evRes.data.results || [])
      setUsers(usrRes.data.results || [])
      setColleges(colRes.data || [])
      setCategories(catRes.data || [])
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const approveEvent = async (ev) => {
    try {
      await api.post(`/admin/events/${ev.id}/approve/`)
      toast.success(`Approved "${ev.title}"!`)
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const confirmReject = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/admin/events/${rejectModal.event.id}/reject/`, {
        reason: rejectModal.reason || 'Event did not meet publishing guidelines.',
      })
      toast.info(`Rejected "${rejectModal.event.title}".`)
      setRejectModal({ open: false, event: null, reason: '' })
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const deleteEvent = async (ev) => {
    if (!window.confirm(`Remove "${ev.title}" permanently?`)) return
    try {
      await api.delete(`/events/${ev.id}/`)
      toast.success('Event removed.')
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const toggleUserActive = async (u) => {
    try {
      const res = await api.post(`/admin/users/${u.id}/toggle/`)
      toast.success(res.data.message)
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_active: res.data.is_active } : x)))
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const addCollege = async (e) => {
    e.preventDefault()
    try {
      await api.post('/colleges/', collegeForm)
      toast.success('College added!')
      setCollegeForm({ name: '', short_name: '', city: '', state: '' })
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const addCategory = async (e) => {
    e.preventDefault()
    try {
      await api.post('/events/categories/', catForm)
      toast.success('Category added!')
      setCatForm({ name: '', icon: 'Calendar', color: '#4f46e5', description: '' })
      loadAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner label="Loading admin command center..." />

  const stats = dashboard?.stats || {}
  const tabs = [
    { key: 'overview', label: 'Analytics Overview' },
    { key: 'approvals', label: `Pending Approvals (${pending.length})` },
    { key: 'events', label: `All Events (${allEvents.length})` },
    { key: 'users', label: `Users (${users.length})` },
    { key: 'taxonomy', label: 'Colleges & Categories' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <ShieldCheck className="h-4 w-4" /> Platform Administration
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Admin Dashboard</h1>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Users} label="Students" value={stats.total_students || 0} subtext={`${stats.total_organizers || 0} organizers`} color="indigo" />
        <StatCard icon={Calendar} label="Total Events" value={stats.total_events || 0} subtext={`${stats.approved_events || 0} live`} color="sky" />
        <StatCard icon={Clock} label="Pending Review" value={stats.pending_events || 0} subtext="Awaiting approval" color="amber" />
        <StatCard icon={UserCheck} label="Registrations" value={stats.total_registrations || 0} subtext={`${stats.total_colleges || 0} colleges`} color="emerald" />
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <h2 className="mb-4 text-base font-bold text-slate-900">Events & Registrations by Category</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard?.charts?.by_category || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="events" name="Approved Events" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="registrations" name="Registrations" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900">Event Status Breakdown</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={(dashboard?.charts?.by_status || []).filter((s) => s.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label
                  >
                    {(dashboard?.charts?.by_status || []).map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* APPROVALS */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          {pending.length === 0 ? (
            <div className="card p-12 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-base font-bold text-slate-900">All caught up!</p>
              <p className="text-sm text-slate-500">There are no pending events waiting for review.</p>
            </div>
          ) : (
            pending.map((ev) => (
              <div key={ev.id} className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                <img
                  src={ev.display_poster || ev.poster_url || '/posters/default-event.svg'}
                  alt={ev.title}
                  className="h-32 w-full rounded-xl object-cover sm:w-52"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={ev.status} />
                    <span className="text-xs font-semibold text-slate-500">{ev.category_name}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900">{ev.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{ev.short_description || ev.description}</p>
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {ev.college_name} · {ev.city} · {formatDate(ev.event_date)} · By {ev.organizer_name}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => approveEvent(ev)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve
                  </button>
                  <button
                    onClick={() => setRejectModal({ open: true, event: ev, reason: '' })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ALL EVENTS */}
      {tab === 'events' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Event</th>
                  <th className="px-4 py-3.5">College</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Regs</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{ev.title}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{ev.college_short_name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{formatDate(ev.event_date)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={ev.status} /></td>
                    <td className="px-4 py-3.5 text-xs font-bold">{ev.registered_count}/{ev.capacity}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() => deleteEvent(ev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-bold text-slate-900">{u.full_name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold capitalize text-brand-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-bold ${u.is_active ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => toggleUserActive(u)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COLLEGES & CATEGORIES */}
      {tab === 'taxonomy' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Building2 className="h-5 w-5 text-brand-600" /> Manage Colleges ({colleges.length})
            </h2>
            <form onSubmit={addCollege} className="mb-5 grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Full College Name"
                value={collegeForm.name}
                onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })}
                className="input-field col-span-2"
              />
              <input
                placeholder="Short Code"
                value={collegeForm.short_name}
                onChange={(e) => setCollegeForm({ ...collegeForm, short_name: e.target.value })}
                className="input-field"
              />
              <input
                required
                placeholder="City"
                value={collegeForm.city}
                onChange={(e) => setCollegeForm({ ...collegeForm, city: e.target.value })}
                className="input-field"
              />
              <button type="submit" className="btn-primary col-span-2 !py-2">
                <Plus className="h-4 w-4" /> Add College
              </button>
            </form>
            <ul className="divide-y divide-slate-100 text-sm">
              {colleges.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.short_name} · {c.city}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {c.events_count} events
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
              <Calendar className="h-5 w-5 text-brand-600" /> Manage Categories ({categories.length})
            </h2>
            <form onSubmit={addCategory} className="mb-5 grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Category Name"
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                className="input-field"
              />
              <input
                type="color"
                value={catForm.color}
                onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
                className="input-field h-10 p-1"
              />
              <input
                placeholder="Short description"
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                className="input-field col-span-2"
              />
              <button type="submit" className="btn-primary col-span-2 !py-2">
                <Plus className="h-4 w-4" /> Add Category
              </button>
            </form>
            <ul className="divide-y divide-slate-100 text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="font-semibold text-slate-900">{c.name}</span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {c.events_count} events
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        open={rejectModal.open}
        onClose={() => setRejectModal({ open: false, event: null, reason: '' })}
        title="Reject Event Submission"
        maxWidth="max-w-md"
      >
        <form onSubmit={confirmReject} className="space-y-4">
          <p className="text-sm text-slate-600">
            Provide brief feedback for rejecting <strong>{rejectModal.event?.title}</strong>:
          </p>
          <textarea
            rows={3}
            required
            value={rejectModal.reason}
            onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
            placeholder="e.g. Please clarify venue timing and entry fee details."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModal({ open: false, event: null, reason: '' })}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-danger">
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
