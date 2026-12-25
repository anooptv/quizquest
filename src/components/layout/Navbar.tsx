import { useEffect, useState, type MouseEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, LogOut, Menu, X, Sparkles } from 'lucide-react'
import Logo from '@/components/Logo'
import Button from '@/components/ui/Button'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  /** Landing-page section id (Home = top). */
  section?: string
  soon?: boolean
}

const navItems: NavItem[] = [
  { label: 'Home', section: 'home' },
  { label: 'About', section: 'about' },
  { label: 'Features', section: 'features' },
  { label: 'Pricing', section: 'pricing', soon: true },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const onLanding = pathname === '/'

  const dashboard = user?.role === 'superadmin' ? '/admin' : '/parent'
  const onLogout = async () => {
    await logout()
    setOpen(false)
    // Stay on the landing page — the buttons flip back to "Log in".
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile panel whenever the route changes.
  useEffect(() => setOpen(false), [pathname])

  const goToSection = (section: string, e: MouseEvent) => {
    if (!onLanding) return // let react-router navigate to /#section
    e.preventDefault()
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-all duration-300 ease-out-expo',
        scrolled || open ? 'border-b border-line bg-bg/85 backdrop-blur-xl' : 'border-b border-transparent bg-transparent',
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-[4.5rem] lg:px-8">
        {/* Logo */}
        <Link to="/" aria-label="QuizQuest Kids — home" className="shrink-0">
          <Logo size="md" />
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <li key={item.label}>
              <a
                href={`/#${item.section}`}
                onClick={(e) => goToSection(item.section!, e)}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-muted transition-colors duration-200',
                  'hover:bg-raised hover:text-fg',
                  onLanding && !scrolled && 'hover:bg-white/5',
                )}
              >
                {item.label}
                {item.soon && (
                  <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-gold-300">
                    Soon
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Button to={dashboard} variant="ghost" size="md">
                <LayoutDashboard className="h-4 w-4" aria-hidden />
                Dashboard
              </Button>
              <Button variant="secondary" size="md" onClick={onLogout}>
                <LogOut className="h-4 w-4" aria-hidden />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button to="/login" variant="ghost" size="md">
                Log in
              </Button>
              <Button to="/register" variant="primary" size="md">
                <Sparkles className="h-4 w-4" aria-hidden />
                Start free
              </Button>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface/70 text-fg transition-colors hover:border-brand-500/40 lg:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div id="mobile-menu" className="animate-fade-up border-t border-line bg-bg/95 px-4 pb-6 pt-4 backdrop-blur-xl lg:hidden">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.label}>
                <a
                  href={`/#${item.section}`}
                  onClick={(e) => {
                    goToSection(item.section!, e)
                    setOpen(false)
                  }}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold text-muted transition-colors hover:bg-raised hover:text-fg"
                >
                  {item.label}
                  {item.soon && (
                    <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
                      Soon
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
            {user ? (
              <>
                <Button to={dashboard} variant="secondary" size="md" fullWidth>
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  Dashboard
                </Button>
                <Button variant="primary" size="md" fullWidth onClick={onLogout}>
                  <LogOut className="h-4 w-4" aria-hidden />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button to="/login" variant="secondary" size="md" fullWidth>
                  Log in
                </Button>
                <Button to="/register" variant="primary" size="md" fullWidth>
                  Start free
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
