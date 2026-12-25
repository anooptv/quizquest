import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { Bell, LogOut, Menu, X, ChevronLeft, Eye } from 'lucide-react'
import Logo from '@/components/Logo'
import Avatar from '@/components/ui/Avatar'
import type { AvatarTone } from '@/components/ui/Avatar'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

export interface DashNavItem {
  label: string
  icon: LucideIcon
  /** Marks the current page. */
  active?: boolean
  /** Renders as a router link (real navigation). */
  to?: string
  /** Renders a "Soon" chip and blocks interaction (Phase 1 placeholders). */
  comingSoon?: boolean
}

interface DashboardShellProps {
  items: DashNavItem[]
  title: string
  subtitle: string
  user: { name: string; role: string; tone: AvatarTone }
  children: ReactNode
}

export default function DashboardShell({ items, title, subtitle, user, children }: DashboardShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { logout, impersonating, exitImpersonation } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    navigate('/login')
  }

  const onExitImpersonation = async () => {
    await exitImpersonation()
    navigate('/admin')
  }

  // Close the mobile drawer on resize to desktop.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => mq.matches && setDrawerOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const navList = (
    <ul className="space-y-1.5">
      {items.map((item) => {
        const base =
          'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all duration-200 ease-out-expo'

        const contentBlock = (
          <>
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className="flex-1 text-left text-sm font-semibold">{item.label}</span>
            {item.comingSoon && (
              <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold-300">
                Soon
              </span>
            )}
          </>
        )

        if (item.comingSoon) {
          return (
            <li key={item.label}>
              <button
                type="button"
                disabled
                title="Coming in a later phase"
                className={cn(base, 'cursor-not-allowed text-subtle opacity-60 hover:bg-transparent')}
              >
                {contentBlock}
              </button>
            </li>
          )
        }

        const activeClass = item.active
          ? 'bg-brand-gradient text-white shadow-glow-brand'
          : 'text-muted hover:bg-raised hover:text-fg'

        return (
          <li key={item.label}>
            {item.to ? (
              <Link
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={cn(base, activeClass)}
              >
                {contentBlock}
              </Link>
            ) : (
              <span aria-current={item.active ? 'page' : undefined} className={cn(base, activeClass)}>
                {contentBlock}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )

  const sidebarInner = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/" aria-label="QuizQuest Kids — home">
          <Logo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted hover:text-fg lg:hidden"
        >
          <X className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>

      {/* Nav */}
      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-4 pb-4">
        {navList}
      </nav>

      {/* User */}
      <div className="border-t border-line p-4">
        <div className="flex items-center gap-3 rounded-xl bg-raised px-3 py-3">
          <Avatar name={user.name} tone={user.tone} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-fg">{user.name}</p>
            <p className="truncate text-xs font-medium text-subtle">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface hover:text-fg"
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <Link
          to="/"
          className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-subtle transition-colors hover:text-fg"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
          Back to marketing site
        </Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-bg">
      {/* ---------- Support "view as" banner (superadmin impersonation) ---------- */}
      {impersonating && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-gold-400/50 bg-gold-gradient px-4 py-2.5 shadow-glow-gold"
        >
          <Eye className="h-4 w-4 shrink-0 text-[#3d2402]" aria-hidden />
          <span className="truncate text-sm font-bold text-[#3d2402]">
            Viewing as {user.name}
            <span className="font-semibold opacity-70"> · support session</span>
          </span>
          <button
            type="button"
            onClick={onExitImpersonation}
            className="shrink-0 rounded-full bg-[#3d2402]/15 px-3 py-1 text-xs font-bold text-[#3d2402] transition-colors hover:bg-[#3d2402]/25"
          >
            Exit view
          </button>
        </div>
      )}

      {/* ---------- Desktop sidebar ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface/50 backdrop-blur-xl lg:block">
        {sidebarInner}
      </aside>

      {/* ---------- Mobile drawer ---------- */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <nav
            aria-label="Dashboard"
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-bg animate-[drawer-in_0.3s_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            {sidebarInner}
          </nav>
        </div>
      )}

      {/* ---------- Main column ---------- */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-controls="dash-drawer"
              aria-label="Open navigation"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-fg transition-colors hover:border-brand-500/40 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-lg font-semibold leading-tight text-fg sm:text-xl">
                {title}
              </h1>
              <p className="hidden truncate text-xs font-medium text-subtle sm:block">{subtitle}</p>
            </div>

            <button
              type="button"
              disabled
              title="Notifications arrive in Phase 2"
              aria-label="Notifications (coming soon)"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden />
              <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-gold-400" aria-hidden />
            </button>

            <div className="hidden items-center gap-3 border-l border-line pl-4 sm:flex">
              <div className="text-right">
                <p className="text-sm font-bold leading-tight text-fg">{user.name}</p>
                <p className="text-xs font-medium text-subtle">{user.role}</p>
              </div>
              <Avatar name={user.name} tone={user.tone} size="md" />
            </div>
            <Avatar name={user.name} tone={user.tone} size="sm" className="sm:hidden" />
          </div>
        </header>

        {/* Page content */}
        <main id="main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
