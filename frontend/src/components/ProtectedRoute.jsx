import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LoadingSpinner } from './CommonUI'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingSpinner label="Verifying your session..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="card p-10">
          <h2 className="text-2xl font-extrabold text-slate-900">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your account role (<span className="font-semibold capitalize">{user.role}</span>) does not have permission to view this page.
          </p>
        </div>
      </div>
    )
  }

  return children
}
