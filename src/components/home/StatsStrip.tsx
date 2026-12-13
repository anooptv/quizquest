import { BadgeCheck, BookOpen, Gauge, ShieldCheck } from 'lucide-react'
import Reveal from '@/components/ui/Reveal'

const stats = [
  { icon: BookOpen, value: '1,200+', label: 'Curated questions' },
  { icon: Gauge, value: '40+', label: 'Subjects & topics' },
  { icon: ShieldCheck, value: '100%', label: 'Ad-free experience' },
  { icon: BadgeCheck, value: '6–14', label: 'Recommended ages' },
]

export default function StatsStrip() {
  return (
    <div className="border-y border-line bg-surface/40">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map(({ icon: Icon, value, label }, i) => (
          <Reveal key={label} delay={i * 70} className="flex items-center gap-4 lg:justify-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-raised text-brand-300">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-display text-2xl font-semibold text-fg">{value}</p>
              <p className="text-sm font-medium text-muted">{label}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  )
}
