import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { BookOpen, Home, LogOut, Menu, Palette, Shield, Trophy, X } from 'lucide-react'
import Logo from '@/components/Logo'
import { useChildAuth } from '@/lib/childAuth'
import { cn } from '@/lib/utils'
import KidAvatar from './KidAvatar'

export interface PlayNavItem {
  label: string
  icon: LucideIcon
  to: string
  active?: boolean
}

interface PlayShellProps {
  title: string
  subtitle: string
  /** Extra chips shown in the header (XP, coins, streak…). */
  stats?: { label: string; value: string }[]
  children: ReactNode
}

/**
 * Kid-only arcade shell. Deliberately separate from DashboardShell: signing
 * out here ends the KID session (`qq_ct`), never the parent's.
 */
export default function PlayShell({ title, subtitle, stats = [], children }: PlayShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { child, logout } = useChildAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const onLogout = async () => {
    await logout()
    navigate('/play/login', { replace: true })
  }

  const items: PlayNavItem[] = [
    { label: 'Home', icon: Home, to: '/play' },
    { label: 'Write', icon: BookOpen, to: '/play/story' },
    { label: 'Badges', icon: Trophy, to: '/play/badges' },
    { label: 'My avatar', icon: Palette, to: '/play/avatar' },
  ].map((item) => ({ ...item, active: location.pathname === item.to }))

  // Close the mobile drawer on resize to desktop.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => mq.matches && setDrawerOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const navList = (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item.label}>
          <Link
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ease-out-expo',
              item.active
                ? 'bg-brand-gradient text-white shadow-glow-brand'
                : 'text-muted hover:bg-raised hover:text-fg',
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden />
            <span className="flex-1 text-left">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  )

  const sidebarInner = (
    <div className="flex h-full flex-col">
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

      <nav aria-label="Arcade" className="flex-1 overflow-y-auto px-4 pb-4">
        {navList}
        <div className="mt-4 rounded-xl border border-line bg-raised px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-subtle">
            <Shield className="h-3 w-3" aria-hidden />
            Kid account
          </p>
          <p className="mt-1 truncate text-xs font-medium text-muted">
            Your parent manages this login.
          </p>
        </div>
      </nav>

      <div className="border-t border-line p-4">
        <div className="flex items-center gap-3 rounded-xl bg-raised px-3 py-3">
          <KidAvatar config={child?.avatarConfig} emoji={child?.avatar} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-fg">{child?.name ?? 'Player'}</p>
            <p className="truncate text-xs font-medium text-subtle">@{child?.username ?? '—'}</p>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface hover:text-fg"
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface/50 backdrop-blur-xl lg:block">
        {sidebarInner}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <nav
            aria-label="Arcade"
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-bg animate-[drawer-in_0.3s_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            {sidebarInner}
          </nav>
        </div>
      )}

      {/* Main column */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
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

            {stats.length > 0 && (
              <div className="flex items-center gap-2">
                {stats.map((s) => (
                  <span
                    key={s.label}
                    title={s.label}
                    className="flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-sm font-bold text-fg"
                  >
                    <span aria-hidden>{s.label}</span>
                    <span className="tabular text-gold-300">{s.value}</span>
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onLogout()}
              className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-muted transition-colors hover:text-fg"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </header>

        <main id="main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
