import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Sparkles, Check, ArrowRight } from 'lucide-react'
import api, { getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function RegisterPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { register } = useAuth()
  const toast = useToast()

  const [role, setRole] = useState(searchParams.get('role') === 'organizer' ? 'organizer' : 'student')
  const [colleges, setColleges] = useState([])
  const [interests, setInterests] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    phone: '',
    college: '',
    department: '',
    year_of_study: '2',
    city: '',
    organization_name: '',
    designation: '',
    interest_ids: [],
  })

  useEffect(() => {
    Promise.all([api.get('/colleges/'), api.get('/auth/interests/')])
      .then(([colRes, intRes]) => {
        setColleges(colRes.data || [])
        setInterests(intRes.data || [])
      })
      .catch(() => {})
  }, [])

  const toggleInterest = (id) => {
    setForm((prev) => ({
      ...prev,
      interest_ids: prev.interest_ids.includes(id)
        ? prev.interest_ids.filter((i) => i !== id)
        : [...prev.interest_ids, id],
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const payload = {
        role,
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        confirm_password: form.confirm_password,
        phone: form.phone,
        college: form.college ? Number(form.college) : null,
        city: form.city,
      }
      if (role === 'student') {
        payload.department = form.department
        payload.year_of_study = form.year_of_study ? Number(form.year_of_study) : null
        payload.interest_ids = form.interest_ids
      } else {
        payload.organization_name = form.organization_name
        payload.designation = form.designation
      }
      const user = await register(payload)
      toast.success('Account created! Welcome to EventSphere.')
      navigate(user.role === 'organizer' ? '/organizer-dashboard' : '/recommendations', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-sky-500 text-white shadow-sm">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Create your EventSphere account</h1>
          <p className="mt-1 text-sm text-slate-500">Join as a student to discover events or as an organizer to host them.</p>
        </div>

        {/* Role Selector */}
        <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl bg-slate-100 p-1.5">
          {[
            { key: 'student', label: 'Student' },
            { key: 'organizer', label: 'Event Organizer' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRole(item.key)}
              className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                role === item.key
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Your full name"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@college.edu"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Confirm Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                placeholder="Repeat password"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">College</label>
              <select
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
                className="input-field"
              >
                <option value="">Select college</option>
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.short_name || c.name} — {c.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g. Hyderabad"
                className="input-field"
              />
            </div>

            {role === 'student' ? (
              <>
                <div>
                  <label className="label-text">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g. Computer Science"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Year of Study</label>
                  <select
                    value={form.year_of_study}
                    onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                    className="input-field"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">Postgraduate</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="label-text">Club / Organization Name</label>
                  <input
                    type="text"
                    required
                    value={form.organization_name}
                    onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                    placeholder="e.g. Coding Society"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Designation</label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    placeholder="e.g. Lead Organizer"
                    className="input-field"
                  />
                </div>
              </>
            )}
          </div>

          {role === 'student' && interests.length > 0 && (
            <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-brand-700">
                Select Your Interests (for AI Recommendations)
              </p>
              <p className="mb-3 text-xs text-slate-500">Pick 2–5 topics to personalize your feed right away.</p>
              <div className="flex flex-wrap gap-2">
                {interests.map((item) => {
                  const selected = form.interest_ids.includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                      {item.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
            {loading ? 'Creating Account...' : 'Create Account'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
