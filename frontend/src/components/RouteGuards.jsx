import { Spinner } from '@heroui/react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'

export function FullPageLoader() {
  return (
    <div className="grid min-h-dvh place-items-center appear-late" role="status" aria-label="Loading">
      <Spinner size="lg" />
    </div>
  )
}

// Pages only for logged-in users.
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

// Pages only for guests (e.g. login). Logged-in users go to the dashboard.
export function GuestOnly() {
  const { user, loading } = useAuth()

  if (loading) return <FullPageLoader />
  if (user) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
