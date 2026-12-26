import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coins, Flame, Gamepad2, Sparkles, Star, Target, Zap } from 'lucide-react'
import KidAvatar from '@/components/play/KidAvatar'
import PlayShell from '@/components/play/PlayShell'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'
import { ApiError, playApi, type PlayGame, type PlayMe } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { cn } from '@/lib/utils'

const XP_PER_LEVEL = 200

function levelFor(xp: number): { level: number; into: number; pct: number } {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const into = xp % XP_PER_LEVEL
  return { level, into, pct: Math.round((into / XP_PER_LEVEL) * 100) }
}

const toneClass = (tone: string | null): string => {
  switch (tone) {
    case 'gold':
      return 'from-gold-400/25 to-gold-400/5 border-gold-400/30'
    case 'mint':
      return 'from-mint-400/25 to-mint-400/5 border-mint-400/30'
    case 'sky':
      return 'from-sky-400/25 to-sky-400/5 border-sky-400/30'
    default:
      return 'from-brand-500/25 to-brand-500/5 border-brand-500/30'
  }
}

export default function PlayHomePage() {
  const { child, updateChild } = useChildAuth()
  const [me, setMe] = useState<PlayMe | null>(null)
  const [games, setGames] = useState<PlayGame[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [profile, library] = await Promise.all([playApi.me(), playApi.games()])
      setMe(profile)
      setGames(library.games)
      updateChild(profile.child)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your arcade.')
    }
  }, [updateChild])

  useEffect(() => {
    void load()
  }, [load])

  const xp = child?.xp ?? 0
  const { level, into, pct } = levelFor(xp)

  return (
    <PlayShell
      title={child ? `Hi, ${child.name}!` : 'Loading…'}
      subtitle="Pick a game and start your quest"
      stats={[
        { label: '⚡', value: `${xp} XP` },
        { label: '🪙', value: `${child?.coins ?? 0}` },
        { label: '🔥', value: `${child?.streak ?? 0}` },
      ]}
    >
      <div className="space-y-8">
        {/* ------------------------------ hero ------------------------------ */}
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" aria-hidden />
          <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            <div className="relative shrink-0">
              <KidAvatar
                config={child?.avatarConfig}
                emoji={child?.avatar}
                size={140}
                bob
                className="drop-shadow-[0_12px_24px_rgba(124,92,255,0.35)]"
              />
              {/* Level ring */}
              <span
                className="absolute -bottom-1 -right-1 flex h-12 w-12 items-center justify-center rounded-full border-4 border-bg bg-gold-gradient text-sm font-black text-[#3d2402] shadow-glow-gold"
                title={`Level ${level}`}
              >
                {level}
              </span>
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="font-display text-2xl font-bold text-fg">{child?.name}</h2>
                <Badge tone="sky">@{child?.username ?? 'player'}</Badge>
                {child?.grade && <Badge tone="neutral">{child.grade}</Badge>}
              </div>

              {/* XP bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-subtle">
                  <span className="flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-gold-300" aria-hidden />
                    Level {level}
                  </span>
                  <span className="tabular">
                    {into} / {XP_PER_LEVEL} XP
                  </span>
                </div>
                <div
                  className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full border border-line bg-raised"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="XP towards next level"
                >
                  <div
                    className="h-full rounded-full bg-gold-gradient transition-[width] duration-700 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Quick stats */}
              <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-3 py-2 text-sm font-bold text-fg">
                  <Coins className="h-4 w-4 text-gold-300" aria-hidden />
                  {child?.coins ?? 0} coins
                </span>
                <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-3 py-2 text-sm font-bold text-fg">
                  <Flame className="h-4 w-4 text-orange-400" aria-hidden />
                  {child?.streak ?? 0}-day streak
                </span>
                <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-3 py-2 text-sm font-bold text-fg">
                  <Star className="h-4 w-4 text-gold-300" aria-hidden />
                  Best {me?.stats.bestPercent ?? 0}%
                </span>
                <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-3 py-2 text-sm font-bold text-fg">
                  <Target className="h-4 w-4 text-mint-300" aria-hidden />
                  Avg {me?.stats.avgPercent ?? 0}%
                </span>
              </div>
            </div>
          </div>
        </Card>

        {error && (
          <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
            {error}
          </p>
        )}

        {/* ------------------------------ games ------------------------------ */}
        <section aria-labelledby="games-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="games-heading" className="font-display text-xl font-semibold text-fg">
              Your games
            </h2>
            {games && games.length > 0 && (
              <span className="text-sm font-semibold text-muted">{games.length} ready to play</span>
            )}
          </div>

          {games === null ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-44 animate-pulse rounded-2xl border border-line bg-raised" />
              ))}
            </div>
          ) : games.length === 0 ? (
            <Card className="mt-4 flex flex-col items-center gap-3 py-12 text-center">
              <span className="text-5xl" aria-hidden>
                🎮
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">No games yet</h3>
                <p className="mx-auto max-w-sm text-sm text-muted">
                  Your parent hasn’t assigned any games to you yet — ask them to publish and assign one!
                </p>
              </div>
              <Link
                to="/play/badges"
                className="text-sm font-semibold text-brand-300 underline-offset-4 hover:text-brand-200 hover:underline"
              >
                Check your badge shelf while you wait
              </Link>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {games.map((game) => (
                <Link
                  key={game.id}
                  to={`/play/quiz/${game.id}`}
                  className={cn(
                    'group flex flex-col rounded-2xl border bg-gradient-to-br p-5 transition-all duration-200 ease-out-expo hover:-translate-y-1 hover:shadow-glow-brand',
                    toneClass(game.themeTone),
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface/70 text-2xl shadow-sm" aria-hidden>
                      {game.themeIcon ?? '🎯'}
                    </span>
                    {game.bestPercent != null && (
                      <span className="rounded-full bg-surface/70 px-2.5 py-1 text-[11px] font-bold text-fg">
                        Best {game.bestPercent}%
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-fg">{game.title}</h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted">
                    {game.description || `${game.questionCount} questions · pass at ${game.passPercent}%`}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-subtle">
                      <Gamepad2 className="h-3.5 w-3.5" aria-hidden />
                      {game.questionCount} questions
                      {game.attemptCount > 0 && ` · played ${game.attemptCount}×`}
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-brand-gradient px-3.5 py-1.5 text-xs font-bold text-white shadow-glow-brand transition-transform group-hover:scale-105">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden />
                      Play
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* --------------------------- story studio --------------------------- */}
        <section aria-labelledby="story-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="story-heading" className="font-display text-xl font-semibold text-fg">
              Story Studio
            </h2>
            <span className="text-sm font-semibold text-muted">Writing earns XP too</span>
          </div>
          <Link
            to="/play/story"
            className="group mt-4 flex items-start gap-4 rounded-2xl border border-pink-400/30 bg-gradient-to-br from-pink-500/20 to-pink-500/5 p-5 transition-all duration-200 ease-out-expo hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgb(244_114_182/0.45)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface/70 text-2xl shadow-sm" aria-hidden>
              📝
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg font-bold text-fg">Feeling creative?</h3>
              <p className="mt-1 text-sm text-muted">
                Pick a prompt, set a timer and write your own story. Your parent gets to read every
                one — and long, brilliant stories earn more XP!
              </p>
            </div>
            <span className="mt-1 hidden shrink-0 rounded-full bg-pink-500/20 px-3.5 py-1.5 text-xs font-bold text-pink-200 transition-transform group-hover:scale-105 sm:block">
              Write
            </span>
          </Link>
        </section>
      </div>
    </PlayShell>
  )
}
