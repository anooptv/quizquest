import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Check,
  PenLine,
  Send,
  Shuffle,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react'
import PlayShell from '@/components/play/PlayShell'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { ApiError, playApi, type StoryFeed, type StorySubmitResult } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { BADGE_BY_KEY } from '@/lib/badges'
import { cn } from '@/lib/utils'

const MIN_WORDS = 15
const DURATIONS = [5, 10, 15] as const

type Phase = 'prompt' | 'writing' | 'done'

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatDate(iso: string): string {
  const d = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z'))
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/**
 * `/play/story` — Story Studio: pick a prompt from the seeded bank, set a
 * timer, write freely, submit for XP/coins. The parent reads every story at
 * /parent/stories. No auto-grading — writing practice, not a test.
 */
export default function StoryPage() {
  const { child, updateChild } = useChildAuth()

  const [feed, setFeed] = useState<StoryFeed | null>(null)
  const [phase, setPhase] = useState<Phase>('prompt')
  const [text, setText] = useState('')
  const [durationMin, setDurationMin] = useState<number>(10)
  const [deadline, setDeadline] = useState<number | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<StorySubmitResult | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const prompt = feed?.prompt ?? ''
  const words = useMemo(() => countWords(text), [text])

  /* --------------------------------- load --------------------------------- */
  const load = useCallback(async (skip?: string) => {
    try {
      const next = await playApi.story(skip)
      setFeed(next)
      setError(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load a prompt.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  /* -------------------------------- clock -------------------------------- */
  useEffect(() => {
    if (phase !== 'writing') return
    const t = window.setInterval(() => setNowMs(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [phase])

  /* Warn before losing a half-written story to a page refresh/close. */
  useEffect(() => {
    if (phase !== 'writing' || !text.trim()) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [phase, text])

  const remainingMs = deadline !== null ? deadline - nowMs : null
  const timeUp = remainingMs !== null && remainingMs <= 0

  /* ------------------------------- actions ------------------------------- */
  const startWriting = () => {
    const now = Date.now()
    setStartedAt(now)
    setDeadline(now + durationMin * 60_000)
    setNowMs(now)
    setPhase('writing')
    setError(null)
    window.setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const shuffle = () => {
    if (phase !== 'prompt') return
    void load(prompt || undefined)
  }

  const submit = async () => {
    if (!prompt || words < MIN_WORDS || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const payload = await playApi.submitStory({
        prompt,
        body: text,
        timeSpentSec: startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0,
      })
      setResult(payload)
      if (child) {
        updateChild({ ...child, xp: payload.child.xp, coins: payload.child.coins, streak: payload.child.streak })
      }
      setPhase('done')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your story.')
    } finally {
      setSubmitting(false)
    }
  }

  const writeAnother = () => {
    const skip = prompt
    setText('')
    setResult(null)
    setError(null)
    setPhase('prompt')
    setDeadline(null)
    setStartedAt(null)
    void load(skip || undefined)
  }

  /* ============================== PROMPT GATE ============================== */
  if (phase === 'prompt') {
    return (
      <PlayShell
        title="Story Studio"
        subtitle="Pick a prompt, set your timer, write your tale"
        stats={[
          { label: '⚡', value: `${child?.xp ?? 0} XP` },
          { label: '🪙', value: `${child?.coins ?? 0}` },
        ]}
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {error && (
            <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
              {error}
            </p>
          )}

          {/* prompt card */}
          <Card className="border-rose-400/30">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-pink-300">
                <BookOpen className="h-4 w-4" aria-hidden />
                Today’s prompt
              </span>
              {feed && (
                <span className="text-xs font-semibold text-subtle">
                  {feed.totalPrompts} prompts in the bank
                </span>
              )}
            </div>

            <p className="mt-4 font-display text-xl font-bold leading-snug text-fg sm:text-2xl">
              {feed ? prompt : 'Loading a prompt…'}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={shuffle} disabled={!feed}>
                <Shuffle className="h-4 w-4" aria-hidden />
                Shuffle prompt
              </Button>
              <span className="text-xs font-semibold text-subtle">
                Not feeling it? Shuffle for another one.
              </span>
            </div>
          </Card>

          {/* duration picker */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-fg">How long will you write?</p>
                <p className="mt-0.5 text-xs text-muted">
                  The timer is just a guide — you can submit any time.
                </p>
              </div>
              <div className="flex gap-2" role="group" aria-label="Writing time">
                {DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMin(m)}
                    aria-pressed={durationMin === m}
                    className={cn(
                      'rounded-xl border px-4 py-2 text-sm font-bold transition-all',
                      durationMin === m
                        ? 'border-rose-400/50 bg-pink-500/15 text-pink-200 shadow-glow-brand'
                        : 'border-line bg-raised text-muted hover:text-fg',
                    )}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Button size="lg" fullWidth onClick={startWriting} disabled={!feed}>
            <PenLine className="h-5 w-5" aria-hidden />
            Start writing
          </Button>

          {/* recent stories */}
          {feed && feed.recent.length > 0 && (
            <Card>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-subtle">
                  Your recent stories
                </h3>
                <span className="text-xs font-semibold text-muted">
                  {feed.stats.stories} written · {feed.stats.words} words total
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {feed.recent.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-line bg-raised px-3.5 py-2.5"
                  >
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-fg" title={s.prompt}>
                      {s.prompt}
                    </p>
                    <span className="shrink-0 text-xs font-bold tabular text-muted">
                      {s.wordCount} words · {formatDate(s.submittedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </PlayShell>
    )
  }

  /* ================================= DONE ================================= */
  if (phase === 'done' && result) {
    const badgeDefs = result.newBadges
      .map((key) => BADGE_BY_KEY.get(key))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))

    return (
      <PlayShell
        title="Story saved!"
        subtitle="Your parent can read it in their Stories page"
        stats={[
          { label: '⚡', value: `${result.child.xp} XP` },
          { label: '🪙', value: `${result.child.coins}` },
        ]}
      >
        <div className="mx-auto max-w-2xl space-y-6">
          <Card className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-400/15 text-mint-300">
              <Check className="h-7 w-7" aria-hidden />
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-fg">What a story!</h2>
            <p className="mt-1 text-sm text-muted">
              “{result.submission.prompt}” — {result.submission.wordCount} words
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Zap className="h-4 w-4 text-gold-300" aria-hidden />+{result.xpEarned} XP
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Sparkles className="h-4 w-4 text-gold-300" aria-hidden />+{result.coinsEarned} coins
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-bold text-fg">
                <Timer className="h-4 w-4 text-sky-300" aria-hidden />
                {formatClock(result.submission.timeSpentSec * 1000)} writing
              </span>
            </div>
          </Card>

          {badgeDefs.length > 0 && (
            <Card className="border-gold-400/40 bg-gold-400/5 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-300">
                New badge unlocked!
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-4">
                {badgeDefs.map((badge) => (
                  <div
                    key={badge.key}
                    className="flex flex-col items-center gap-1.5 rounded-2xl border border-gold-400/40 bg-surface px-6 py-4"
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

          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={writeAnother}>
              <PenLine className="h-4 w-4" aria-hidden />
              Write another
            </Button>
            <Button variant="secondary" to="/play">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to arcade
            </Button>
          </div>
        </div>
      </PlayShell>
    )
  }

  /* =============================== WRITING =============================== */
  const danger = remainingMs !== null && remainingMs < 60_000

  return (
    <PlayShell
      title="Writing…"
      subtitle={durationMin === 1 ? '1 minute on the clock' : `${durationMin} minutes on the clock`}
      stats={[
        { label: '📝', value: `${words} words` },
        { label: '⚡', value: `${child?.xp ?? 0} XP` },
      ]}
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {/* prompt + clock */}
        <Card className="border-rose-400/30">
          <div className="flex items-start justify-between gap-4">
            <p className="font-display text-lg font-bold leading-snug text-fg sm:text-xl">
              {prompt}
            </p>
            <span
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 font-black tabular',
                timeUp
                  ? 'border-gold-400/40 bg-gold-400/10 text-gold-300'
                  : danger
                    ? 'border-danger-500/40 bg-danger-500/10 text-danger-400'
                    : 'border-line bg-raised text-fg',
              )}
              title="Time remaining"
            >
              <Timer className="h-4 w-4" aria-hidden />
              {remainingMs !== null ? formatClock(remainingMs) : '—'}
            </span>
          </div>
          {timeUp && (
            <p className="mt-3 rounded-xl border border-gold-400/30 bg-gold-400/10 px-3 py-2 text-sm font-bold text-gold-300">
              Time’s up — but great writing can’t be rushed. Submit when you’re happy with it!
            </p>
          )}
        </Card>

        {/* editor */}
        <Card>
          <label htmlFor="story-body" className="text-xs font-bold uppercase tracking-widest text-subtle">
            Your story
          </label>
          <textarea
            id="story-body"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            placeholder="Once upon a time…"
            className="mt-2 w-full resize-y rounded-xl border border-line bg-bg px-4 py-3 text-base leading-relaxed text-fg placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span
              className={cn(
                'text-sm font-bold tabular',
                words >= MIN_WORDS ? 'text-mint-300' : 'text-muted',
              )}
              aria-live="polite"
            >
              {words} / {MIN_WORDS} words
              {words >= MIN_WORDS && ' — ready to submit!'}
            </span>
            {words > 0 && words < MIN_WORDS && (
              <span className="text-xs font-semibold text-subtle">
                Keep going — tell us what happens next.
              </span>
            )}
          </div>
        </Card>

        {error && (
          <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button
            size="lg"
            onClick={() => void submit()}
            disabled={words < MIN_WORDS || submitting}
          >
            <Send className="h-5 w-5" aria-hidden />
            {submitting ? 'Saving…' : 'Submit my story'}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setPhase('prompt')
              setDeadline(null)
              setStartedAt(null)
              setError(null)
            }}
            disabled={submitting}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back (keeps my words)
          </Button>
        </div>
      </div>
    </PlayShell>
  )
}
