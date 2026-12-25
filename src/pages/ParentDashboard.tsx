import {
  Award,
  Clock3,
  Flame,
  Lock,
  Plus,
  Target,
  TrendingUp,
  Users,
  BookOpen,
  BarChart3,
  Timer,
  Settings,
  User,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'
import Notice from '@/components/ui/Notice'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, active: true, to: '/parent' },
  { label: 'My learners', icon: Users, to: '/parent/children' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

const stats = [
  { icon: Users, label: 'Learners', value: '2', delta: 'Active now', tone: 'brand' },
  { icon: Target, label: 'Avg. accuracy', value: '89%', delta: '+4% vs last week', tone: 'mint' },
  { icon: Clock3, label: 'Time this week', value: '3h 20m', delta: 'Within limit', tone: 'sky' },
  { icon: Award, label: 'Badges earned', value: '47', delta: '+12 this week', tone: 'gold' },
] as const

const learners = [
  {
    name: 'Aria Rivera',
    age: 9,
    level: 12,
    levelProgress: 64,
    tone: 'rose' as const,
    subjects: [
      { name: 'Math', value: 92 },
      { name: 'Reading', value: 85 },
    ],
    streak: 7,
  },
  {
    name: 'Milo Rivera',
    age: 7,
    level: 5,
    levelProgress: 38,
    tone: 'sky' as const,
    subjects: [
      { name: 'Math', value: 74 },
      { name: 'Science', value: 78 },
    ],
    streak: 4,
  },
]

const activity = [
  { day: 'M', value: 50 },
  { day: 'T', value: 67 },
  { day: 'W', value: 33 },
  { day: 'T', value: 83 },
  { day: 'F', value: 61 },
  { day: 'S', value: 100 },
  { day: 'S', value: 44 },
]

const achievements = [
  {
    icon: Award,
    tone: 'gold' as const,
    title: 'Aria earned “Math Whiz”',
    meta: 'Scored 10/10 on multiplication quest · 2h ago',
  },
  {
    icon: Flame,
    tone: 'brand' as const,
    title: 'Aria hit a 7-day streak',
    meta: 'Longest streak yet · Yesterday',
  },
  {
    icon: BookOpen,
    tone: 'mint' as const,
    title: 'Milo completed “Science Sprint”',
    meta: '+50 XP · Yesterday',
  },
  {
    icon: Target,
    tone: 'sky' as const,
    title: 'Milo mastered “Shapes & Solids”',
    meta: 'Accuracy above 90% · 2 days ago',
  },
]

const roadmap = [
  { label: 'Weekly email reports', date: 'Phase 2' },
  { label: 'Daily time limits', date: 'Phase 2' },
  { label: 'Subject approvals', date: 'Phase 3' },
  { label: 'Sibling leaderboards', date: 'Phase 3' },
]

const statTones = {
  brand: 'bg-brand-500/10 text-brand-300 border-brand-500/25',
  mint: 'bg-mint-400/10 text-mint-300 border-mint-400/25',
  sky: 'bg-sky-400/10 text-sky-300 border-sky-400/25',
  gold: 'bg-gold-400/10 text-gold-300 border-gold-400/25',
} as const

export default function ParentDashboard() {
  const { user, impersonating } = useAuth()
  const firstName = (user?.name ?? 'there').split(' ')[0]

  return (
    <DashboardShell
      items={navItems}
      title="Overview"
      subtitle="Your family’s learning at a glance"
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="space-y-6">
        {/* ---------- Welcome banner ---------- */}
        <div className="relative overflow-hidden rounded-2xl border border-brand-500/30 bg-brand-gradient p-6 shadow-glow-brand sm:p-7">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl" aria-hidden />
          <div className="absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-gold-400/25 blur-3xl" aria-hidden />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur">
                Family plan · Beta preview
              </span>
              <h2 className="mt-3 font-display text-2xl font-semibold text-white sm:text-3xl">
                Good afternoon, {firstName}
              </h2>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
                Aria is on a 7-day streak and Milo mastered a new science topic this week. Nice work,
                team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex -space-x-3">
                {learners.map((learner) => (
                  <Avatar
                    key={learner.name}
                    name={learner.name}
                    tone={learner.tone}
                    size="md"
                    className="ring-2 ring-brand-600"
                  />
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="white" size="sm" disabled title="Arrives in Phase 2">
                  <Plus className="h-4 w-4" aria-hidden />
                  Add learner
                </Button>
                <Button variant="glass" size="sm" disabled title="Arrives in Phase 2">
                  View full report
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- Stat cards ---------- */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {stats.map(({ icon: Icon, label, value, delta, tone }) => (
            <Card key={label} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl border', statTones[tone])}>
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="hidden rounded-full border border-line bg-raised px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-subtle sm:inline">
                  7d
                </span>
              </div>
              <p className="tabular mt-3.5 font-display text-2xl font-semibold text-fg sm:text-3xl">{value}</p>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-subtle">{label}</p>
              <p className="mt-2 text-xs font-medium text-muted">{delta}</p>
            </Card>
          ))}
        </div>

        {/* ---------- Learners + activity ---------- */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">Your learners</h3>
                <p className="mt-0.5 text-sm text-muted">Progress updates after every quest.</p>
              </div>
              <Badge tone="brand">2 active</Badge>
            </div>

            <ul className="mt-6 space-y-4">
              {learners.map((learner) => (
                <li
                  key={learner.name}
                  className="rounded-xl border border-line bg-raised p-4 transition-colors hover:border-brand-500/30 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <Avatar name={learner.name} tone={learner.tone} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-base font-semibold text-fg">{learner.name}</p>
                        <span className="text-xs font-medium text-subtle">Age {learner.age}</span>
                        <Badge tone="gold">Lv. {learner.level}</Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-gold-300">
                          <Flame className="h-3.5 w-3.5" aria-hidden />
                          {learner.streak}d
                        </span>
                      </div>

                      <div className="mt-3 max-w-md">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-semibold text-muted">XP to level {learner.level + 1}</span>
                          <span className="tabular font-bold text-muted">{learner.levelProgress}%</span>
                        </div>
                        <ProgressBar value={learner.levelProgress} label={`${learner.name} level progress`} />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {learner.subjects.map((subject) => (
                          <span
                            key={subject.name}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-brand-300" aria-hidden />
                            {subject.name}
                            <span className="tabular text-fg">{subject.value}%</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <Button variant="secondary" size="sm" disabled title="Arrives in Phase 2">
                      View profile
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              disabled
              title="Arrives in Phase 2"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-4 text-sm font-semibold text-subtle transition-colors disabled:cursor-not-allowed disabled:opacity-70 hover:border-brand-500/40 hover:text-muted"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Add another learner
            </button>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-fg">Weekly activity</h3>
              <Badge tone="mint">On track</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted">Minutes played · daily limit 45m</p>

            <div className="mt-7 flex h-44 items-end justify-between gap-2.5" role="img" aria-label="Bar chart of daily play time this week">
              {activity.map((bar, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex h-full w-full items-end">
                    <div
                      className={cn(
                        'w-full rounded-t-lg transition-all duration-500 ease-out-expo',
                        i === 5 ? 'bg-gold-gradient' : 'bg-brand-gradient opacity-85',
                      )}
                      style={{ height: `${bar.value}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold uppercase text-subtle">{bar.day}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between rounded-xl border border-line bg-raised px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-subtle">Weekly total</span>
              <span className="tabular font-display text-base font-semibold text-fg">3h 20m</span>
            </div>
          </Card>
        </div>

        {/* ---------- Achievements + roadmap ---------- */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-fg">Recent achievements</h3>
              <Button variant="ghost" size="sm" disabled title="Arrives in Phase 2">
                View all
              </Button>
            </div>
            <ul className="mt-5 divide-y divide-line">
              {achievements.map(({ icon: Icon, tone, title, meta }) => (
                <li key={title} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', statTones[tone])}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-fg">{title}</p>
                    <p className="truncate text-xs font-medium text-muted">{meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="border-gold-400/25 bg-gold-400/5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-gradient text-[#3d2402]">
                <Lock className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold text-fg">Unlock next</h3>
                <p className="text-xs font-medium text-subtle">Roadmap · later phases</p>
              </div>
            </div>
            <ul className="mt-5 space-y-3">
              {roadmap.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-muted">{item.label}</span>
                  <span className="rounded-full border border-gold-400/30 bg-gold-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
                    {item.date}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* ---------- Phase note ---------- */}
        <Notice tone="info">
          <strong className="font-bold">Phase 1 placeholder:</strong> this dashboard shows the planned
          parent experience with sample data. Live learners, reports and controls arrive with the backend
          phases.
        </Notice>
      </div>
    </DashboardShell>
  )
}
