import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Beaker,
  FlaskConical,
  Gamepad2,
  Home,
  Lock,
  Play,
  Plus,
  ShoppingBag,
  Trophy,
  Zap,
  Star,
  Flame,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar, { asAvatarTone } from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ProgressBar from '@/components/ui/ProgressBar'
import Notice from '@/components/ui/Notice'
import { ApiError, childrenApi, type Child } from '@/lib/api'
import { cn } from '@/lib/utils'

const navItems: DashNavItem[] = [
  { label: 'Home', icon: Home, active: true },
  { label: 'Quests', icon: Gamepad2 },
  { label: 'Badges', icon: Award },
  { label: 'Leaderboard', icon: Trophy, comingSoon: true },
  { label: 'Shop', icon: ShoppingBag, comingSoon: true },
]

const quests = [
  {
    icon: Zap,
    title: 'Math Sprint',
    description: '10 quick multiplication questions',
    progress: 40,
    progressLabel: '4 of 10 done',
    xp: 30,
    tone: 'brand' as const,
  },
  {
    icon: FlaskConical,
    title: 'Science Scan',
    description: 'Label the parts of a plant cell',
    progress: 0,
    progressLabel: 'Not started',
    xp: 50,
    tone: 'mint' as const,
  },
  {
    icon: BookOpen,
    title: 'Word Wizard',
    description: 'Build a 5-word story chain',
    progress: 80,
    progressLabel: '4 of 5 done',
    xp: 40,
    tone: 'gold' as const,
  },
]

const subjects = [
  { name: 'Mathematics', icon: Zap, progress: 76, tone: 'brand' as const, lessons: '18 quests' },
  { name: 'Science', icon: Beaker, progress: 54, tone: 'mint' as const, lessons: '12 quests' },
  { name: 'English', icon: BookOpen, progress: 68, tone: 'gold' as const, lessons: '15 quests' },
]

const badges = [
  { icon: Flame, name: 'Hot streak', earned: true, tone: 'gold' as const },
  { icon: Star, name: 'Perfect 10', earned: true, tone: 'brand' as const },
  { icon: Trophy, name: 'Quiz champ', earned: true, tone: 'gold' as const },
  { icon: Zap, name: 'Speed demon', earned: true, tone: 'mint' as const },
  { icon: Beaker, name: 'Lab master', earned: false, tone: 'brand' as const },
  { icon: Award, name: 'Bookworm', earned: false, tone: 'mint' as const },
]

const leaderboard = [
  { rank: 1, name: 'Nova K.', xp: '8,420', you: false },
  { rank: 2, name: 'Aria R.', xp: '7,980', you: true },
  { rank: 3, name: 'Leo M.', xp: '7,615', you: false },
  { rank: 4, name: 'Milo R.', xp: '5,240', you: false },
]

const questTones = {
  brand: 'bg-brand-500/10 text-brand-300 border-brand-500/25',
  mint: 'bg-mint-400/10 text-mint-300 border-mint-400/25',
  gold: 'bg-gold-400/10 text-gold-300 border-gold-400/25',
} as const

