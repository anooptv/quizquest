import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check, ChevronRight, Flame, LogOut, Sparkles, Timer, X, Zap } from 'lucide-react'
import KidAvatar from '@/components/play/KidAvatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { ApiError, playApi, type PlayAnswerFeedback, type PlayStartPayload } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'
import { cn } from '@/lib/utils'

type Phase = 'gate' | 'playing' | 'feedback' | 'skipped' | 'finishing'

const CHEERS = ['Nice!', 'On fire!', 'Amazing!', 'Boom!', 'Nailed it!', 'Super!']

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`
}

/** SVG countdown ring for the HUD. */
function TimerRing({ pct, label, danger }: { pct: number; label: string; danger: boolean }) {
  const r = 17
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-11 w-11" title={label}>
      <svg viewBox="0 0 40 40" className="h-11 w-11 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-line" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, pct)))}
          className={cn('transition-[stroke-dashoffset] duration-200 ease-linear', danger ? 'stroke-danger-500' : 'stroke-mint-400')}
        />
      </svg>
      <span
        className={cn(
          'absolute inset-0 flex items-center justify-center text-[11px] font-black tabular',
          danger ? 'text-danger-400' : 'text-fg',
        )}
      >
        {label}
      </span>
    </div>
  )
}

/**
 * `/play/quiz/:id` — full-screen game HUD (DESIGN §2.3):
 * START gate → question card + 2×N tap tiles (keys 1–8), timer ring,
 * progress worm, streak/combo flame, live XP — then finish → results.
 */
export default function QuizGamePage() {
  const { id: idParam } = useParams<{ id: string }>()
  const quizId = Number(idParam)
  const navigate = useNavigate()
  const { child, updateChild } = useChildAuth()

  const [phase, setPhase] = useState<Phase>('gate')
  const [start, setStart] = useState<PlayStartPayload | null>(null)
  const [gateInfo, setGateInfo] = useState<{
    title: string
    questionCount: number
    timeLimitSec: number
    passPercent: number
  } | null>(null)
  const [qIndex, setQIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<PlayAnswerFeedback | null>(null)
  /** Per-question outcome history for the progress worm (true = correct). */
  const [history, setHistory] = useState<(boolean | null)[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [xp, setXp] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [cheer, setCheer] = useState<string | null>(null)

  // Clocks: client "now" (interval tick) + server drift captured at start.
  const [nowMs, setNowMs] = useState(() => Date.now())
  const clientStartRef = useRef(0)
  const qDeadlineRef = useRef<number | null>(null)
  const questionStartRef = useRef(0)
  const advanceTimerRef = useRef<number | null>(null)
  /** Guards: the 200ms clock tick can re-enter finish/skip before re-render. */
  const finishingRef = useRef(false)
  const skipScheduledRef = useRef(false)

  const questions = start?.questions ?? []
  const current = questions[qIndex]
  const isLast = qIndex >= questions.length - 1

  const timed = (start?.quiz.timeLimitSec ?? 0) > 0
  const practice = !timed

  /* ------------------------------ clock tick ------------------------------ */
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 200)
    return () => window.clearInterval(t)
  }, [])

  /* --------------------------- overall deadline --------------------------- */
  const overallLeftMs = useMemo(() => {
    if (!start || !timed) return null
    const startedAtMs = Date.parse(`${start.startedAt.replace(' ', 'T')}Z`)
    if (Number.isNaN(startedAtMs)) return null
    const serverNow = start.serverNow + (nowMs - clientStartRef.current)
    return startedAtMs + start.quiz.timeLimitSec * 1000 - serverNow
  }, [start, timed, nowMs])

  /* ------------------------ per-question countdown ------------------------ */
  const questionLeftMs = useMemo(() => {
    if (!current?.timeSec || qDeadlineRef.current === null) return null
    return qDeadlineRef.current - nowMs
  }, [current, nowMs])

  const ringLeft = timed ? overallLeftMs : questionLeftMs
  const ringPct =
    ringLeft === null
      ? 1
      : timed && overallLeftMs !== null && start
        ? ringLeft / (start.quiz.timeLimitSec * 1000)
        : current?.timeSec
          ? ringLeft / (current.timeSec * 1000)
          : 1

  /* -------------------------------- start -------------------------------- */
  // The START gate shows real quiz info before the attempt exists.
  useEffect(() => {
    let cancelled = false
    void playApi
      .games()
      .then((lib) => {
        if (cancelled) return
        const game = lib.games.find((g) => g.id === quizId)
        if (game) {
          setGateInfo({
            title: game.title,
            questionCount: game.questionCount,
            timeLimitSec: game.timeLimitSec,
            passPercent: game.passPercent,
          })
        }
      })
      .catch(() => {
        /* gate still works — begin() reports real errors */
      })
    return () => {
      cancelled = true
    }
  }, [quizId])

  const begin = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const payload = await playApi.start(quizId)
      clientStartRef.current = Date.now()
      finishingRef.current = false
      skipScheduledRef.current = false
      setStart(payload)
      setQIndex(0)
      setPicked(null)
      setFeedback(null)
      setHistory([])
      setXp(0)
      setCombo(0)
      setBestCombo(0)
      questionStartRef.current = Date.now()
      qDeadlineRef.current = payload.questions[0]?.timeSec
        ? Date.now() + payload.questions[0].timeSec * 1000
        : null
      setPhase('playing')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the game.')
    } finally {
      setBusy(false)
    }
  }, [quizId])

  /* ------------------------------- finish -------------------------------- */
  const finish = useCallback(
    async (timedOut: boolean) => {
      if (!start || finishingRef.current) return
      finishingRef.current = true
      setPhase('finishing')
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current)
      try {
        const payload = await playApi.finish(start.attemptId, timedOut)
        if (child) {
          updateChild({
            ...child,
            xp: payload.child.xp,
            coins: payload.child.coins,
            streak: payload.child.streak,
          })
        }
        navigate(`/play/results/${start.attemptId}`, {
          replace: true,
          state: {
            newBadges: payload.result.newBadges,
            result: payload.result,
            quizId: start.quiz.id,
          },
        })
      } catch (err) {
        finishingRef.current = false
        setError(err instanceof ApiError ? err.message : 'Could not save your score.')
        setPhase('playing')
      }
    },
    [start, child, updateChild, navigate],
  )

  /* --------------------------- timer auto-actions -------------------------- */
  useEffect(() => {
    if (phase !== 'playing') return

    // Overall deadline hit → auto-submit as timed out (once).
    if (timed && overallLeftMs !== null && overallLeftMs <= 0 && !finishingRef.current) {
      void finish(true)
      return
    }

    // Per-question countdown hit → "Time's up!" then move on (unanswered = wrong).
    if (!timed && questionLeftMs !== null && questionLeftMs <= 0 && !skipScheduledRef.current) {
      skipScheduledRef.current = true
      setPhase('skipped')
      setCheer("Time's up!")
      setHistory((h) => [...h, null])
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null
        goToNextRef.current()
      }, 1200)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, overallLeftMs, questionLeftMs, timed])

  /* -------------------------------- answer ------------------------------- */
  const answer = useCallback(
    async (choiceIndex: number) => {
      if (!start || !current || phase !== 'playing' || picked !== null) return
      setPicked(choiceIndex)
      setBusy(true)
      try {
        const fb = await playApi.answer(start.attemptId, {
          questionId: current.id,
          choiceIndex,
          ms: Date.now() - questionStartRef.current,
        })
        if (fb.expired) {
          void finish(true)
          return
        }
        setFeedback(fb)
        setPhase('feedback')
        setHistory((h) => [...h, fb.correct === true])
        if (fb.correct) {
          setXp((v) => v + (fb.earnedPoints ?? 0))
          setCombo((c) => {
            const next = c + 1
            setBestCombo((b) => Math.max(b, next))
            return next
          })
          setCheer(CHEERS[Math.floor(Math.random() * CHEERS.length)])
        } else {
          setCombo(0)
          setCheer('Almost!')
        }

        // Timed mode auto-advances; practice mode pauses for the kid.
        if (timed) {
          advanceTimerRef.current = window.setTimeout(() => {
            advanceTimerRef.current = null
            goToNextRef.current()
          }, 1600)
        }
      } catch (err) {
        setPicked(null)
        setPhase('playing')
        setError(err instanceof ApiError ? err.message : 'Couldn’t save that answer.')
      } finally {
        setBusy(false)
      }
    },
    [start, current, phase, picked, timed],
  )

  const goToNext = useCallback(() => {
    if (!start) return
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current)
      advanceTimerRef.current = null
    }
    skipScheduledRef.current = false
    setFeedback(null)
    setPicked(null)
    setCheer(null)
    if (isLast) {
      void finish(false)
      return
    }
    const nextIndex = qIndex + 1
    const nextQ = start.questions[nextIndex]
    setQIndex(nextIndex)
    questionStartRef.current = Date.now()
    qDeadlineRef.current = nextQ?.timeSec ? Date.now() + nextQ.timeSec * 1000 : null
    setPhase('playing')
  }, [start, qIndex, isLast, finish])

  // Always-current handle so async callbacks (timers, awaits) never call a
  // stale closure with an old question index.
  const goToNextRef = useRef<() => void>(() => {})
  goToNextRef.current = goToNext

  /* ------------------------------ keyboard ------------------------------- */
  useEffect(() => {
    if (phase !== 'playing' || !current) return
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= current.choices.length) {
        e.preventDefault()
        void answer(n - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, current, answer])

  /* ------------------------------ cleanup -------------------------------- */
  useEffect(
    () => () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current)
    },
    [],
  )

  const exit = () => navigate('/play', { replace: true })

  /* ================================ GATE ================================ */
  if (phase === 'gate' || !start) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
        <div className="w-full max-w-lg space-y-6 text-center">
          <KidAvatar config={child?.avatarConfig} emoji={child?.avatar} size={96} bob className="mx-auto" />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-subtle">Get ready</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-fg">
              {start?.quiz.title ?? gateInfo?.title ?? 'Loading game…'}
            </h1>
          </div>

          <Card className="space-y-3 text-left">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-muted">Questions</span>
              <span className="font-bold text-fg">
                {start ? questions.length : (gateInfo?.questionCount ?? '—')}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-muted">Time</span>
              <span className="font-bold text-fg">
                {start
                  ? timed
                    ? `${start.quiz.timeLimitSec}s total`
                    : 'Practice — go at your pace'
                  : gateInfo
                    ? gateInfo.timeLimitSec > 0
                      ? `${gateInfo.timeLimitSec}s total`
                      : 'Practice — go at your pace'
                    : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-muted">Pass mark</span>
              <span className="font-bold text-fg">
                {start?.quiz.passPercent ?? gateInfo?.passPercent ?? '—'}%
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-muted">Best combo</span>
              <span className="font-bold text-fg">{bestCombo > 0 ? `×${bestCombo}` : '—'}</span>
            </div>
          </Card>

          {error && (
            <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3">
            <Button size="lg" fullWidth onClick={() => void begin()} disabled={busy}>
              <Sparkles className="h-5 w-5" aria-hidden />
              {busy ? 'Starting…' : start ? 'START' : 'Loading…'}
            </Button>
            <Button variant="ghost" onClick={exit}>
              <X className="h-4 w-4" aria-hidden />
              Back to arcade
            </Button>
          </div>
        </div>
      </div>
    )
  }

  /* =============================== FINISHING =============================== */
  if (phase === 'finishing') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg" role="status">
        <span className="h-12 w-12 animate-spin rounded-full border-[3px] border-brand-500 border-t-transparent" />
        <p className="mt-4 font-display text-lg font-semibold text-fg">Tallying your score…</p>
      </div>
    )
  }

  /* ================================ GAME ================================= */
  const wrongPicked = phase === 'feedback' && feedback && !feedback.correct ? picked : null
  const revealIdx =
    phase === 'feedback' && feedback?.correct === false ? (feedback.correctChoiceIndex ?? null) : null
  const showCorrect = phase === 'feedback' && feedback?.correct === true

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      {/* --------------------------------- HUD --------------------------------- */}
      <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={exit}
            aria-label="Exit game"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:text-fg"
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-fg">{start.quiz.title}</p>
            {/* progress worm */}
            <div className="mt-1 flex gap-1" aria-label={`Question ${qIndex + 1} of ${questions.length}`}>
              {questions.map((q, i) => {
                let cls = 'bg-line'
                if (i < qIndex) cls = history[i] === true ? 'bg-mint-400' : 'bg-danger-500'
                else if (i === qIndex) {
                  if (phase === 'feedback' && feedback) cls = feedback.correct ? 'bg-mint-400' : 'bg-danger-500'
                  else if (phase === 'skipped') cls = 'bg-danger-500'
                  else cls = 'bg-brand-500'
                }
                return <span key={q.id} className={cn('h-1.5 flex-1 rounded-full transition-colors', cls)} />
              })}
            </div>
          </div>

          <span className="hidden text-sm font-black tabular text-muted sm:block">
            Q {qIndex + 1}/{questions.length}
          </span>

          {ringLeft !== null && (
            <TimerRing
              pct={ringPct}
              label={formatClock(ringLeft)}
              danger={ringLeft < (timed ? 10_000 : 5_000)}
            />
          )}
          {ringLeft === null && (
            <span className="flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1.5 text-xs font-bold text-sky-300">
              <Timer className="h-3.5 w-3.5" aria-hidden />
              Practice
            </span>
          )}

          <span
            className={cn(
              'flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-black',
              combo >= 2
                ? 'border-orange-400/40 bg-orange-400/10 text-orange-300'
                : 'border-line bg-raised text-muted',
            )}
            title="Answer streak"
          >
            <Flame className="h-4 w-4" aria-hidden />×{combo}
          </span>

          <span className="flex items-center gap-1 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1.5 text-sm font-black tabular text-gold-300">
            <Zap className="h-4 w-4" aria-hidden />
            {xp}
          </span>
        </div>
      </header>

      {/* ------------------------------- QUESTION ------------------------------ */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:py-10">
        <div className="relative">
          {cheer && (
            <span
              key={cheer + qIndex}
              className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 animate-[float-up_1.4s_ease-out_forwards] font-display text-2xl font-black text-gold-300 drop-shadow"
              aria-live="polite"
            >
              {cheer}
              {feedback?.correct && feedback.earnedPoints ? ` +${feedback.earnedPoints} XP` : ''}
            </span>
          )}

          <Card className="p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-widest text-subtle">
              Question {qIndex + 1} of {questions.length}
              {current.points > 0 && ` · ${current.points} pts`}
            </p>
            <h2 className="mt-2 font-display text-xl font-bold leading-snug text-fg sm:text-2xl">
              {current.question}
            </h2>
          </Card>

          {/* answer tiles */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {current.choices.map((choice, i) => {
              const isPicked = picked === i
              const isReveal = revealIdx === i
              const state = showCorrect && isPicked
                ? 'correct'
                : isReveal
                  ? 'reveal'
                  : wrongPicked === i
                    ? 'wrong'
                    : 'idle'
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => void answer(i)}
                  disabled={phase !== 'playing' || picked !== null || busy}
                  aria-label={`Answer ${i + 1}: ${choice}`}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border-2 p-4 text-left text-base font-semibold transition-all duration-150 sm:p-5 sm:text-lg',
                    'disabled:cursor-default',
                    state === 'idle' &&
                      'border-line bg-raised text-fg hover:-translate-y-0.5 hover:border-brand-500/50 hover:shadow-glow-brand',
                    state === 'correct' &&
                      'animate-[tile-shake_0.4s_ease-in-out] border-mint-400 bg-mint-400/15 text-fg shadow-[0_0_0_4px_rgba(62,207,142,0.18)]',
                    state === 'reveal' &&
                      'border-mint-400 bg-mint-400/10 text-fg',
                    state === 'wrong' &&
                      'animate-[tile-shake_0.4s_ease-in-out] border-danger-500 bg-danger-500/15 text-fg',
                    (state === 'reveal' || state === 'wrong') && 'opacity-100',
                    phase === 'playing' && picked === null && state === 'idle' && 'opacity-100',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-black',
                      state === 'correct' || state === 'reveal'
                        ? 'bg-mint-500 text-white'
                        : state === 'wrong'
                          ? 'bg-danger-500 text-white'
                          : 'bg-brand-500/15 text-brand-300',
                    )}
                    aria-hidden
                  >
                    {state === 'correct' || state === 'reveal' ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      LETTERS[i]
                    )}
                  </span>
                  <span className="flex-1">{choice}</span>
                  {state === 'idle' && current.choices.length <= 8 && (
                    <span className="hidden rounded-lg border border-line px-2 py-0.5 text-xs font-bold text-subtle sm:block">
                      {i + 1}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* feedback footer */}
          <div className="mt-5 min-h-[3.5rem]" aria-live="polite">
            {phase === 'feedback' && feedback && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p
                  className={cn(
                    'font-display text-lg font-bold',
                    feedback.correct ? 'text-mint-300' : 'text-danger-400',
                  )}
                >
                  {feedback.correct ? 'Correct!' : 'Not quite — the green one was right.'}
                  {!feedback.correct && revealIdx !== null && (
                    <span className="ml-2 text-sm font-semibold text-muted">
                      {current.choices[revealIdx]}
                    </span>
                  )}
                </p>
                {practice && (
                  <Button onClick={goToNext}>
                    {isLast ? 'See results' : 'Next question'}
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Button>
                )}
                {timed && (
                  <span className="text-sm font-semibold text-subtle">
                    {isLast ? 'Finishing…' : 'Next question coming up…'}
                  </span>
                )}
              </div>
            )}
            {phase === 'skipped' && (
              <p className="font-display text-lg font-bold text-gold-300">Time’s up! Moving on…</p>
            )}
            {error && (
              <p className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* practice pause hint between questions */}
          {practice && phase === 'playing' && (
            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-subtle">
              <Timer className="h-3.5 w-3.5" aria-hidden />
              Practice mode — no timer. Press 1–{Math.min(8, current.choices.length)} or tap an answer.
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
