export function formatDate(dateString) {
  if (!dateString) return 'TBD'
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateString) {
  if (!dateString) return 'TBD'
  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatPrice(fee) {
  const num = Number(fee || 0)
  if (num <= 0) return 'Free'
  return `₹${num.toFixed(0)}`
}

export function toDateTimeLocal(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

export function getStatusBadgeStyle(status) {
  switch (status) {
    case 'approved':
    case 'registered':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    case 'pending':
      return 'bg-amber-50 text-amber-700 ring-amber-200'
    case 'rejected':
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 ring-rose-200'
    case 'attended':
      return 'bg-brand-50 text-brand-700 ring-brand-200'
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200'
  }
}
