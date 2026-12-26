import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  FileUp,
  FileText,
  Puzzle,
  Plus,
  Settings,
  Timer,
  TrendingUp,
  User,
  Users,
  Sparkles,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Badge, { type BadgeTone } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { cn } from '@/lib/utils'
import {
  ApiError,
  quizzesApi,
  themesApi,
  type QuizListItem,
  type QuizStatus,
  type QuizTheme,
} from '@/lib/api'
import { useAuth } from '@/lib/auth'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, to: '/parent' },
  { label: 'My learners', icon: Users, to: '/parent/children' },
  { label: 'Quizzes', icon: Puzzle, active: true, to: '/parent/quizzes' },
  { label: 'Stories', icon: BookOpen, to: '/parent/stories' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

const STATUS_TONES: Record<QuizStatus, BadgeTone> = {
  draft: 'neutral',
  published: 'mint',
  archived: 'gold',
}

/** Map a seed tone onto an accent style for theme cards. */
const TONE_ACCENTS: Record<string, { ring: string; chip: string }> = {
  brand: { ring: 'border-brand-500/40', chip: 'bg-brand-500/15 text-brand-300 border-brand-500/30' },
  sky: { ring: 'border-sky-400/40', chip: 'bg-sky-400/15 text-sky-300 border-sky-400/30' },
  gold: { ring: 'border-gold-400/40', chip: 'bg-gold-400/15 text-gold-300 border-gold-400/30' },
  mint: { ring: 'border-mint-400/40', chip: 'bg-mint-400/15 text-mint-300 border-mint-400/30' },
  rose: { ring: 'border-pink-400/40', chip: 'bg-pink-400/15 text-pink-300 border-pink-400/30' },
  green: { ring: 'border-mint-400/40', chip: 'bg-mint-400/15 text-mint-300 border-mint-400/30' },
}

const defaultAccent = TONE_ACCENTS.brand

/** Theme keys are fixed by the seed — mirror their tones for list cards. */
const TONE_BY_KEY: Record<string, string> = {
  maths: 'brand',
  geography: 'sky',
  aptitude: 'gold',
  problemsolving: 'mint',
  puzzles: 'rose',
  sports: 'green',
  basketball: 'gold',
  story: 'rose',
}

type Source = 'template' | 'blank' | 'csv'

interface NewQuizForm {
  title: string
  description: string
  /** Minutes in the UI; 0 = untimed. */
  timeLimitMin: number
  passPercent: number
  shuffleQuestions: boolean
  shuffleChoices: boolean
  allowRetake: boolean
}

const emptyForm: NewQuizForm = {
  title: '',
  description: '',
  timeLimitMin: 0,
  passPercent: 60,
  shuffleQuestions: false,
  shuffleChoices: false,
  allowRetake: true,
}

function formatUpdated(iso: string): string {
  const parsed = new Date(`${iso.replace(' ', 'T')}Z`)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function QuizzesPage() {
  const { user, impersonating } = useAuth()
  const navigate = useNavigate()

  const [quizzes, setQuizzes] = useState<QuizListItem[]>([])
  const [themes, setThemes] = useState<QuizTheme[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)

  // New-quiz wizard
  const [showWizard, setShowWizard] = useState(false)
  const [source, setSource] = useState<Source | null>(null)
  const [pickedTheme, setPickedTheme] = useState<QuizTheme | null>(null)
  const [form, setForm] = useState<NewQuizForm>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const [lib, themeData] = await Promise.all([quizzesApi.list(), themesApi.list()])
      setQuizzes(lib.quizzes)
      setThemes(themeData.themes)
      setPageError(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not load your quizzes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openWizard = () => {
    setShowWizard(true)
    setSource(null)
    setPickedTheme(null)
    setForm(emptyForm)
    setFormError(null)
    setConfirmDeleteId(null)
  }

  const closeWizard = () => {
    setShowWizard(false)
    setSource(null)
    setPickedTheme(null)
    setFormError(null)
  }

  const pickTheme = (theme: QuizTheme) => {
    setPickedTheme(theme)
    setSource('template')
    setForm((f) => ({ ...f, title: f.title || theme.name }))
  }

  const submitCreate = async (e: FormEvent) => {
    e.preventDefault()
    const title = form.title.trim()
    if (!title) {
      setFormError('Give the quiz a title.')
      return
    }
    if (source === 'template' && !pickedTheme) {
      setFormError('Pick a theme first.')
      return
    }
    setBusy(true)
    setFormError(null)
    try {
      const { quiz } = await quizzesApi.create({
        source: source === 'template' ? 'template' : 'blank',
        themeKey: pickedTheme?.key,
        title,
        description: form.description.trim(),
        timeLimitSec: Math.round(form.timeLimitMin * 60),
        shuffleQuestions: form.shuffleQuestions,
        shuffleChoices: form.shuffleChoices,
        passPercent: form.passPercent,
        allowRetake: form.allowRetake,
      })
      navigate(`/parent/quizzes/${quiz.id}`, { state: source === 'csv' ? { openImport: true } : undefined })
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not create the quiz.')
    } finally {
      setBusy(false)
    }
  }

  const onDelete = async (quiz: QuizListItem) => {
    if (confirmDeleteId !== quiz.id) {
      setConfirmDeleteId(quiz.id)
      return
    }
    try {
      await quizzesApi.remove(quiz.id)
      setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id))
      setConfirmDeleteId(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not delete the quiz.')
    }
  }

  const wizardOpen = showWizard && !source
  const settingsOpen = showWizard && source !== null

  return (
    <DashboardShell
      items={navItems}
      title="Quiz library"
      subtitle="Build quizzes from theme templates, a blank page or your own CSV"
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="space-y-6">
        {pageError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {pageError}
          </Notice>
        )}

        {/* Header + new quiz */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-fg">
              {loading ? 'Loading…' : `${quizzes.length} ${quizzes.length === 1 ? 'quiz' : 'quizzes'}`}
            </h2>
            <p className="text-sm text-muted">
              Draft it, assign it to a learner, then they play it in the arcade.
            </p>
          </div>
          {!settingsOpen && (
            <Button onClick={showWizard ? closeWizard : openWizard}>
              {showWizard ? (
                <>
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  Back to library
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden />
                  New quiz
                </>
              )}
            </Button>
          )}
        </div>

        {/* ------------------------------ Source picker ------------------------------ */}
        {wizardOpen && (
          <Card className="border-brand-500/30">
            <h3 className="font-display text-lg font-semibold text-fg">Start a new quiz</h3>
            <p className="mt-0.5 text-sm text-muted">Pick a ready-made theme, start empty or bring a CSV.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {themes
                .filter((theme) => theme.playable !== false)
                .map((theme) => {
                const accent = TONE_ACCENTS[theme.tone] ?? defaultAccent
                return (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => pickTheme(theme)}
                    className={cn(
                      'group rounded-2xl border bg-raised p-5 text-left transition-all duration-200 ease-out-expo',
                      'hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgb(124_92_255/0.45)]',
                      accent.ring,
                    )}
                  >
                    <span className="text-3xl" aria-hidden>
                      {theme.icon}
                    </span>
                    <p className="mt-3 font-display text-base font-semibold text-fg">{theme.name}</p>
                    <p className="mt-0.5 text-sm text-muted">{theme.tagline}</p>
                    <span
                      className={cn(
                        'mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide',
                        accent.chip,
                      )}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden />
                      {theme.questions.length} questions
                    </span>
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => {
                  setSource('blank')
                  setPickedTheme(null)
                }}
                className="rounded-2xl border-2 border-dashed border-line bg-raised/50 p-5 text-left transition-all duration-200 ease-out-expo hover:-translate-y-1 hover:border-brand-500/50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-brand-300">
                  <FileText className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 font-display text-base font-semibold text-fg">Blank quiz</p>
                <p className="mt-0.5 text-sm text-muted">Write every question yourself in the editor.</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSource('csv')
                  setPickedTheme(null)
                }}
                className="rounded-2xl border-2 border-dashed border-line bg-raised/50 p-5 text-left transition-all duration-200 ease-out-expo hover:-translate-y-1 hover:border-brand-500/50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-gold-300">
                  <FileUp className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 font-display text-base font-semibold text-fg">Import CSV</p>
                <p className="mt-0.5 text-sm text-muted">Upload your own question list — validated before import.</p>
              </button>
            </div>
          </Card>
        )}

        {/* ------------------------------ Settings step ------------------------------ */}
        {settingsOpen && (
          <Card className="border-brand-500/30">
            <div className="flex items-center gap-3">
              {source === 'template' && pickedTheme && (
                <span className="text-3xl" aria-hidden>
                  {pickedTheme.icon}
                </span>
              )}
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">
                  {source === 'template'
                    ? `New ${pickedTheme?.name ?? ''} quiz`
                    : source === 'csv'
                      ? 'New quiz from CSV'
                      : 'New blank quiz'}
                </h3>
                <p className="mt-0.5 text-sm text-muted">
                  {source === 'template'
                    ? `${pickedTheme?.questions.length ?? 0} template questions land in the editor — edit anything.`
                    : source === 'csv'
                      ? 'Create the quiz now, then drop your CSV into the import panel.'
                      : 'Set the rules now — add questions in the editor next.'}
                </p>
              </div>
            </div>

            <form onSubmit={submitCreate} noValidate className="mt-5 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label="Quiz title"
                  placeholder={source === 'template' ? pickedTheme?.name ?? 'Maths quiz' : 'e.g. Times tables blast'}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <TextField
                  label="Short description (optional)"
                  placeholder="What will your learner practise?"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
                <TextField
                  label="Time limit (minutes, 0 = untimed)"
                  type="number"
                  min={0}
                  max={120}
                  hint="Untimed = practice mode with start/stop between questions."
                  value={form.timeLimitMin}
                  onChange={(e) => setForm((f) => ({ ...f, timeLimitMin: Math.max(0, Number(e.target.value) || 0) }))}
                />
                <TextField
                  label="Pass mark (%)"
                  type="number"
                  min={0}
                  max={100}
                  hint="Shown as stars on the results screen."
                  value={form.passPercent}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      passPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    }))
                  }
                />
              </div>

              <div className="flex flex-wrap gap-3">
                {(
                  [
                    ['shuffleQuestions', 'Shuffle questions'],
                    ['shuffleChoices', 'Shuffle answers'],
                    ['allowRetake', 'Allow retakes'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
                      form[key]
                        ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                        : 'border-line bg-raised text-muted hover:border-brand-500/30',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                      className="h-4 w-4 accent-brand-500"
                    />
                    {label}
                  </label>
                ))}
              </div>

              {formError && (
                <p className="text-sm font-medium text-danger-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={busy}>
                  {busy ? 'Creating…' : 'Create quiz'}
                </Button>
                <Button variant="ghost" onClick={closeWizard}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* ------------------------------ Library ------------------------------ */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading quizzes">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-line bg-raised" />
            ))}
          </div>
        ) : quizzes.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="text-4xl" aria-hidden>
              🧩
            </span>
            <div>
              <h3 className="font-display text-lg font-semibold text-fg">No quizzes yet</h3>
              <p className="mx-auto max-w-sm text-sm text-muted">
                Start from a theme template, a blank page or your own CSV — you can change everything later.
              </p>
            </div>
            <Button onClick={openWizard}>
              <Plus className="h-4 w-4" aria-hidden />
              New quiz
            </Button>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {quizzes.map((quiz) => (
              <Card key={quiz.id} className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-2xl',
                      quiz.theme_key
                        ? (TONE_ACCENTS[TONE_BY_KEY[quiz.theme_key] ?? 'brand'] ?? defaultAccent).ring
                        : 'border-line bg-raised',
                    )}
                    aria-hidden
                  >
                    {quiz.theme_icon ?? '📝'}
                  </span>
                  <Badge tone={STATUS_TONES[quiz.status]}>{quiz.status}</Badge>
                </div>

                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold text-fg">{quiz.title}</p>
                  {quiz.description && (
                    <p className="mt-0.5 line-clamp-2 text-sm text-muted">{quiz.description}</p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-semibold text-muted">
                    <span className="rounded-lg border border-line bg-raised px-2 py-1">
                      {quiz.question_count} {quiz.question_count === 1 ? 'question' : 'questions'}
                    </span>
                    <span className="rounded-lg border border-line bg-raised px-2 py-1">
                      {quiz.assigned_count} assigned
                    </span>
                    <span className="rounded-lg border border-line bg-raised px-2 py-1">
                      {quiz.time_limit_sec > 0 ? `${Math.round(quiz.time_limit_sec / 60)} min` : 'Untimed'}
                    </span>
                    <span className="rounded-lg border border-line bg-raised px-2 py-1">
                      Pass {quiz.pass_percent}%
                    </span>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <Button size="sm" to={`/parent/quizzes/${quiz.id}`}>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden />
                    Open editor
                  </Button>
                  <span className="ml-auto text-[11px] font-medium text-subtle">
                    {formatUpdated(quiz.updated_at)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void onDelete(quiz)}
                    className={cn(
                      confirmDeleteId === quiz.id && 'text-danger-400 hover:text-danger-300',
                    )}
                  >
                    {confirmDeleteId === quiz.id ? 'Confirm?' : 'Delete'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && quizzes.length > 0 && !showWizard && (
          <Notice tone="info">
            <strong className="font-bold">Tip:</strong> open a quiz to edit questions, import a CSV, assign
            learners and read the marks report — all in one place.
          </Notice>
        )}
      </div>
    </DashboardShell>
  )
}
