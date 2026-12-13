import { UserPlus, UserRound, Gamepad2, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Section, { SectionHeading } from '@/components/ui/Section'
import Reveal from '@/components/ui/Reveal'
import Badge from '@/components/ui/Badge'

const steps: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: UserPlus,
    title: 'Create your parent account',
    description: 'One free account becomes the control centre for your whole family.',
  },
  {
    icon: UserRound,
    title: 'Add your learners',
    description: 'Create a profile per child with their age, grade band and approved subjects.',
  },
  {
    icon: Gamepad2,
    title: 'Play daily quests',
    description: 'Kids pick a quest, answer questions and stack XP, badges and streaks.',
  },
  {
    icon: TrendingUp,
    title: 'Watch progress grow',
    description: 'Get weekly reports on mastery, time spent and topics that need practice.',
  },
]

export default function HowItWorks() {
  return (
    <Section id="how-it-works" className="relative">
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-[2.5rem]" aria-hidden>
        <div className="glow-brand absolute left-1/2 top-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 opacity-40 blur-3xl" />
      </div>

      <SectionHeading
        eyebrow={<Badge tone="mint">How it works</Badge>}
        title={
          <>
            From sign-up to <span className="text-gradient">first quest</span> in minutes
          </>
        }
        subtitle="No complicated setup. Four steps and your family is on its way."
      />

      <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {/* Connecting line (desktop only) */}
        <span
          className="absolute left-[12%] right-[12%] top-9 hidden border-t-2 border-dashed border-brand-500/25 lg:block"
          aria-hidden
        />

        {steps.map((step, i) => (
          <li key={step.title} className="relative">
            <Reveal delay={i * 90} className="flex h-full flex-col items-center text-center">
              <span className="relative">
                <span className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl border border-line bg-surface shadow-card">
                  <step.icon className="h-7 w-7 text-brand-300" aria-hidden />
                </span>
                <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-gradient font-display text-xs font-bold text-white shadow-glow-brand">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-5 font-display text-base font-semibold text-fg">{step.title}</h3>
              <p className="mt-2 max-w-[16rem] text-sm leading-relaxed text-muted">{step.description}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  )
}
