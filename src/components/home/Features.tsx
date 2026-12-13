import {
  BarChart3,
  BookOpen,
  Gamepad2,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Section, { SectionHeading } from '@/components/ui/Section'
import Card from '@/components/ui/Card'
import Reveal from '@/components/ui/Reveal'
import Badge from '@/components/ui/Badge'

interface Feature {
  icon: LucideIcon
  title: string
  description: string
  tone: 'brand' | 'gold' | 'mint' | 'sky'
  badge?: string
}

const features: Feature[] = [
  {
    icon: Gamepad2,
    title: 'Quest-based learning',
    description:
      'Quizzes are packaged as quests with levels, XP and streaks — so practice feels like play, not homework.',
    tone: 'brand',
  },
  {
    icon: SlidersHorizontal,
    title: 'Parent control hub',
    description:
      'Set daily time limits, choose approved subjects and get notified when your child hits milestones.',
    tone: 'gold',
    badge: 'Core',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by design',
    description:
      'No ads, no open chat, no stranger contact. A closed, COPPA-minded environment built for kids first.',
    tone: 'mint',
  },
  {
    icon: Zap,
    title: 'Instant rewards',
    description:
      'Correct answers earn XP, badges and combo multipliers. Positive reinforcement that builds momentum.',
    tone: 'gold',
  },
  {
    icon: BookOpen,
    title: 'Curriculum aligned',
    description:
      'Math, science, English and more — question banks mapped to grade bands for ages 6 to 14.',
    tone: 'sky',
  },
  {
    icon: BarChart3,
    title: 'Reports that matter',
    description:
      'Weekly digests show mastery, time spent and trouble topics — plain-language insights for parents.',
    tone: 'brand',
    badge: 'New',
  },
]

const toneTiles: Record<Feature['tone'], string> = {
  brand: 'bg-brand-gradient shadow-glow-brand',
  gold: 'bg-gold-gradient shadow-glow-gold',
  mint: 'bg-gradient-to-br from-mint-400 to-mint-600 shadow-glow-mint',
  sky: 'bg-gradient-to-br from-sky-400 to-blue-600 shadow-[0_8px_40px_-8px_rgb(56_189_248/0.5)]',
}

export default function Features() {
  return (
    <Section id="features" className="relative">
      <SectionHeading
        eyebrow={<Badge tone="brand">Features</Badge>}
        title={
          <>
            Everything a young explorer <span className="text-gradient">needs</span>
          </>
        }
        subtitle="A complete loop: play quests, earn rewards, and give parents a clear window into real progress."
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, i) => (
          <Reveal key={feature.title} delay={i * 60}>
            <Card interactive className="relative h-full">
              {feature.badge && (
                <span className="absolute right-5 top-5 rounded-full border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">
                  {feature.badge}
                </span>
              )}
              <span
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-2xl text-white ${toneTiles[feature.tone]}`}
              >
                <feature.icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-fg">{feature.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{feature.description}</p>
            </Card>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
