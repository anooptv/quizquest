import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import Logo from '@/components/Logo'
import Badge from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

interface AuthBullet {
  title: string
  description: string
}

const defaultBullets: AuthBullet[] = [
  { title: 'Ad-free & kid-safe', description: 'No ads, no open chat, no stranger contact — ever.' },
  { title: 'Parent controls built in', description: 'Time limits, approved subjects, weekly reports.' },
  { title: 'Curriculum-aligned quests', description: 'Math, science and English for ages 6–14.' },
  { title: 'Free during beta', description: 'Full access while we build. No card required.' },
]

interface AuthLayoutProps {
  eyebrow: string
  title: ReactNode
  subtitle: ReactNode
  children: ReactNode
  /** Rendered under the form (links, legal notes, demo links…). */
  footer: ReactNode
  bullets?: AuthBullet[]
  quote?: { text: string; author: string }
}

export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  bullets = defaultBullets,
  quote = {
    text: 'My daughter asks to do “one more quest” — and I finally know exactly what she’s learning.',
    author: 'Priya M., parent of two',
  },
}: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* ---------------- Brand panel ---------------- */}
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface/50 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* Backdrop */}
        <div className="absolute inset-0 -z-30 bg-aurora" aria-hidden />
        <div className="absolute inset-0 -z-20 bg-grid" aria-hidden />
        <div
          className="absolute -left-32 -top-32 -z-10 h-96 w-96 rounded-full bg-brand-gradient opacity-30 blur-[100px]"
          aria-hidden
        />

        <Link to="/" aria-label="QuizQuest Kids — home">
          <Logo size="md" />
        </Link>

        <div className="max-w-md">
          <Badge tone="brand" icon={<Sparkles className="h-3.5 w-3.5 text-gold-400" aria-hidden />}>
            Gamified learning, parent approved
          </Badge>
          <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-fg">
            Learning that feels like play — <span className="text-gradient">with a purpose.</span>
          </h2>

          <ul className="mt-8 space-y-4">
            {bullets.map((bullet) => (
              <li key={bullet.title} className="flex gap-3.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint-400/15 text-mint-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-bold text-fg">{bullet.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{bullet.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <figure className="max-w-md rounded-2xl border border-line bg-surface/70 p-5 backdrop-blur">
          <blockquote className="text-sm leading-relaxed text-muted">
            &ldquo;{quote.text}&rdquo;
          </blockquote>
          <figcaption className="mt-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-subtle">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-gradient text-[10px] font-bold text-white">
              {quote.author[0]}
            </span>
            {quote.author}
          </figcaption>
        </figure>
      </aside>

      {/* ---------------- Form panel ---------------- */}
      <main id="main" className="relative flex flex-col bg-bg px-5 py-8 sm:px-10 lg:px-14 lg:py-10">
        {/* Mobile header */}
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="QuizQuest Kids — home">
            <Logo size="sm" />
          </Link>
          <Link
            to="/"
            className="text-sm font-semibold text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
          >
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-300">{eyebrow}</p>
            <h1 className="mt-3 text-display-lg font-semibold text-fg">{title}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted">{subtitle}</p>

            <div className="mt-8">{children}</div>

            <div className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">{footer}</div>
          </div>
        </div>

        <p
          className={cn(
            'flex items-center justify-center gap-2 text-center text-xs text-subtle',
            'lg:justify-start',
          )}
        >
          <ShieldCheck className="h-3.5 w-3.5 text-mint-400" aria-hidden />
          Phase 1 preview · No real accounts are created yet
        </p>
      </main>
    </div>
  )
}
