import { Heart, Lightbulb, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Section, { SectionHeading } from '@/components/ui/Section'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Reveal from '@/components/ui/Reveal'

const values: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Heart,
    title: 'Safety first',
    description:
      'Every design decision starts with one question: is this safe, calm and healthy for a child? Ads, dark patterns and open contact are off the table — permanently.',
  },
  {
    icon: Lightbulb,
    title: 'Play with purpose',
    description:
      'Games are the vehicle, not the destination. Rewards are tuned to build mastery and curiosity, never addiction or empty scrolling.',
  },
  {
    icon: Sparkles,
    title: 'Built with experts',
    description:
      'Question banks are mapped to grade-level outcomes and reviewed with educators, so screen time translates into real learning gains.',
  },
]

export default function About() {
  return (
    <Section id="about" className="relative">
      <SectionHeading
        eyebrow={<Badge tone="brand">About us</Badge>}
        title={
          <>
            Learning that feels like <span className="text-gradient">play</span> — with a purpose
          </>
        }
        subtitle="QuizQuest Kids was built for the gap between “homework battles” and “one more round”: a place where kids genuinely want to practice, and parents never have to wonder what happens on the screen."
      />

      <div className="grid gap-6 md:grid-cols-3">
        {values.map(({ icon: Icon, title, description }, i) => (
          <Reveal key={title} delay={i * 80}>
            <Card interactive className="h-full">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow-brand">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-fg">{title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{description}</p>
            </Card>
          </Reveal>
        ))}
      </div>

      <Reveal delay={100} className="mx-auto mt-14 max-w-3xl">
        <blockquote className="rounded-2xl border border-line bg-surface/60 px-6 py-8 text-center sm:px-10">
          <p className="font-display text-lg font-medium leading-relaxed text-fg sm:text-xl">
            “The best educational products don&rsquo;t fight for a child&rsquo;s attention — they earn it,
            and give it back to the parent as progress.”
          </p>
          <footer className="mt-4 text-sm font-semibold uppercase tracking-widest text-subtle">
            The QuizQuest Kids team
          </footer>
        </blockquote>
      </Reveal>
    </Section>
  )
}
