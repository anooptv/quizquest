import { Check, Clock, Lock, ShieldCheck, Bell, FileText } from 'lucide-react'
import Section from '@/components/ui/Section'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Reveal from '@/components/ui/Reveal'
import ProgressBar from '@/components/ui/ProgressBar'

const promises = [
  {
    icon: Clock,
    title: 'Daily time limits',
    description: 'Decide how long quests can run each day — the app enforces it for you.',
  },
  {
    icon: FileText,
    title: 'Weekly progress reports',
    description: 'A plain-language digest every Friday: mastery, streaks and topics to revisit.',
  },
  {
    icon: Lock,
    title: 'Approved subjects only',
    description: 'You choose the topics. Kids stay inside the learning space you set.',
  },
  {
    icon: Bell,
    title: 'Milestone alerts',
    description: 'Get notified when a child levels up, breaks a streak or needs a nudge.',
  },
]

const subjectBars = [
  { subject: 'Mathematics', value: 92, tone: 'brand' as const },
  { subject: 'Science', value: 78, tone: 'mint' as const },
  { subject: 'English', value: 85, tone: 'gold' as const },
]

export default function ForParents() {
  return (
    <Section id="for-parents" className="relative">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        {/* Left — copy */}
        <div>
          <Reveal>
            <Badge tone="gold" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden />}>
              For parents
            </Badge>
            <h2 className="mt-5 text-display-xl font-semibold text-fg">
              You stay in the <span className="text-gradient">driver&rsquo;s seat</span>.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Kids get the game. You get the controls. Every account is a parent-managed family space —
              no surprise purchases, no open chat, no black-box screen time.
            </p>
          </Reveal>

          <ul className="mt-9 grid gap-5 sm:grid-cols-2">
            {promises.map(({ icon: Icon, title, description }, i) => (
              <Reveal key={title} delay={i * 70}>
                <li className="flex gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-500/25 bg-brand-500/10 text-brand-300">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-fg">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ul>

          <Reveal delay={120} className="mt-10">
            <Button to="/register" size="lg">
              Create your parent account
            </Button>
          </Reveal>
        </div>

        {/* Right — mock weekly report */}
        <Reveal delay={140} className="relative">
          <div
            className="absolute -inset-6 -z-10 rounded-[3rem] bg-brand-gradient opacity-20 blur-3xl"
            aria-hidden
          />

          <div className="surface-card rounded-[1.5rem] p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-subtle">Weekly report</p>
                <h3 className="mt-1.5 font-display text-xl font-semibold text-fg">Aria · Age 9</h3>
              </div>
              <Badge tone="mint">On track</Badge>
            </div>

            {/* Mini stats */}
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { label: 'Play time', value: '1h 45m' },
                { label: 'Questions', value: '86' },
                { label: 'Accuracy', value: '91%' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-line bg-raised px-3 py-3.5 text-center">
                  <p className="tabular font-display text-xl font-semibold text-fg">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-subtle">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Subject mastery */}
            <div className="mt-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-subtle">Subject mastery</p>
              {subjectBars.map((bar) => (
                <div key={bar.subject}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-fg">{bar.subject}</span>
                    <span className="tabular font-bold text-muted">{bar.value}%</span>
                  </div>
                  <ProgressBar value={bar.value} tone={bar.tone} label={`${bar.subject} mastery`} />
                </div>
              ))}
            </div>

            {/* Footer note */}
            <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-line bg-raised px-4 py-3.5">
              <p className="flex items-center gap-2 text-sm font-medium text-muted">
                <Check className="h-4 w-4 text-mint-400" aria-hidden />
                Screen-time limit respected
              </p>
              <span className="text-xs font-bold uppercase tracking-wide text-subtle">30 min/day</span>
            </div>
          </div>

          {/* Floating badge */}
          <div className="absolute -bottom-6 -left-4 hidden animate-float rounded-2xl border border-gold-400/30 bg-surface px-4 py-3 shadow-glow-gold sm:block">
            <p className="font-display text-base font-bold text-gold-300">Streak saved!</p>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">5 days in a row</p>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
