import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  Clock3,
  Flame,
  ShieldCheck,
  Star,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Reveal from '@/components/ui/Reveal'

const options = [
  { label: 'A', value: '54' },
  { label: 'B', value: '56', correct: true },
  { label: 'C', value: '63' },
  { label: 'D', value: '49' },
]

const trustPills = [
  { icon: ShieldCheck, text: '100% ad-free' },
  { icon: Users, text: 'Parent controls built in' },
  { icon: Clock3, text: 'Set up in 3 minutes' },
  { icon: Trophy, text: 'Ages 6–14' },
]

export default function Hero() {
  return (
    <section id="home" className="relative overflow-hidden pb-24 pt-32 lg:pb-32 lg:pt-44">
      {/* Backdrop: aurora wash + engineering grid + brand glow */}
      <div className="absolute inset-0 -z-30 bg-aurora" aria-hidden />
      <div className="absolute inset-0 -z-20 bg-grid" aria-hidden />
      <div
        className="absolute -top-40 left-1/2 -z-10 h-[540px] w-[900px] max-w-[140vw] -translate-x-1/2 rounded-full bg-brand-gradient opacity-25 blur-[120px]"
        aria-hidden
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <Badge tone="brand" icon={<Star className="h-3.5 w-3.5 text-gold-400" aria-hidden />}>
              The gamified learning platform kids ask to use
            </Badge>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mt-6 text-display-2xl font-semibold text-fg">
              Turn learning into an{' '}
              <span className="text-gradient">epic quest</span>.
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
              Curriculum-based quizzes with the thrill of a game your child already loves — plus a parent
              dashboard that keeps you in full control of every minute, topic and reward.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Button to="/register" size="lg" className="w-full sm:w-auto">
                <Zap className="h-5 w-5" aria-hidden />
                Start free — no card needed
              </Button>
              <Button to="/login" variant="secondary" size="lg" className="w-full sm:w-auto">
                Log in
              </Button>
            </div>
          </Reveal>

          <Reveal delay={320}>
            <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              {trustPills.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-sm font-medium text-subtle">
                  <Icon className="h-4 w-4 text-mint-400" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* ---------------- Hero product mockup ---------------- */}
        <Reveal delay={380} className="relative mx-auto mt-16 max-w-4xl lg:mt-20">
          {/* glow behind the card */}
          <div
            className="absolute inset-x-12 bottom-0 top-16 -z-10 rounded-[3rem] bg-brand-gradient opacity-25 blur-3xl"
            aria-hidden
          />

          {/* Main quiz card */}
          <div className="surface-card relative rounded-[1.75rem] p-5 sm:p-7">
            {/* Card header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient font-display text-lg font-bold text-white shadow-glow-brand">
                  7
                </span>
                <div>
                  <p className="font-display text-base font-semibold text-fg">Math Quest · Multiplication</p>
                  <p className="text-xs font-medium text-subtle">Question 4 of 10</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="gold" icon={<Zap className="h-3.5 w-3.5" aria-hidden />}>
                  Level 4
                </Badge>
                <Badge tone="brand">+30 XP</Badge>
              </div>
            </div>

            {/* Progress */}
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-raised">
              <div className="h-full w-[40%] rounded-full bg-brand-gradient" />
            </div>

            {/* Question */}
            <p className="mt-6 font-display text-xl font-semibold text-fg sm:text-2xl">
              What is <span className="text-gradient">7 × 8</span>?
            </p>

            {/* Options */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {options.map((option) => (
                <div
                  key={option.label}
                  className={
                    option.correct
                      ? 'flex items-center justify-between rounded-xl border border-mint-400/50 bg-mint-400/10 px-4 py-3.5 shadow-[0_0_28px_-10px_rgb(44_229_155/0.6)]'
                      : 'flex items-center justify-between rounded-xl border border-line bg-raised px-4 py-3.5'
                  }
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={
                        option.correct
                          ? 'flex h-7 w-7 items-center justify-center rounded-lg bg-mint-400 text-sm font-bold text-[#013222]'
                          : 'flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-sm font-bold text-subtle'
                      }
                    >
                      {option.label}
                    </span>
                    <span className={`font-semibold ${option.correct ? 'text-mint-200' : 'text-fg'}`}>
                      {option.value}
                    </span>
                  </span>
                  {option.correct && (
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-mint-300">
                      <Check className="h-4 w-4" aria-hidden />
                      Correct
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Card footer */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400/25 bg-gold-400/10 px-3 py-1.5 text-xs font-bold text-gold-300">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                  +30 XP
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-3 py-1.5 text-xs font-bold text-muted">
                  <Flame className="h-3.5 w-3.5 text-gold-400" aria-hidden />
                  7-day streak
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-3 py-1.5 text-xs font-bold text-muted">
                <Timer className="h-3.5 w-3.5 text-sky-400" aria-hidden />
                <span className="tabular">0:42</span>
              </span>
            </div>
          </div>

          {/* Floating chip — XP reward */}
          <div className="absolute -left-6 top-[38%] hidden animate-float rounded-2xl border border-gold-400/30 bg-surface px-4 py-3 shadow-glow-gold xl:block">
            <p className="font-display text-lg font-bold text-gold-300">+50 XP</p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Quest complete</p>
          </div>

          {/* Floating chip — level up */}
          <div className="absolute -right-8 top-14 hidden animate-float-slow rounded-2xl border border-brand-500/35 bg-surface px-4 py-3 shadow-glow-brand xl:block">
            <p className="flex items-center gap-1.5 font-display text-base font-bold text-brand-200">
              <Trophy className="h-4 w-4 text-gold-400" aria-hidden />
              Level up!
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Now level 4</p>
          </div>

          {/* Floating chip — parent report */}
          <div className="absolute -bottom-8 right-10 hidden animate-float rounded-2xl border border-mint-400/30 bg-surface px-4 py-3 shadow-glow-mint lg:block" style={{ animationDelay: '1.5s' }}>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-mint-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              Weekly report ready
            </p>
            <p className="mt-0.5 text-sm font-semibold text-fg">Parent summary · Fri 6 PM</p>
          </div>
        </Reveal>

        {/* Secondary CTA under the mockup */}
        <Reveal delay={120} className="mx-auto mt-16 max-w-3xl text-center lg:mt-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-subtle">Ready to explore?</p>
          <Link
            to="/parent"
            className="mt-3 inline-flex items-center gap-1.5 font-display text-base font-semibold text-brand-300 underline-offset-4 transition-colors hover:text-brand-200 hover:underline"
          >
            Preview the parent dashboard
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
