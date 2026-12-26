import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  Clock3,
  Flame,
  Lock,
  Play,
  Plus,
  Target,
  TrendingUp,
  Users,
  BookOpen,
  BarChart3,
  Puzzle,
  Timer,
  Settings,
  User,
  type LucideIcon,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar, { asAvatarTone, type AvatarTone } from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'
import Notice from '@/components/ui/Notice'
import { ApiError, childrenApi, type Child } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, active: true, to: '/parent' },
  { label: 'My learners', icon: Users, to: '/parent/children' },
  { label: 'Quizzes', icon: Puzzle, to: '/parent/quizzes' },
  { label: 'Stories', icon: BookOpen, to: '/parent/stories' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

const statTones = {
  brand: 'bg-brand-500/10 text-brand-300 border-brand-500/25',
  mint: 'bg-mint-400/10 text-mint-300 border-mint-400/25',
  sky: 'bg-sky-400/10 text-sky-300 border-sky-400/25',
  gold: 'bg-gold-400/10 text-gold-300 border-gold-400/25',
} as const

type StatTone = keyof typeof statTones

const activity = [
  { day: 'M', value: 50 },
  { day: 'T', value: 67 },
  { day: 'W', value: 33 },
  { day: 'T', value: 83 },
  { day: 'F', value: 61 },
  { day: 'S', value: 100 },
  { day: 'S', value: 44 },
]

const roadmap = [
  { label: 'Weekly email reports', date: 'Phase 2' },
  { label: 'Daily time limits', date: 'Phase 2' },
  { label: 'Subject approvals', date: 'Phase 3' },
  { label: 'Sibling leaderboards', date: 'Phase 3' },
]

/** Subject chips shown per learner — sample until the quests API (Phase 2 item 3). */
const subjectPool = [
  [
    { name: 'Math', value: 92 },
    { name: 'Reading', value: 85 },
  ],
  [
    { name: 'Math', value: 74 },
    { name: 'Science', value: 78 },
  ],
  [
    { name: 'Science', value: 81 },
    { name: 'English', value: 69 },
  ],
]

interface Learner {
  id: number
  name: string
  grade: string | null
  emoji: string
  tone: AvatarTone
  /** Sample until the quests/progress backend lands. */
  level: number
  levelProgress: number
  streak: number
  subjects: { name: string; value: number }[]
}

/** Maps a real learner profile into the dashboard's display shape. */
function toLearner(child: Child, index: number): Learner {
  return {
    id: child.id,
    name: child.name,
    grade: child.grade,
    emoji: child.avatar,
    tone: asAvatarTone(child.color),
    // Deterministic placeholders so cards stay stable across reloads
    // until real XP/streak data arrives with the quests API.
    level: 3 + ((child.id * 5) % 10),
    levelProgress: 25 + ((child.id * 23) % 70),
    streak: 2 + ((child.id * 3) % 8),
    subjects: subjectPool[index % subjectPool.length],
  }
}

export default function ParentDashboard() {
  const { user, impersonating } = useAuth()
  const navigate = useNavigate()
  const firstName = (user?.name ?? 'there').split(' ')[0]

  const [learners, setLearners] = useState<Learner[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const loadLearners = useCallback(async () => {
    setLoading(true)
    try {
      const { children } = await childrenApi.list()
      setLearners(children.map(toLearner))
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load your learners.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadLearners()
  }, [loadLearners])

  const stats: { icon: LucideIcon; label: string; value: string; delta: string; tone: StatTone }[] = [
    {
      icon: Users,
      label: 'Learners',
      value: loading ? '…' : String(learners.length),
      delta: learners.length > 0 ? 'On family plan' : 'Add one to begin',
      tone: 'brand',
    },
    { icon: Target, label: 'Avg. accuracy', value: '89%', delta: '+4% vs last week', tone: 'mint' },
    { icon: Clock3, label: 'Time this week', value: '3h 20m', delta: 'Within limit', tone: 'sky' },
    { icon: Award, label: 'Badges earned', value: '47', delta: '+12 this week', tone: 'gold' },
  ]

  // Achievement copy follows the real first names when learners exist.
  const l1 = learners[0]?.name.split(' ')[0] ?? 'Aria'
  const l2 = learners[1]?.name.split(' ')[0] ?? 'Milo'
  const achievements = [
    {
      icon: Award,
      tone: 'gold' as const,
      title: `${l1} earned “Math Whiz”`,
      meta: 'Scored 10/10 on multiplication quest · 2h ago',
    },
    {
      icon: Flame,
      tone: 'brand' as const,
      title: `${l1} hit a 7-day streak`,
      meta: 'Longest streak yet · Yesterday',
    },
    {
      icon: BookOpen,
      tone: 'mint' as const,
      title: `${l2} completed “Science Sprint”`,
      meta: '+50 XP · Yesterday',
    },
    {
      icon: Target,
      tone: 'sky' as const,
      title: `${l2} mastered “Shapes & Solids”`,
      meta: 'Accuracy above 90% · 2 days ago',
    },
  ]

  const bannerLine =
    learners.length === 0
      ? 'Add your first learner to start tracking quests and streaks.'
      : `${learners.map((l) => l.name.split(' ')[0]).join(', ')} ${
          learners.length === 1 ? 'is' : 'are'
        } ready for the next quest.`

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
                {bannerLine}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex -space-x-3">
                {learners.map((learner) => (
                  <Avatar
                    key={learner.id}
                    name={learner.name}
                    emoji={learner.emoji}
                    tone={learner.tone}
                    size="md"
                    className="ring-2 ring-brand-600"
                  />
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="white" size="sm" to="/parent/children">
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

        {loadError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {loadError}{' '}
            <button
              type="button"
              onClick={() => void loadLearners()}
              className="font-bold underline underline-offset-2"
            >
              Try again
            </button>
          </Notice>
        )}

        {/* ---------- Learners + activity ---------- */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">Your learners</h3>
                <p className="mt-0.5 text-sm text-muted">Profiles from My learners · progress after every quest.</p>
              </div>
              <Badge tone="brand">{loading ? '…' : `${learners.length} active`}</Badge>
            </div>

            {loading ? (
              <ul className="mt-6 space-y-4" aria-label="Loading learners">
                {[0, 1].map((i) => (
                  <li key={i} className="h-28 animate-pulse rounded-xl border border-line bg-raised" />
                ))}
              </ul>
            ) : learners.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-line py-10 text-center">
                <span className="text-4xl" aria-hidden>
                  🦊
                </span>
                <div>
                  <h4 className="font-display text-base font-semibold text-fg">No learners yet</h4>
                  <p className="mx-auto mt-1 max-w-xs text-sm text-muted">
                    Add your first learner to see them here with their avatar and grade.
                  </p>
                </div>
                <Button to="/parent/children" size="sm">
                  <Plus className="h-4 w-4" aria-hidden />
                  Add learner
                </Button>
              </div>
            ) : (
              <ul className="mt-6 space-y-4">
                {learners.map((learner) => (
                  <li
                    key={learner.id}
                    className="rounded-xl border border-line bg-raised p-4 transition-colors hover:border-brand-500/30 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <Avatar name={learner.name} emoji={learner.emoji} tone={learner.tone} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-base font-semibold text-fg">{learner.name}</p>
                          {learner.grade && <span className="text-xs font-medium text-subtle">{learner.grade}</span>}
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
                          <ProgressBar
                            value={learner.levelProgress}
                            label={`${learner.name} level progress`}
                          />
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

                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate('/child', { state: { childId: learner.id } })}
                          title="Open the learner’s quest board"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden />
                          Preview
                        </Button>
                        <Button variant="ghost" size="sm" to="/parent/children">
                          Edit
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Button variant="outline" fullWidth to="/parent/children" className="mt-4">
              <Plus className="h-4 w-4" aria-hidden />
              Add another learner
            </Button>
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
          <strong className="font-bold">Live now:</strong> learner profiles (avatars, names, grades) come
          from your account under <strong className="font-bold">My learners</strong>. Levels, streaks, XP
          and reports are sample data until the quests backend lands in Phase 2.
        </Notice>
      </div>
    </DashboardShell>
  )
}
