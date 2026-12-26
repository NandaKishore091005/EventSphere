import { Loader2, CalendarX2 } from 'lucide-react'

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

export function EmptyState({ icon: Icon = CalendarX2, title, description, action }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, subtext, color = 'indigo' }) {
  const palette = {
    indigo: 'bg-brand-50 text-brand-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    sky: 'bg-sky-50 text-sky-600',
    violet: 'bg-violet-50 text-violet-600',
  }[color]

  return (
    <div className="card flex items-start justify-between p-5 transition-all duration-200 hover:shadow-card">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
        {subtext && <p className="mt-1 text-xs font-medium text-slate-500">{subtext}</p>}
      </div>
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${palette}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  )
}

export function StatusBadge({ status }) {
  const map = {
    approved: ['Approved', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    registered: ['Registered', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    pending: ['Pending Approval', 'bg-amber-50 text-amber-700 ring-amber-200'],
    rejected: ['Rejected', 'bg-rose-50 text-rose-700 ring-rose-200'],
    cancelled: ['Cancelled', 'bg-rose-50 text-rose-700 ring-rose-200'],
    attended: ['Attended', 'bg-brand-50 text-brand-700 ring-brand-200'],
  }
  const [label, classes] = map[status] || [status, 'bg-slate-100 text-slate-700 ring-slate-200']
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${classes}`}>
      {label}
    </span>
  )
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className={`animate-slide-up relative w-full ${maxWidth} rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Close
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  )
}
