import { useEffect, useState } from 'react'
import { Lock, Trophy } from 'lucide-react'
import PlayShell from '@/components/play/PlayShell'
import Card from '@/components/ui/Card'
import { ApiError, playApi } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { BADGES } from '@/lib/badges'
import { cn } from '@/lib/utils'

function formatWhen(iso: string | undefined): string {
  if (!iso) return ''
  const parsed = new Date(`${iso.replace(' ', 'T')}Z`)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Badge shelf: earned = coloured, locked = dashed (DESIGN §2.2). */
export default function PlayBadgesPage() {
  const { child } = useChildAuth()
  const [earned, setEarned] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void playApi
      .me()
      .then((me) => {
        if (cancelled) return
        setEarned(new Map(me.badges.map((b) => [b.key, b.earnedAt])))
        setError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof ApiError ? err.message : 'Could not load your badges.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const count = earned.size

  return (
    <PlayShell
      title="Badge shelf"
      subtitle="Collect them all!"
      stats={[
        { label: '⚡', value: `${child?.xp ?? 0} XP` },
        { label: '🏆', value: `${count}/${BADGES.length}` },
      ]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-fg">
              {count} of {BADGES.length} earned
            </h2>
            <div
              className="mt-2 h-3 w-56 max-w-full overflow-hidden rounded-full border border-line bg-raised"
              role="progressbar"
              aria-valuenow={count}
              aria-valuemin={0}
              aria-valuemax={BADGES.length}
              aria-label="Badges earned"
            >
              <div
                className="h-full rounded-full bg-gold-gradient transition-[width] duration-700"
                style={{ width: `${(count / BADGES.length) * 100}%` }}
              />
            </div>
          </div>
          <Trophy className="h-10 w-10 text-gold-300" aria-hidden />
        </div>

        {error && (
          <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
            {error}
          </p>
        )}

        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {BADGES.map((badge) => {
            const when = earned.get(badge.key)
            const has = Boolean(when)
            return (
              <li key={badge.key}>
                <Card
                  className={cn(
                    'flex h-full flex-col items-center gap-2 py-6 text-center transition-all',
                    has
                      ? 'border-gold-400/40 bg-gold-400/5 shadow-[0_0_24px_rgba(255,209,102,0.12)]'
                      : 'border-dashed opacity-70',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-16 w-16 items-center justify-center rounded-full text-3xl',
                      has ? 'bg-gold-gradient shadow-glow-gold' : 'bg-raised grayscale',
                    )}
                    aria-hidden
                  >
                    {badge.emoji}
                  </span>
                  <h3 className="font-display text-base font-bold text-fg">{badge.name}</h3>
                  <p className="flex-1 px-2 text-xs font-medium text-muted">{badge.description}</p>
                  {has ? (
                    <span className="text-[11px] font-bold uppercase tracking-wide text-gold-300">
                      Earned {formatWhen(when)}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-subtle">
                      <Lock className="h-3 w-3" aria-hidden />
                      Locked
                    </span>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      </div>
    </PlayShell>
  )
}