export default function ChildDashboard() {
  // The child UI is a preview: learners never authenticate — parents (or a
  // superadmin in a support view) open it from their own account. The learner
  // comes from router state (`/child` with childId) or defaults to the first.
  const location = useLocation()
  const stateChildId = (location.state as { childId?: number } | null)?.childId

  const [children, setChildren] = useState<Child[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const reload = () => {
    setChildren(null)
    setLoadError(null)
    childrenApi
      .list()
      .then(({ children }) => setChildren(children))
      .catch((err: unknown) =>
        setLoadError(err instanceof ApiError ? err.message : 'Could not load the learner.'),
      )
  }

  useEffect(reload, [])

  const learner = children?.find((c) => c.id === stateChildId) ?? children?.[0] ?? null
  const firstName = (learner?.name ?? 'there').split(' ')[0]
  const tone = asAvatarTone(learner?.color ?? 'rose')

  // Deterministic placeholders until real XP/streak data lands (quests API).
  const level = learner ? 3 + ((learner.id * 5) % 10) : 1
  const streak = learner ? 2 + ((learner.id * 3) % 8) : 0
  const coins = learner ? 80 + ((learner.id * 37) % 240) : 0
  const xpPct = learner ? 25 + ((learner.id * 23) % 70) : 0
  const xpCurrent = Math.round((xpPct * 1000) / 100 / 10) * 10
  const questsToGo = Math.max(1, Math.ceil((1000 - xpCurrent) / 120))

  return (
    <DashboardShell
      items={navItems}
      title="Quest board"
      subtitle="Pick a quest and keep your streak alive"
      user={{
        name: learner?.name ?? 'Learner',
        role: 'Learner preview · no login',
        tone,
      }}
    >
      <div className="space-y-6">
        {/* ---------- Greeting / XP hero ---------- */}
        <div className="relative overflow-hidden rounded-2xl border border-brand-500/30 bg-brand-gradient p-6 shadow-glow-brand sm:p-7">
          <div className="absolute -right-14 -top-24 h-64 w-64 rounded-full bg-white/15 blur-3xl" aria-hidden />
          <div className="absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-mint-400/20 blur-3xl" aria-hidden />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-5">
              <Avatar
                name={learner?.name ?? 'Learner'}
                emoji={learner?.avatar}
                tone={tone}
                size="xl"
                className="ring-4 ring-white/25"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-white/70">Hey there</p>
                <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">{firstName}!</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    <Trophy className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                    Level {level}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    <Flame className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                    {streak}-day streak
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    <Star className="h-3.5 w-3.5 text-gold-300 fill-current" aria-hidden />
                    {coins} coins
                  </span>
                </div>
              </div>
            </div>

            {/* XP bar */}
            <div className="w-full max-w-sm rounded-2xl border border-white/25 bg-white/15 p-4 backdrop-blur">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-bold text-white">XP to Level {level + 1}</span>
                <span className="tabular font-bold text-white">
                  {xpCurrent.toLocaleString()} / 1,000
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-gold-gradient" style={{ width: `${xpPct}%` }} />
              </div>
              <p className="mt-2 text-xs font-semibold text-white/80">
                {(1000 - xpCurrent).toLocaleString()} XP to go — about {questsToGo} quests!
              </p>
            </div>
          </div>
        </div>

        {/* ---------- Missing / failed learner load ---------- */}
        {loadError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {loadError}{' '}
            <button
              type="button"
              onClick={reload}
              className="font-bold underline underline-offset-2"
            >
              Try again
            </button>
          </Notice>
        )}
        {!loadError && children !== null && !learner && (
          <Notice tone="warning">
            No learner profiles yet — add one under{' '}
            <strong className="font-bold">My learners</strong> to preview their quest board.{' '}
            <Button to="/parent/children" size="sm" variant="secondary">
              <Plus className="h-4 w-4" aria-hidden />
              Add learner
            </Button>
          </Notice>
        )}

        {/* ---------- Daily quests ---------- */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-fg">Today’s quests</h3>
              <p className="mt-0.5 text-sm text-muted">Finish all three for a +100 XP bonus.</p>
            </div>
            <Badge tone="gold" icon={<Zap className="h-3.5 w-3.5" aria-hidden />}>
              Bonus ready
            </Badge>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {quests.map((quest) => (
              <div
                key={quest.title}
                className="group flex flex-col rounded-xl border border-line bg-raised p-5 transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-[0_18px_40px_-20px_rgb(124_92_255/0.5)]"
              >
                <div className="flex items-start justify-between">
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl border', questTones[quest.tone])}>
                    <quest.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-gold-400/25 bg-gold-400/10 px-2 py-1 text-xs font-bold text-gold-300">
                    +{quest.xp} XP
                  </span>
                </div>
                <h4 className="mt-4 font-display text-base font-semibold text-fg">{quest.title}</h4>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{quest.description}</p>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-subtle">{quest.progressLabel}</span>
                    <span className="tabular font-bold text-muted">{quest.progress}%</span>
                  </div>
                  <ProgressBar value={quest.progress} tone={quest.tone} label={`${quest.title} progress`} />
                </div>

                <Button
                  variant={quest.progress > 0 ? 'primary' : 'secondary'}
                  size="sm"
                  fullWidth
                  className="mt-4"
                  disabled
                  title="Playable in Phase 2"
                >
                  <Play className="h-4 w-4" aria-hidden />
                  {quest.progress > 0 ? 'Continue' : 'Start quest'}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* ---------- Subjects + badges ---------- */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-fg">Continue learning</h3>
              <Badge tone="brand">3 subjects</Badge>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {subjects.map((subject) => (
                <button
                  key={subject.name}
                  type="button"
                  disabled
                  title="Playable in Phase 2"
                  className="rounded-xl border border-line bg-raised p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-brand-500/40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl border', questTones[subject.tone])}>
                    <subject.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-3.5 font-display text-sm font-semibold text-fg">{subject.name}</p>
                  <p className="mt-0.5 text-xs font-medium text-subtle">{subject.lessons}</p>
                  <ProgressBar
                    value={subject.progress}
                    tone={subject.tone}
                    className="mt-3"
                    label={`${subject.name} progress`}
                  />
                  <p className="tabular mt-2 text-xs font-bold text-muted">{subject.progress}% mastered</p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-fg">Badge shelf</h3>
              <span className="text-xs font-bold text-subtle">4 / 6</span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              {badges.map((badge) => (
                <div
                  key={badge.name}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3.5 text-center',
                    badge.earned
                      ? cn('border-line bg-raised', questTones[badge.tone])
                      : 'border-dashed border-line bg-transparent opacity-55',
                  )}
                  title={badge.earned ? badge.name : `${badge.name} — locked`}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full',
                      badge.earned ? 'bg-surface shadow-inner-hi' : 'bg-raised',
                    )}
                  >
                    {badge.earned ? (
                      <badge.icon className="h-[18px] w-[18px]" aria-hidden />
                    ) : (
                      <Lock className="h-4 w-4 text-subtle" aria-hidden />
                    )}
                  </span>
                  <span className="text-[10px] font-bold uppercase leading-tight tracking-wide text-muted">
                    {badge.name}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs font-medium text-subtle">
              Earn 2 more badges to unlock the <span className="text-gold-300">Collector</span> title
            </p>
          </Card>
        </div>

        {/* ---------- Leaderboard + locked shop ---------- */}
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">This week’s leaderboard</h3>
                <p className="mt-0.5 text-sm text-muted">Family league · resets Sunday</p>
              </div>
              <Badge tone="gold">You’re #2</Badge>
            </div>

            <ul className="mt-5 space-y-2.5">
              {leaderboard.map((entry) => (
                <li
                  key={entry.rank}
                  className={cn(
                    'flex items-center gap-4 rounded-xl border px-4 py-3 transition-colors',
                    entry.you
                      ? 'border-brand-500/50 bg-brand-500/10'
                      : 'border-line bg-raised hover:border-brand-500/25',
                  )}
                >
                  <span
                    className={cn(
                      'tabular flex h-8 w-8 items-center justify-center rounded-lg font-display text-sm font-bold',
                      entry.rank === 1
                        ? 'bg-gold-gradient text-[#3d2402]'
                        : entry.you
                          ? 'bg-brand-gradient text-white'
                          : 'bg-surface text-subtle',
                    )}
                  >
                    {entry.rank}
                  </span>
                  <Avatar
                    name={entry.you ? (learner?.name ?? entry.name) : entry.name}
                    emoji={entry.you ? learner?.avatar : undefined}
                    tone={entry.you ? tone : 'brand'}
                    size="sm"
                  />
                  <p className={cn('flex-1 text-sm font-bold', entry.you ? 'text-fg' : 'text-muted')}>
                    {entry.you ? (learner?.name ?? entry.name) : entry.name}
                    {entry.you && <span className="ml-2 text-xs font-semibold text-brand-300">(you)</span>}
                  </p>
                  <span className="tabular text-sm font-bold text-gold-300">{entry.xp} XP</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-center text-xs font-medium text-subtle">
              Full leaderboard &amp; global leagues arrive in Phase 3
            </p>
          </Card>

          <Card className="flex flex-col items-center justify-center border-dashed text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-raised text-subtle">
              <ShoppingBag className="h-6 w-6" aria-hidden />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-fg">Avatar shop</h3>
            <p className="mt-1.5 max-w-[16rem] text-sm leading-relaxed text-muted">
              Spend coins on outfits and pets — locked by your parent until Phase 3.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-bold text-gold-300">
              <Lock className="h-3.5 w-3.5" aria-hidden />
              Parent-locked
            </span>
          </Card>
        </div>

        {/* ---------- Phase note ---------- */}
        <Notice tone="info">
          <strong className="font-bold">Live now:</strong> the learner’s name, avatar and colour come from
          your account. Quests, XP, streaks, badges and the leaderboard are sample data until the game
          backend lands.
        </Notice>
      </div>
    </DashboardShell>
  )
}
