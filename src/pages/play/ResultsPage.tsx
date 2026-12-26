import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Clock, Home, Play, RotateCcw, Sparkles, TimerOff, Zap } from 'lucide-react'
import KidAvatar from '@/components/play/KidAvatar'
import PlayShell from '@/components/play/PlayShell'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { ApiError, playApi, type PlayResult } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { BADGE_BY_KEY } from '@/lib/badges'
import { cn } from '@/lib/utils'

const CONFETTI_COLORS = ['#7C5CFF', '#FFD166', '#3ECF8E', '#FF7A59', '#4CC9F0', '#F72585']

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 2.4 + Math.random() * 1.8,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        width: 7 + Math.random() * 6,
        round: i % 3 === 0,
      })),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <span
          key={b.id}
          className="absolute top-0 animate-[confetti-fall_linear_forwards]"
          style={{
            left: `${b.left}vw`,
            width: b.width,
            height: b.width * (b.round ? 1 : 1.7),
            backgroundColor: b.color,
            borderRadius: b.round ? '9999px' : 2,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

/** Count a number up over ~900ms (results screen). */
function useCountUp(target: number, run: boolean): number {
  const [value, setValue] = useState(0)
  const rafRef = useRef<number | null>(null)
  useEffect(() => {
    if (!run) return
    const start = performance.now()
    const from = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (p < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [target, run])
  return value
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

/**
 * `/play/results/:id` — stars spin in, count-up score/coins, badge unlock
 * card, confetti. Reads the finish payload from router state when available
 * (fresh play) and falls back to GET (refresh-safe).
 */
export default function ResultsPage() {
  const { id: idParam } = useParams<{ id: string }>()
  const attemptId = Number(idParam)
  const location = useLocation()
  const { child, updateChild } = useChildAuth()

  const state = location.state as
    | { newBadges?: string[]; result?: PlayResult; quizId?: number }
    | null
    | undefined

  const [data, setData] = useState<{
    quizId: number
    correct: number
    total: number
    scorePercent: number
    durationSec: number
    xpEarned: number
    coinsEarned: number
    timedOut: boolean
    passed: boolean
    stars: number
    quizTitle: string
    newBadges: string[]
  } | null>(
    state?.result
      ? {
          ...state.result,
          quizId: state.quizId ?? 0,
          quizTitle: '',
          newBadges: state.newBadges ?? [],
        }
      : null,
  )
  const [error, setError] = useState<string | null>(null)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (data) {
      // Let the first paint land, then run the count-up/star animations.
      const t = window.setTimeout(() => setAnimate(true), 60)
      return () => window.clearTimeout(t)
    }
    let cancelled = false
    void playApi
      .attempt(attemptId)
      .then((payload) => {
        if (cancelled) return
        setData({
          quizId: payload.attempt.quizId,
          correct: payload.attempt.correct,
          total: payload.attempt.total,
          scorePercent: payload.attempt.scorePercent,
          durationSec: payload.attempt.durationSec,
          xpEarned: payload.attempt.xpEarned,
          coinsEarned: Math.round(payload.attempt.scorePercent / 10) +
            (payload.attempt.scorePercent >= 100 ? 10 : 0),
          timedOut: payload.attempt.timedOut,
          passed: payload.passed,
          stars: payload.stars,
          quizTitle: payload.attempt.quizTitle,
          newBadges: [],
        })
        if (child) {
          updateChild({ ...child, xp: payload.child.xp, coins: payload.child.coins, streak: payload.child.streak })
        }
        setAnimate(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof ApiError ? err.message : 'Could not load your results.')
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId])

  const shownScore = useCountUp(data?.scorePercent ?? 0, animate)
  const shownXp = useCountUp(data?.xpEarned ?? 0, animate)
  const shownCoins = useCountUp(Math.round((data?.scorePercent ?? 0) / 10) + ((data?.scorePercent ?? 0) >= 100 ? 10 : 0), animate)

  const badgeDefs = (data?.newBadges ?? [])
    .map((key) => BADGE_BY_KEY.get(key))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))

  if (error) {
    return (
      <PlayShell title="Results" subtitle="Something went wrong">
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-sm text-muted">{error}</p>
          <Button to="/play">Back to arcade</Button>
        </Card>
      </PlayShell>
    )
  }

  if (!data) {
    return (
      <PlayShell title="Results" subtitle="Crunching the numbers…">
        <div className="mx-auto max-w-lg space-y-4">
          <div className="h-40 animate-pulse rounded-2xl border border-line bg-raised" />
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-raised" />
        </div>
      </PlayShell>
    )
  }

  const showConfetti = animate && data.passed && data.stars >= 2

  return (
    <PlayShell
      title="Results"
      subtitle={data.quizTitle || 'Your latest attempt'}
      stats={[
        { label: '⚡', value: `${child?.xp ?? 0} XP` },
        { label: '🪙', value: `${child?.coins ?? 0}` },
      ]}
    >
      {showConfetti && <Confetti />}

      <div className="mx-auto max-w-2xl space-y-6">
        {/* --------------------------- headline --------------------------- */}
        <Card className="relative overflow-hidden text-center">
          <div
            className={cn(
              'pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full blur-3xl',
              data.passed ? 'bg-mint-400/25' : 'bg-gold-400/20',
            )}
            aria-hidden
          />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-widest text-subtle">
              {data.timedOut ? 'Time ran out!' : data.passed ? 'Quest complete!' : 'Good try!'}
            </p>

            {/* stars */}
            <div className="mt-3 flex justify-center gap-3" aria-label={`${data.stars} of 3 stars`}>
              {[1, 2, 3].map((n) => {
                const filled = n <= data.stars
                return (
                  <span
                    key={n}
                    className={cn(
                      'text-5xl sm:text-6xl',
                      animate && filled && 'animate-[star-pop_0.6s_cubic-bezier(0.22,1,0.36,1)_both]',
                      !filled && 'grayscale opacity-30',
                    )}
                    style={animate && filled ? { animationDelay: `${(n - 1) * 0.18}s` } : undefined}
                    aria-hidden
                  >
                    ⭐
                  </span>
                )
              })}
            </div>

            {/* score count-up */}
            <p className="mt-4 font-display text-6xl font-black tabular text-fg sm:text-7xl">
              {shownScore}
              <span className="text-3xl text-muted">%</span>
            </p>
            <p className="mt-1 font-display text-xl font-bold text-fg">
              {data.correct} / {data.total} correct
            </p>

            {data.timedOut && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-bold text-gold-300">
                <TimerOff className="h-3.5 w-3.5" aria-hidden />
                Finished by the clock — unanswered questions don’t count
              </p>
            )}

            {/* counters */}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Zap className="h-4 w-4 text-gold-300" aria-hidden />
                +{shownXp} XP
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Sparkles className="h-4 w-4 text-gold-300" aria-hidden />
                +{shownCoins} coins
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Clock className="h-4 w-4 text-sky-300" aria-hidden />
                {formatDuration(data.durationSec)}
              </span>
            </div>
          </div>
        </Card>

        {/* ------------------------- badge unlocks ------------------------- */}
        {badgeDefs.length > 0 && (
          <Card className="border-gold-400/40 bg-gold-400/5 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-300">
              New badge{badgeDefs.length > 1 ? 's' : ''} unlocked!
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              {badgeDefs.map((badge, i) => (
                <div
                  key={badge.key}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-2xl border border-gold-400/40 bg-surface px-6 py-4',
                    animate && 'animate-[star-pop_0.6s_cubic-bezier(0.22,1,0.36,1)_both]',
                  )}
                  style={animate ? { animationDelay: `${0.4 + i * 0.2}s` } : undefined}
                >
                  <span className="text-4xl" aria-hidden>
                    {badge.emoji}
                  </span>
                  <span className="font-display text-sm font-bold text-fg">{badge.name}</span>
                  <span className="text-xs text-muted">{badge.description}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* ------------------------- avatar + actions ------------------------ */}
        <div className="flex flex-col items-center gap-4">
          <KidAvatar config={child?.avatarConfig} emoji={child?.avatar} size={72} bob />
          <div className="flex flex-wrap justify-center gap-3">
            {data.quizId > 0 && (
              <Button to={`/play/quiz/${data.quizId}`}>
                <Play className="h-4 w-4" aria-hidden />
                Play again
              </Button>
            )}
            <Button variant="secondary" to="/play">
              <Home className="h-4 w-4" aria-hidden />
              Back to arcade
            </Button>
            <Button variant="ghost" to="/play/badges">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Badge shelf
            </Button>
          </div>
          <Link
            to="/play"
            className="text-xs font-semibold text-subtle underline-offset-4 hover:text-fg hover:underline"
          >
            Keep the streak going — play again tomorrow!
          </Link>
        </div>
      </div>
    </PlayShell>
  )
}
