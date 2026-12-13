import { Link } from 'react-router-dom'
import { Github, Heart, Mail } from 'lucide-react'
import Logo from '@/components/Logo'

interface FooterLink {
  label: string
  to?: string
  href?: string
  soon?: boolean
}

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Features', to: '/#features' },
      { label: 'Pricing', to: '/#pricing', soon: true },
      { label: 'About', to: '/#about' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { label: 'Log in', to: '/login' },
      { label: 'Create account', to: '/register' },
      { label: 'Parent preview', to: '/parent' },
      { label: 'Child preview', to: '/child' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Contact', href: 'mailto:hello@quizquestkids.com' },
      { label: 'Privacy policy', href: '#', soon: true },
      { label: 'Terms of service', href: '#', soon: true },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          {/* Brand */}
          <div className="max-w-sm">
            <Link to="/" aria-label="QuizQuest Kids — home">
              <Logo size="md" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Gamified learning that kids love and parents trust. Curriculum-based quests, real progress
              reporting, and a screen-time-safe environment.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://github.com/anooptv"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="QuizQuest Kids on GitHub"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-all hover:-translate-y-0.5 hover:border-brand-500/40 hover:text-fg"
              >
                <Github className="h-[18px] w-[18px]" aria-hidden />
              </a>
              <a
                href="mailto:hello@quizquestkids.com"
                aria-label="Email QuizQuest Kids"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-all hover:-translate-y-0.5 hover:border-brand-500/40 hover:text-fg"
              >
                <Mail className="h-[18px] w-[18px]" aria-hidden />
              </a>
              <span className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-mint-400/25 bg-mint-400/10 px-3 py-1 text-xs font-semibold text-mint-300">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-mint-400" />
                </span>
                Phase 1 preview
              </span>
            </div>
          </div>

          {/* Link columns */}
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-subtle">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => {
                  const className =
                    'inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-fg'
                  const content = (
                    <>
                      {link.label}
                      {link.soon && (
                        <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-gold-300">
                          Soon
                        </span>
                      )}
                    </>
                  )
                  return (
                    <li key={link.label}>
                      {link.to ? (
                        <Link to={link.to} className={className}>
                          {content}
                        </Link>
                      ) : (
                        <a
                          href={link.href}
                          className={className}
                          {...(link.href?.startsWith('http') ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                        >
                          {content}
                        </a>
                      )}
                    </li>
                  )
                })}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-line pt-8 sm:flex-row">
          <p className="text-sm text-subtle">© 2026 QuizQuest Kids. All rights reserved.</p>
          <p className="flex items-center gap-1.5 text-sm text-subtle">
            Made with <Heart className="h-4 w-4 text-danger-500" fill="currentColor" aria-hidden /> for curious
            kids &amp; confident parents
          </p>
        </div>
      </div>
    </footer>
  )
}
