import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  BookOpen,
  Clock,
  Puzzle,
  Settings,
  Timer,
  TrendingUp,
  User,
  Users,
  RefreshCw,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar, { asAvatarTone } from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { ApiError, storiesApi, type ParentStory } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, to: '/parent' },
  { label: 'My learners', icon: Users, to: '/parent/children' },
  { label: 'Quizzes', icon: Puzzle, to: '/parent/quizzes' },
  { label: 'Stories', icon: BookOpen, active: true, to: '/parent/stories' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

function formatDate(iso: string): string {
  const d = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z'))
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * `/parent/stories` — read everything the learners wrote in Story Studio
 * (Phase 2 content drop). Newest first, filterable per child.
 */
export default function StoriesPage() {
  const { user, impersonating } = useAuth()

  const [stories, setStories] = useState<ParentStory[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [childFilter, setChildFilter] = useState<number | 'all'>('all')

  const load = useCallback(async () => {
    try {
      const { stories: list } = await storiesApi.list()
      setStories(list)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load stories.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const learners = useMemo(() => {
    const seen = new Map<number, string>()
    for (const s of stories ?? []) seen.set(s.childId, s.childName)
    return [...seen.entries()].map(([id, name]) => ({ id, name }))
  }, [stories])

  const visible = useMemo(
    () => (stories ?? []).filter((s) => childFilter === 'all' || s.childId === childFilter),
    [stories, childFilter],
  )

  const totalWords = visible.reduce((sum, s) => sum + s.wordCount, 0)

  return (
    <DashboardShell
      items={navItems}
      title="Stories"
      subtitle="Everything your learners wrote in Story Studio"
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="space-y-6">
        {/* ------------------------------ header ------------------------------ */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-fg">Story Studio submissions</h2>
            <p className="mt-0.5 text-sm text-muted">
              {stories === null
                ? 'Loading…'
                : `${stories.length} ${stories.length === 1 ? 'story' : 'stories'} · ${stories.reduce((n, s) => n + s.wordCount, 0)} words written`}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Refresh
          </Button>
        </div>

        {error && (
          <Card className="border-danger-500/40 bg-danger-500/5">
            <p className="text-sm font-medium text-danger-300">{error}</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => void load()}>
              Try again
            </Button>
          </Card>
        )}

        {/* --------------------------- learner filter --------------------------- */}
        {learners.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by learner">
            <button
              type="button"
              onClick={() => setChildFilter('all')}
              aria-pressed={childFilter === 'all'}
              className={cn(
                'rounded-full border px-4 py-1.5 text-sm font-bold transition-all',
                childFilter === 'all'
                  ? 'border-brand-500/50 bg-brand-500/15 text-brand-200'
                  : 'border-line bg-raised text-muted hover:text-fg',
              )}
            >
              Everyone
            </button>
            {learners.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setChildFilter(l.id)}
                aria-pressed={childFilter === l.id}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-sm font-bold transition-all',
                  childFilter === l.id
                    ? 'border-brand-500/50 bg-brand-500/15 text-brand-200'
                    : 'border-line bg-raised text-muted hover:text-fg',
                )}
              >
                {l.name}
              </button>
            ))}
          </div>
        )}

        {/* ------------------------------- list ------------------------------- */}
        {stories === null && !error && (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl border border-line bg-raised" />
            ))}
          </div>
        )}

        {stories !== null && visible.length === 0 && !error && (
          <Card className="py-12 text-center">
            <span className="text-5xl" aria-hidden>
              📝
            </span>
            <h3 className="mt-3 font-display text-lg font-semibold text-fg">No stories yet</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              When a learner opens <span className="font-semibold text-fg">Write → Story Studio</span>{' '}
              in the arcade and submits a story, it lands here for you to read.
            </p>
          </Card>
        )}

        {visible.length > 0 && (
          <>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-subtle">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {visible.length} shown · {totalWords} words
            </div>
            <ul className="space-y-4">
              {visible.map((story) => (
                <li key={story.id}>
                  <Card>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={story.childName}
                          emoji={story.childAvatar ?? '🦊'}
                          tone={asAvatarTone(story.childColor ?? 'brand')}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-bold text-fg">{story.childName}</p>
                          <p className="text-xs text-subtle">{formatDate(story.submittedAt)}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full border border-line bg-raised px-3 py-1 text-xs font-bold text-muted">
                          {story.wordCount} words
                        </span>
                        <span className="rounded-full border border-line bg-raised px-3 py-1 text-xs font-bold text-muted">
                          {formatDuration(story.timeSpentSec)} writing
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 rounded-xl border border-pink-400/25 bg-pink-500/5 px-4 py-2.5 font-display text-sm font-bold text-pink-200">
                      {story.prompt}
                    </p>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-fg">
                      {story.body}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </DashboardShell>
  )
}
