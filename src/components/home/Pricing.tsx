import { Check, Crown, Rocket, School, Zap } from 'lucide-react'
import Section, { SectionHeading } from '@/components/ui/Section'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Reveal from '@/components/ui/Reveal'
import { cn } from '@/lib/utils'

interface Plan {
  name: string
  price: string
  period?: string
  tagline: string
  features: string[]
  cta: string
  highlighted?: boolean
  icon: typeof Rocket
}

const plans: Plan[] = [
  {
    name: 'Free Explorer',
    price: '$0',
    tagline: 'Everything a single learner needs to start questing.',
    features: ['1 child profile', 'Daily quests & XP', 'Basic progress view', 'Ad-free forever'],
    cta: 'Start free',
    icon: Rocket,
  },
  {
    name: 'Family Quest',
    price: '$6.99',
    period: '/ month',
    tagline: 'The full parent control hub for the whole family.',
    features: [
      'Up to 4 child profiles',
      'Weekly email reports',
      'Time limits & subject approval',
      'Milestone notifications',
      'Priority support',
    ],
    cta: 'Join the waitlist',
    highlighted: true,
    icon: Crown,
  },
  {
    name: 'School & Clubs',
    price: 'Custom',
    tagline: 'Classroom-ready quests with teacher dashboards.',
    features: ['Unlimited learners', 'Teacher & admin roles', 'Curriculum mapping', 'SSO & rostering'],
    cta: 'Talk to us',
    icon: School,
  },
]

export default function Pricing() {
  return (
    <Section id="pricing" className="relative">
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-[2.5rem]" aria-hidden>
        <div className="glow-gold absolute left-1/2 top-1/3 h-[380px] w-[680px] -translate-x-1/2 -translate-y-1/2 opacity-30 blur-3xl" />
      </div>

      <SectionHeading
        eyebrow={<Badge tone="gold" icon={<Zap className="h-3.5 w-3.5" aria-hidden />}>Pricing</Badge>}
        title={
          <>
            Simple pricing — <span className="text-gradient-gold">coming soon</span>
          </>
        }
        subtitle="We&rsquo;re finishing the platform before we charge for it. Preview accounts are free during the beta, and early families keep founder pricing for life."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan, i) => {
          const Icon = plan.icon
          return (
            <Reveal key={plan.name} delay={i * 90} className="h-full">
              <div
                className={cn(
                  'surface-card relative flex h-full flex-col rounded-3xl p-7 transition-all duration-300 ease-out-expo',
                  plan.highlighted
                    ? 'border-gold-400/40 shadow-[0_2px_4px_rgb(4_4_20/0.35),0_28px_56px_-24px_rgb(255_181_34/0.35)] lg:-translate-y-3'
                    : 'hover:-translate-y-1.5 hover:border-brand-500/35',
                )}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gold-gradient px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#3d2402] shadow-glow-gold">
                    Most popular
                  </span>
                )}

                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-xl',
                      plan.highlighted ? 'bg-gold-gradient text-[#3d2402]' : 'bg-brand-gradient text-white',
                    )}
                  >
                    <Icon className="h-[22px] w-[22px]" aria-hidden />
                  </span>
                  <Badge tone="neutral">Coming soon</Badge>
                </div>

                <h3 className="mt-5 font-display text-xl font-semibold text-fg">{plan.name}</h3>

                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="tabular font-display text-4xl font-semibold text-fg">{plan.price}</span>
                  {plan.period && <span className="text-sm font-medium text-muted">{plan.period}</span>}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-muted">{plan.tagline}</p>

                <ul className="mt-6 flex-1 space-y-3 border-t border-line pt-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-muted">
                      <Check
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0',
                          plan.highlighted ? 'text-gold-400' : 'text-mint-400',
                        )}
                        aria-hidden
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  <Button
                    variant={plan.highlighted ? 'gold' : 'secondary'}
                    size="lg"
                    fullWidth
                    disabled
                    aria-disabled="true"
                    title="Launching soon — Phase 3"
                  >
                    {plan.cta}
                  </Button>
                  <p className="mt-3 text-center text-xs font-medium text-subtle">
                    {plan.highlighted ? 'Notify me at launch' : 'Available at launch'}
                  </p>
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>

      <Reveal delay={150} className="mx-auto mt-12 max-w-2xl">
        <div className="rounded-2xl border border-line bg-surface/60 px-6 py-5 text-center">
          <p className="text-sm leading-relaxed text-muted">
            <span className="font-bold text-fg">Phase 1 is UI-only.</span> Payments, accounts and billing
            arrive in a later phase — nothing you enter today is charged or stored.
          </p>
        </div>
      </Reveal>
    </Section>
  )
}
