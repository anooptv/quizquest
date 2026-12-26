import type { ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { useAuth } from '@/lib/auth'
import { useChildAuth } from '@/lib/childAuth'

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg" role="status" aria-label="Loading">
      <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-brand-500 border-t-transparent" />
    </div>
  )
}

/** Renders `children` only while signed in; guests go to /login. */
export function RequireAuth({ children, superadminOnly = false }: { children: ReactNode; superadminOnly?: boolean }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullScreenLoader />
  if (status === 'guest' || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }
  if (superadminOnly && user.role !== 'superadmin') {
    return <Navigate to="/parent" replace />
  }
  return <>{children}</>
}

/** Renders `children` only for a signed-in kid; guests go to /play/login. */
export function RequireChild({ children }: { children: ReactNode }) {
  const { status, child } = useChildAuth()
  const location = useLocation()

  if (status === 'loading') return <FullScreenLoader />
  if (status === 'guest' || !child) {
    return <Navigate to="/play/login" state={{ from: location.pathname }} replace />
  }
  return <>{children}</>
}

/**
 * For /login and /register. Signed-in users are NOT bounced away any more —
 * they see a "signed in as" banner with Log out / Dashboard, and the form
 * stays usable so they can switch accounts by logging in as someone else
 * (the new session simply replaces the old cookie).
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()

  if (status === 'loading') return <FullScreenLoader />
  if (!user) return <>{children}</>

  const dashboard = user.role === 'superadmin' ? '/admin' : '/parent'
  const onLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div role="status" className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3">
        <div className="flex max-w-full items-center gap-2 rounded-full border border-brand-500/40 bg-surface/95 px-3 py-1.5 shadow-glow-brand backdrop-blur-xl sm:gap-3 sm:px-4">
          <span className="min-w-0 truncate text-sm font-semibold text-fg">
            Signed in as <span className="text-brand-300">{user.email}</span>
          </span>
          <span className="hidden rounded-full border border-line bg-raised px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-subtle sm:inline">
            {user.role === 'superadmin' ? 'super admin' : 'parent'}
          </span>
          <Button size="sm" variant="secondary" to={dashboard}>
            Dashboard
          </Button>
          <Button size="sm" variant="ghost" onClick={onLogout}>
            Log out
          </Button>
        </div>
      </div>
      {children}
    </>
  )
}
