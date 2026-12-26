import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  FileUp,
  Plus,
  Puzzle,
  Save,
  Settings,
  Timer,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar, { asAvatarTone } from '@/components/ui/Avatar'
import Badge, { type BadgeTone } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { cn } from '@/lib/utils'
import {
  ApiError,
  childrenApi,
  quizzesApi,
  type Child,
  type QuizAttemptsPayload,
  type QuizCsvResult,
  type QuizEditorPayload,
  type QuizQuestion,
  type QuizStatus,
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

type Tab = 'questions' | 'settings' | 'assign' | 'marks'

const TABS: { id: Tab; label: string }[] = [
  { id: 'questions', label: 'Questions' },
  { id: 'settings', label: 'Settings' },
  { id: 'assign', label: 'Assign' },
  { id: 'marks', label: 'Marks' },
]

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

const SAMPLE_CSV = `question,option_a,option_b,option_c,option_d,answer,points,time_sec
"What is 7 x 8?",54,56,58,60,B,10,
"Which planet is known as the Red Planet?","Venus","Mars","Jupiter","Saturn",B,10,20`

const emptyQuestion = (): QuizQuestion => ({
  question: '',
  choices: ['', '', '', ''],
  answerIndex: 0,
  points: 10,
  timeSec: null,
})

function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const parsed = new Date(`${iso.replace(' ', 'T')}Z`)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDuration(sec: number | null): string {
  if (sec == null) return '—'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

/** 1–3 stars from the pass percentage (results screen rules). */
function starsFor(percent: number, passPercent: number): number {
  if (percent >= 90) return 3
  if (percent >= passPercent) return 2
  if (percent >= Math.max(1, passPercent - 20)) return 1
  return 0
}

export default function QuizEditorPage() {
  const { id: idParam } = useParams<{ id: string }>()
  const quizId = Number(idParam)
  const location = useLocation()
  const { user, impersonating } = useAuth()

  const [payload, setPayload] = useState<QuizEditorPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>('questions')

  /* ------------------------------- questions ------------------------------- */
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveOk, setSaveOk] = useState(false)

  /* -------------------------------- settings ------------------------------- */
  const [settings, setSettings] = useState({
    title: '',
    description: '',
    timeLimitMin: 0,
    passPercent: 60,
    shuffleQuestions: false,
    shuffleChoices: false,
    allowRetake: true,
    status: 'draft' as QuizStatus,
  })
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  /* --------------------------------- assign -------------------------------- */
  const [children, setChildren] = useState<Child[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [assignBusy, setAssignBusy] = useState(false)
  const [assignMsg, setAssignMsg] = useState<string | null>(null)
  const [assignError, setAssignError] = useState<string | null>(null)

  /* --------------------------------- marks --------------------------------- */
  const [attempts, setAttempts] = useState<QuizAttemptsPayload | null>(null)
  const [marksLoading, setMarksLoading] = useState(false)
  const [marksError, setMarksError] = useState<string | null>(null)

  /* --------------------------------- import -------------------------------- */
  const [importOpen, setImportOpen] = useState(false)
  const [csvText, setCsvText] = useState('')
  const [preview, setPreview] = useState<QuizCsvResult | null>(null)
  const [importBusy, setImportBusy] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [importDone, setImportDone] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  /* ---------------------------------- load --------------------------------- */
  const applyPayload = useCallback((data: QuizEditorPayload) => {
    setPayload(data)
    setQuestions(data.questions)
    setDirty(false)
    setSettings({
      title: data.quiz.title,
      description: data.quiz.description,
      timeLimitMin: Math.round(data.quiz.timeLimitSec / 60),
      passPercent: data.quiz.passPercent,
      shuffleQuestions: data.quiz.shuffleQuestions,
      shuffleChoices: data.quiz.shuffleChoices,
      allowRetake: data.quiz.allowRetake,
      status: data.quiz.status,
    })
    setSelected(new Set(data.assignments))
  }, [])

  const load = useCallback(async () => {
    if (!Number.isInteger(quizId) || quizId <= 0) {
      setPageError('Invalid quiz id.')
      setLoading(false)
      return
    }
    try {
      const [data, kids] = await Promise.all([quizzesApi.get(quizId), childrenApi.list()])
      applyPayload(data)
      setChildren(kids.children)
      setPageError(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not load the quiz.')
    } finally {
      setLoading(false)
    }
  }, [quizId, applyPayload])

  useEffect(() => {
    void load()
  }, [load])

  // Deep-link from the wizard: open the CSV import immediately.
  useEffect(() => {
    if ((location.state as { openImport?: boolean } | null)?.openImport) setImportOpen(true)
  }, [location.state])

  const loadMarks = useCallback(async () => {
    setMarksLoading(true)
    try {
      setAttempts(await quizzesApi.attempts(quizId))
      setMarksError(null)
    } catch (err) {
      setMarksError(err instanceof ApiError ? err.message : 'Could not load marks.')
    } finally {
      setMarksLoading(false)
    }
  }, [quizId])

  useEffect(() => {
    if (tab === 'marks' && !attempts && !marksLoading) void loadMarks()
  }, [tab, attempts, marksLoading, loadMarks])

  /* ------------------------------ questions ops ----------------------------- */

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)))
    setDirty(true)
    setSaveOk(false)
  }

  const moveQuestion = (index: number, dir: -1 | 1) => {
    setQuestions((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
    setDirty(true)
    setSaveOk(false)
  }

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index))
    setDirty(true)
    setSaveOk(false)
  }

  const addQuestion = () => {
    setQuestions((prev) => [...prev, emptyQuestion()])
    setDirty(true)
    setSaveOk(false)
  }

  const validateLocal = (): string | null => {
    if (questions.length === 0) return 'Add at least one question before saving.'
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      const label = `Question ${i + 1}:`
      if (!q.question.trim()) return `${label} question text is empty.`
      const filled = q.choices.filter((c) => c.trim())
      if (filled.length < 2) return `${label} needs at least 2 answer choices.`
      if (q.choices.some((c) => !c.trim())) return `${label} has an empty answer choice — fill it or remove it.`
      if (!q.choices[q.answerIndex]?.trim()) return `${label} correct answer must point at a filled choice.`
      if (q.points < 1 || q.points > 100) return `${label} points must be 1–100.`
    }
    return null
  }

  const saveQuestions = async () => {
    const problem = validateLocal()
    if (problem) {
      setSaveError(problem)
      return
    }
    setSaving(true)
    setSaveError(null)
    setSaveOk(false)
    try {
      await quizzesApi.saveQuestions(
        quizId,
        questions.map((q, i) => ({
          ...q,
          question: q.question.trim(),
          choices: q.choices.map((c) => c.trim()),
          position: i + 1,
        })),
      )
      // Re-fetch so ids/positions line up with the server.
      const fresh = await quizzesApi.get(quizId)
      applyPayload(fresh)
      setSaveOk(true)
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save the questions.')
    } finally {
      setSaving(false)
    }
  }

  /* ------------------------------- csv import ------------------------------ */

  const resetImport = () => {
    setPreview(null)
    setImportError(null)
    setImportDone(null)
  }

  const closeImport = () => {
    setImportOpen(false)
    setCsvText('')
    resetImport()
  }

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    resetImport()
    setCsvText(await file.text())
  }

  const runPreview = async () => {
    if (!csvText.trim()) {
      setImportError('Paste or choose a CSV file first.')
      return
    }
    setImportBusy(true)
    setImportError(null)
    try {
      setPreview(await quizzesApi.importCsv(quizId, csvText, true))
    } catch (err) {
      setPreview(null)
      setImportError(err instanceof ApiError ? err.message : 'Could not parse the CSV.')
    } finally {
      setImportBusy(false)
    }
  }

  const commitImport = async () => {
    setImportBusy(true)
    setImportError(null)
    try {
      const result = await quizzesApi.importCsv(quizId, csvText, false)
      setImportDone(result.imported ?? 0)
      const fresh = await quizzesApi.get(quizId)
      applyPayload(fresh)
      setPreview(null)
    } catch (err) {
      setImportError(err instanceof ApiError ? err.message : 'Could not import the CSV.')
    } finally {
      setImportBusy(false)
    }
  }

  const downloadTemplate = () => {
    const blob = new Blob([`${SAMPLE_CSV}\n`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quizquest-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  /* -------------------------------- settings ------------------------------- */

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault()
    const title = settings.title.trim()
    if (!title) {
      setSettingsError('Give the quiz a title.')
      return
    }
    setSettingsBusy(true)
    setSettingsError(null)
    try {
      const { quiz } = await quizzesApi.update(quizId, {
        title,
        description: settings.description.trim(),
        timeLimitSec: Math.round(settings.timeLimitMin * 60),
        passPercent: settings.passPercent,
        shuffleQuestions: settings.shuffleQuestions,
        shuffleChoices: settings.shuffleChoices,
        allowRetake: settings.allowRetake,
        status: settings.status,
      })
      setPayload((p) => (p ? { ...p, quiz } : p))
    } catch (err) {
      setSettingsError(err instanceof ApiError ? err.message : 'Could not save the settings.')
    } finally {
      setSettingsBusy(false)
    }
  }

  const deleteQuiz = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    try {
      await quizzesApi.remove(quizId)
      window.location.assign('/parent/quizzes')
    } catch (err) {
      setSettingsError(err instanceof ApiError ? err.message : 'Could not delete the quiz.')
    }
  }

  /* --------------------------------- assign -------------------------------- */

  const toggleChild = (childId: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(childId)) next.delete(childId)
      else next.add(childId)
      return next
    })
    setAssignMsg(null)
    setAssignError(null)
  }

  const saveAssign = async () => {
    setAssignBusy(true)
    setAssignError(null)
    setAssignMsg(null)
    try {
      const { assigned } = await quizzesApi.assign(quizId, [...selected])
      setAssignMsg(`Saved — quiz is active for ${assigned.length} learner(s).`)
      setPayload((p) => (p ? { ...p, assignments: assigned } : p))
    } catch (err) {
      setAssignError(err instanceof ApiError ? err.message : 'Could not save assignments.')
    } finally {
      setAssignBusy(false)
    }
  }

  /* --------------------------------- render -------------------------------- */

  const assignedChildren = useMemo(
    () => children.filter((c) => selected.has(c.id)),
    [children, selected],
  )

  if (loading) {
    return (
      <DashboardShell
        items={navItems}
        title="Quiz editor"
        subtitle="Loading…"
        user={{ name: user?.name ?? 'Parent', role: 'Parent account', tone: 'brand' }}
      >
        <div className="h-96 animate-pulse rounded-2xl border border-line bg-raised" aria-label="Loading quiz" />
      </DashboardShell>
    )
  }

  if (!payload) {
    return (
      <DashboardShell
        items={navItems}
        title="Quiz editor"
        subtitle="Not found"
        user={{ name: user?.name ?? 'Parent', role: 'Parent account', tone: 'brand' }}
      >
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="text-4xl" aria-hidden>
            🧩
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold text-fg">Quiz unavailable</h3>
            <p className="mx-auto max-w-sm text-sm text-muted">{pageError ?? 'This quiz could not be found.'}</p>
          </div>
          <Button to="/parent/quizzes">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to library
          </Button>
        </Card>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell
      items={navItems}
      title={payload.quiz.title}
      subtitle={`Quiz editor · ${questions.length} question${questions.length === 1 ? '' : 's'}`}
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="space-y-6">
        {/* Header row */}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" size="sm" to="/parent/quizzes">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Library
          </Button>
          <Badge tone={STATUS_TONES[payload.quiz.status]}>{payload.quiz.status}</Badge>
          {payload.quiz.themeId != null && <Badge tone="sky">Theme quiz</Badge>}
          <span className="ml-auto flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setImportOpen(true)}
              title="Import questions from a CSV file"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden />
              Import CSV
            </Button>
          </span>
        </div>

        {pageError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {pageError}
          </Notice>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-line pb-3" role="tablist" aria-label="Quiz editor sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200',
                tab === t.id
                  ? 'bg-brand-gradient text-white shadow-glow-brand'
                  : 'text-muted hover:bg-raised hover:text-fg',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ================================ QUESTIONS ================================ */}
        {tab === 'questions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">Questions</h3>
                <p className="text-sm text-muted">
                  One correct answer per question · 2–8 choices · drag order with the arrows.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {dirty && <Badge tone="gold">Unsaved changes</Badge>}
                {saveOk && !dirty && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Saved
                  </span>
                )}
                <Button variant="secondary" size="sm" onClick={addQuestion}>
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Add question
                </Button>
                <Button size="sm" onClick={() => void saveQuestions()} disabled={saving || !dirty}>
                  <Save className="h-3.5 w-3.5" aria-hidden />
                  {saving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </div>

            {saveError && (
              <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
                {saveError}
              </Notice>
            )}

            {questions.length === 0 ? (
              <Card className="flex flex-col items-center gap-3 py-12 text-center">
                <span className="text-4xl" aria-hidden>
                  ✍️
                </span>
                <div>
                  <h4 className="font-display text-base font-semibold text-fg">No questions yet</h4>
                  <p className="mx-auto max-w-sm text-sm text-muted">
                    Add your first question, or import a CSV to bulk-fill the quiz.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button onClick={addQuestion}>
                    <Plus className="h-4 w-4" aria-hidden />
                    Add question
                  </Button>
                  <Button variant="gold" onClick={() => setImportOpen(true)}>
                    <Upload className="h-4 w-4" aria-hidden />
                    Import CSV
                  </Button>
                </div>
              </Card>
            ) : (
              <ol className="space-y-4">
                {questions.map((q, index) => (
                  <li key={index}>
                    <Card>
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-gradient text-sm font-bold text-white">
                          {index + 1}
                        </span>
                        <textarea
                          value={q.question}
                          onChange={(e) => updateQuestion(index, { question: e.target.value })}
                          placeholder="Type the question…"
                          rows={2}
                          className="flex-1 resize-y rounded-xl border border-line bg-raised px-4 py-3 text-sm text-fg placeholder:text-subtle focus:border-brand-500/60 focus:ring-4 focus:ring-brand-500/15 focus:outline-none"
                        />
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            aria-label={`Move question ${index + 1} up`}
                            disabled={index === 0}
                            onClick={() => moveQuestion(index, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-fg disabled:opacity-40"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move question ${index + 1} down`}
                            disabled={index === questions.length - 1}
                            onClick={() => moveQuestion(index, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-fg disabled:opacity-40"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete question ${index + 1}`}
                            onClick={() => removeQuestion(index)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-danger-500/50 hover:text-danger-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                        {q.choices.map((choice, cIndex) => {
                          const isAnswer = q.answerIndex === cIndex
                          return (
                            <div key={cIndex} className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Mark ${LETTERS[cIndex]} as the correct answer`}
                                aria-pressed={isAnswer}
                                onClick={() => updateQuestion(index, { answerIndex: cIndex })}
                                className={cn(
                                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition-all',
                                  isAnswer
                                    ? 'border-mint-400 bg-mint-400/15 text-mint-300 shadow-[0_0_0_3px_rgb(44_229_155/0.15)]'
                                    : 'border-line bg-raised text-muted hover:border-brand-500/40',
                                )}
                              >
                                {isAnswer ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : LETTERS[cIndex]}
                              </button>
                              <input
                                value={choice}
                                onChange={(e) => {
                                  const next = [...q.choices]
                                  next[cIndex] = e.target.value
                                  updateQuestion(index, { choices: next })
                                }}
                                placeholder={`Choice ${LETTERS[cIndex]}`}
                                className="h-9 w-full rounded-lg border border-line bg-raised px-3 text-sm text-fg placeholder:text-subtle focus:border-brand-500/60 focus:outline-none"
                              />
                            </div>
                          )
                        })}
                      </div>

                      <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-line pt-4">
                        <label className="block">
                          <span className="block text-xs font-semibold uppercase tracking-wide text-subtle">
                            Points (1–100)
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={q.points}
                            onChange={(e) =>
                              updateQuestion(index, {
                                points: Math.min(100, Math.max(1, Number(e.target.value) || 1)),
                              })
                            }
                            className="mt-1 h-9 w-24 rounded-lg border border-line bg-raised px-3 text-sm text-fg focus:border-brand-500/60 focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-semibold uppercase tracking-wide text-subtle">
                            Time (sec, optional)
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={3600}
                            value={q.timeSec ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              const raw = e.target.value
                              updateQuestion(index, {
                                timeSec: raw === '' ? null : Math.min(3600, Math.max(1, Number(raw) || 1)),
                              })
                            }}
                            className="mt-1 h-9 w-28 rounded-lg border border-line bg-raised px-3 text-sm text-fg placeholder:text-subtle focus:border-brand-500/60 focus:outline-none"
                          />
                        </label>
                        <p className="ml-auto text-xs font-medium text-subtle">
                          Click a letter to set the correct answer.
                        </p>
                      </div>
                    </Card>
                  </li>
                ))}
              </ol>
            )}

            {questions.length > 0 && (
              <div className="flex items-center gap-3">
                <Button onClick={() => void saveQuestions()} disabled={saving || !dirty}>
                  <Save className="h-4 w-4" aria-hidden />
                  {saving ? 'Saving…' : 'Save changes'}
                </Button>
                {dirty && <span className="text-sm font-medium text-gold-300">You have unsaved changes.</span>}
              </div>
            )}
          </div>
        )}

        {/* ================================= SETTINGS ================================= */}
        {tab === 'settings' && (
          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <h3 className="font-display text-lg font-semibold text-fg">Quiz settings</h3>
              <p className="mt-0.5 text-sm text-muted">Timing, shuffling, pass mark and publishing.</p>

              <form onSubmit={saveSettings} noValidate className="mt-5 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    label="Title"
                    value={settings.title}
                    onChange={(e) => setSettings((s) => ({ ...s, title: e.target.value }))}
                  />
                  <TextField
                    label="Description"
                    value={settings.description}
                    onChange={(e) => setSettings((s) => ({ ...s, description: e.target.value }))}
                  />
                  <TextField
                    label="Time limit (minutes, 0 = untimed)"
                    type="number"
                    min={0}
                    max={120}
                    value={settings.timeLimitMin}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        timeLimitMin: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                  />
                  <TextField
                    label="Pass mark (%)"
                    type="number"
                    min={0}
                    max={100}
                    value={settings.passPercent}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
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
                        settings[key]
                          ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                          : 'border-line bg-raised text-muted hover:border-brand-500/30',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={settings[key]}
                        onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.checked }))}
                        className="h-4 w-4 accent-brand-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="quiz-status" className="block text-sm font-semibold text-fg">
                      Status
                    </label>
                    <select
                      id="quiz-status"
                      value={settings.status}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, status: e.target.value as QuizStatus }))
                      }
                      className="mt-1.5 h-12 w-full rounded-xl border border-line bg-raised px-4 text-sm text-fg focus:border-brand-500/60 focus:outline-none"
                    >
                      <option value="draft">Draft — hidden from learners</option>
                      <option value="published">Published — playable by assigned learners</option>
                      <option value="archived">Archived — kept for history</option>
                    </select>
                  </div>
                </div>

                {settingsError && (
                  <p className="text-sm font-medium text-danger-400" role="alert">
                    {settingsError}
                  </p>
                )}

                <Button type="submit" disabled={settingsBusy}>
                  <Save className="h-4 w-4" aria-hidden />
                  {settingsBusy ? 'Saving…' : 'Save settings'}
                </Button>
              </form>
            </Card>

            <Card className="border-danger-500/30">
              <h3 className="font-display text-lg font-semibold text-fg">Danger zone</h3>
              <p className="mt-1 text-sm text-muted">
                Deleting a quiz removes its questions, assignments and attempt history permanently.
              </p>
              <Button variant="danger" className="mt-4" onClick={() => void deleteQuiz()}>
                <Trash2 className="h-4 w-4" aria-hidden />
                {confirmDelete ? 'Really delete? Click again' : 'Delete quiz'}
              </Button>
            </Card>
          </div>
        )}

        {/* ================================== ASSIGN ================================== */}
        {tab === 'assign' && (
          <div className="max-w-2xl space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-fg">Assign to learners</h3>
              <p className="text-sm text-muted">
                Only assigned learners see this quiz in their arcade — and only when it’s published.
              </p>
            </div>

            {assignMsg && (
              <Notice tone="success">
                <CheckCircle2 className="mr-1.5 inline h-4 w-4" aria-hidden />
                {assignMsg}
              </Notice>
            )}
            {assignError && (
              <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
                {assignError}
              </Notice>
            )}

            {children.length === 0 ? (
              <Card className="py-10 text-center">
                <p className="text-sm text-muted">
                  No learners yet — add one under{' '}
                  <Button variant="ghost" size="sm" to="/parent/children" className="underline">
                    My learners
                  </Button>{' '}
                  first.
                </p>
              </Card>
            ) : (
              <Card>
                <ul className="divide-y divide-line">
                  {children.map((child) => {
                    const checked = selected.has(child.id)
                    return (
                      <li key={child.id} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                        <Avatar
                          name={child.name}
                          emoji={child.avatar}
                          tone={asAvatarTone(child.color)}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-fg">{child.name}</p>
                          <p className="truncate text-xs font-medium text-subtle">
                            {child.grade ?? 'Learner profile'}
                          </p>
                        </div>
                        <label
                          className={cn(
                            'flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors',
                            checked
                              ? 'border-brand-500/50 bg-brand-500/10 text-brand-300'
                              : 'border-line bg-raised text-muted hover:border-brand-500/30',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleChild(child.id)}
                            className="h-4 w-4 accent-brand-500"
                          />
                          {checked ? 'Assigned' : 'Assign'}
                        </label>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
                  <Button onClick={() => void saveAssign()} disabled={assignBusy}>
                    {assignBusy ? 'Saving…' : 'Save assignments'}
                  </Button>
                  <span className="text-sm font-medium text-muted">
                    {selected.size} of {children.length} selected
                  </span>
                  {assignedChildren.length > 0 && payload.quiz.status !== 'published' && (
                    <Badge tone="gold">Publish in Settings to make it playable</Badge>
                  )}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* ================================== MARKS ================================== */}
        {tab === 'marks' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">Marks report</h3>
                <p className="text-sm text-muted">Every attempt, plus learners who haven’t started.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => void loadMarks()} disabled={marksLoading}>
                {marksLoading ? 'Refreshing…' : 'Refresh'}
              </Button>
            </div>

            {marksError && (
              <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
                {marksError}
              </Notice>
            )}

            {marksLoading && !attempts ? (
              <div className="h-48 animate-pulse rounded-2xl border border-line bg-raised" />
            ) : attempts && attempts.attempts.length > 0 ? (
              <Card flush>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-subtle">
                        <th className="px-5 py-3.5">Learner</th>
                        <th className="px-4 py-3.5">Score</th>
                        <th className="px-4 py-3.5">Stars</th>
                        <th className="px-4 py-3.5">XP</th>
                        <th className="px-4 py-3.5">Time</th>
                        <th className="px-4 py-3.5">When</th>
                        <th className="px-4 py-3.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {attempts.attempts.map((a) => (
                        <tr key={a.id} className="transition-colors hover:bg-raised/60">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <Avatar
                                name={a.childName ?? 'Learner'}
                                emoji={a.childAvatar ?? '🦊'}
                                tone={asAvatarTone(a.childColor ?? 'brand')}
                                size="sm"
                              />
                              <span className="font-semibold text-fg">{a.childName ?? 'Removed learner'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="tabular font-bold text-fg">
                              {a.correct}/{a.total}
                            </span>
                            <span className="ml-2 text-xs font-semibold text-muted">{a.scorePercent}%</span>
                          </td>
                          <td className="px-4 py-3.5 text-base" aria-label={`${starsFor(a.scorePercent, payload.quiz.passPercent)} stars`}>
                            {'★'.repeat(starsFor(a.scorePercent, payload.quiz.passPercent))}
                            <span className="text-line">
                              {'★'.repeat(3 - starsFor(a.scorePercent, payload.quiz.passPercent))}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 tabular font-semibold text-gold-300">+{a.xpEarned}</td>
                          <td className="px-4 py-3.5 tabular text-muted">{formatDuration(a.durationSec)}</td>
                          <td className="px-4 py-3.5 text-muted">{formatDateTime(a.submittedAt ?? a.startedAt)}</td>
                          <td className="px-4 py-3.5">
                            {a.timedOut ? (
                              <Badge tone="danger">Timed out</Badge>
                            ) : a.scorePercent >= payload.quiz.passPercent ? (
                              <Badge tone="mint">Passed</Badge>
                            ) : (
                              <Badge tone="neutral">Below pass</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <Card className="py-10 text-center">
                <span className="text-4xl" aria-hidden>
                  📊
                </span>
                <p className="mt-3 text-sm text-muted">No attempts yet — assign and publish the quiz to get plays.</p>
              </Card>
            )}

            {attempts && attempts.notStarted.length > 0 && (
              <Card>
                <h4 className="text-sm font-bold uppercase tracking-wide text-subtle">Not started</h4>
                <ul className="mt-3 flex flex-wrap gap-3">
                  {attempts.notStarted.map((n) => (
                    <li
                      key={n.childId}
                      className="flex items-center gap-2 rounded-xl border border-line bg-raised px-3 py-2"
                    >
                      <Avatar name={n.name} emoji={n.avatar} tone={asAvatarTone(n.color)} size="sm" />
                      <span className="text-sm font-semibold text-fg">{n.name}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* Per-question accuracy drill-in (DESIGN §2.5) */}
            {attempts && attempts.questionStats.length > 0 && (
              <Card>
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-bold uppercase tracking-wide text-subtle">
                    Question accuracy
                  </h4>
                  <span className="text-xs font-semibold text-subtle">hardest first</span>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {[...attempts.questionStats]
                    .sort((a, b) => a.percent - b.percent)
                    .map((q) => (
                      <li key={q.questionId} className="flex items-center gap-3">
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-sm font-medium',
                            q.percent < 60 ? 'text-danger-400' : 'text-fg',
                          )}
                          title={q.question}
                        >
                          {q.question}
                        </span>
                        <span className="hidden h-2 w-32 overflow-hidden rounded-full bg-raised sm:block">
                          <span
                            className={cn(
                              'block h-full rounded-full',
                              q.percent >= 80
                                ? 'bg-mint-400'
                                : q.percent >= 60
                                  ? 'bg-gold-400'
                                  : 'bg-danger-500',
                            )}
                            style={{ width: `${q.percent}%` }}
                          />
                        </span>
                        <span className="w-20 shrink-0 text-right text-xs font-bold tabular text-muted">
                          {q.correct}/{q.total} · {q.percent}%
                        </span>
                      </li>
                    ))}
                </ul>
                <p className="mt-3 text-xs text-subtle">
                  Red questions are the ones to re-teach — try editing the quiz or assigning a
                  practice round.
                </p>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* ================================ CSV MODAL ================================ */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Import questions from CSV">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeImport} aria-hidden />
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-bg p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">Import questions from CSV</h3>
                <p className="mt-0.5 text-sm text-muted">
                  Header row required. Columns: <code className="text-brand-300">question, option_a…option_h, answer, points, time_sec</code>
                </p>
              </div>
              <button
                type="button"
                onClick={closeImport}
                aria-label="Close import"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-muted hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => void onPickFile(e.target.files?.[0])}
              />
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                <FileUp className="h-3.5 w-3.5" aria-hidden />
                Choose CSV file
              </Button>
              <Button variant="ghost" size="sm" onClick={downloadTemplate}>
                <Download className="h-3.5 w-3.5" aria-hidden />
                Download template
              </Button>
            </div>

            <textarea
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value)
                resetImport()
              }}
              rows={7}
              placeholder={`${SAMPLE_CSV}`}
              spellCheck={false}
              className="mt-3 w-full rounded-xl border border-line bg-raised px-4 py-3 font-mono text-xs text-fg placeholder:text-subtle focus:border-brand-500/60 focus:ring-4 focus:ring-brand-500/15 focus:outline-none"
            />

            {importError && (
              <p className="mt-3 text-sm font-medium text-danger-400" role="alert">
                {importError}
              </p>
            )}

            {preview && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone="mint">{preview.importable} row(s) ready to import</Badge>
                  <Badge tone="neutral">{preview.total} row(s) total</Badge>
                </div>
                {preview.issues.length > 0 && (
                  <ul className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-gold-400/30 bg-gold-400/10 p-3 text-xs font-medium text-gold-300">
                    {preview.issues.map((issue, i) => (
                      <li key={i}>
                        {issue.line > 0 ? `Line ${issue.line}: ` : ''}
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {importDone != null && (
              <Notice tone="success" className="mt-4">
                <CheckCircle2 className="mr-1.5 inline h-4 w-4" aria-hidden />
                Imported {importDone} question(s) — they’re in the list now.
              </Notice>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => void runPreview()} disabled={importBusy}>
                {importBusy && !preview ? 'Checking…' : 'Check my CSV'}
              </Button>
              <Button onClick={() => void commitImport()} disabled={importBusy || !csvText.trim()}>
                {importBusy ? 'Importing…' : 'Import now'}
              </Button>
              <Button variant="ghost" onClick={closeImport}>
                {importDone != null ? 'Done' : 'Cancel'}
              </Button>
            </div>
            <p className="mt-3 text-xs text-subtle">
              Every row is re-validated on the server — bad rows are skipped with a reason, never silently.
            </p>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
