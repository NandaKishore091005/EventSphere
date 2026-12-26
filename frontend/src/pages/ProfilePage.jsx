import { useState, useEffect } from 'react'
import { User, Sparkles, Save, Check } from 'lucide-react'
import api, { getErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { LoadingSpinner } from '../components/CommonUI'

export default function ProfilePage() {
  const { user, updateUserState, isStudent, isOrganizer } = useAuth()
  const toast = useToast()

  const [colleges, setColleges] = useState([])
  const [interests, setInterests] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    college: '',
    department: '',
    year_of_study: '',
    city: '',
    bio: '',
    interest_ids: [],
    organization_name: '',
    designation: '',
    website: '',
  })

  useEffect(() => {
    Promise.all([api.get('/colleges/'), api.get('/auth/interests/')])
      .then(([colRes, intRes]) => {
        setColleges(colRes.data || [])
        setInterests(intRes.data || [])
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!user) return
    const sp = user.student_profile
    const op = user.organizer_profile
    setForm({
      full_name: user.full_name || '',
      phone: user.phone || '',
      college: sp?.college || op?.college || '',
      department: sp?.department || '',
      year_of_study: sp?.year_of_study || '',
      city: sp?.city || op?.city || '',
      bio: sp?.bio || op?.bio || '',
      interest_ids: sp?.interests_detail?.map((i) => i.id) || [],
      organization_name: op?.organization_name || '',
      designation: op?.designation || '',
      website: op?.website || '',
    })
  }, [user])

  const toggleInterest = (id) => {
    setForm((prev) => ({
      ...prev,
      interest_ids: prev.interest_ids.includes(id)
        ? prev.interest_ids.filter((item) => item !== id)
        : [...prev.interest_ids, id],
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        full_name: form.full_name,
        phone: form.phone,
        college: form.college ? Number(form.college) : null,
        city: form.city,
        bio: form.bio,
      }
      if (isStudent) {
        payload.department = form.department
        payload.year_of_study = form.year_of_study ? Number(form.year_of_study) : null
        payload.interest_ids = form.interest_ids
      }
      if (isOrganizer) {
        payload.organization_name = form.organization_name
        payload.designation = form.designation
        payload.website = form.website
      }
      const res = await api.put('/auth/profile/', payload)
      updateUserState(res.data.user)
      toast.success('Profile updated! Your recommendations are now refreshed.')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading profile..." />

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-sky-500 text-2xl font-extrabold text-white shadow-sm">
          {user?.full_name?.charAt(0)?.toUpperCase() || <User className="h-7 w-7" />}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {user?.full_name}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.email} · <span className="font-semibold capitalize text-brand-600">{user?.role}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 sm:p-8">
          <h2 className="mb-5 text-lg font-bold text-slate-900">Account Details</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Email Address</label>
              <input type="email" value={user?.email || ''} disabled className="input-field bg-slate-50 text-slate-500" />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 9876543210"
                className="input-field"
              />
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

            {(isStudent || isOrganizer) && (
              <div className="sm:col-span-2">
                <label className="label-text">College / University</label>
                <select
                  value={form.college}
                  onChange={(e) => setForm({ ...form, college: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select your college</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isStudent && (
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
                    <option value="">Select year</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                    <option value="5">Postgraduate</option>
                  </select>
                </div>
              </>
            )}

            {isOrganizer && (
              <>
                <div>
                  <label className="label-text">Organization / Club Name</label>
                  <input
                    type="text"
                    value={form.organization_name}
                    onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Designation</label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Website</label>
                  <input
                    type="url"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://..."
                    className="input-field"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="label-text">Bio</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell us about your skills, goals, or club..."
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Areas of Interest (powers AI Recommendation Engine) */}
        {isStudent && (
          <div className="card p-6 sm:p-8">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold text-slate-900">Areas of Interest</h2>
            </div>
            <p className="mb-5 text-sm text-slate-500">
              Select topics you care about. Our TF-IDF + Cosine Similarity engine immediately personalizes your event feed using these tags.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {interests.map((interest) => {
                const selected = form.interest_ids.includes(interest.id)
                return (
                  <button
                    key={interest.id}
                    type="button"
                    onClick={() => toggleInterest(interest.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                    {interest.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary !px-7 !py-3">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
