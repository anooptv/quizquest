import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BarChart3, BookOpen, Pencil, Plus, Puzzle, Settings, Timer, TrendingUp, Trash2, User, Users } from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import KidLoginPanel from '@/components/children/KidLoginPanel'
import Avatar, { asAvatarTone, type AvatarTone } from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError, childrenApi, type Child } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, to: '/parent' },
  { label: 'My learners', icon: Users, active: true, to: '/parent/children' },
  { label: 'Quizzes', icon: Puzzle, to: '/parent/quizzes' },
  { label: 'Stories', icon: BookOpen, to: '/parent/stories' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

const AVATARS = ['🦊', '🐱', '🐼', '🐸', '🦁', '🐵', '🦄', '🐰', '🐯', '🐨', '🚀', '⚽', '🎨', '🔬', '📚', '🌟']
const COLORS: { id: AvatarTone; swatch: string }[] = [
  { id: 'brand', swatch: 'bg-brand-500' },
  { id: 'gold', swatch: 'bg-gold-400' },
  { id: 'mint', swatch: 'bg-mint-400' },
  { id: 'sky', swatch: 'bg-sky-400' },
  { id: 'rose', swatch: 'bg-pink-400' },
]

interface ChildForm {
  name: string
  avatar: string
  color: string
  grade: string
}

const emptyForm: ChildForm = { name: '', avatar: '🦊', color: 'brand', grade: '' }

export default function ChildrenPage() {
  const { user, impersonating } = useAuth()

  const [children, setChildren] = useState<Child[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<ChildForm>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const { children: list } = await childrenApi.list()
      setChildren(list)
      setPageError(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not load learners.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const startAdd = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setShowForm(true)
  }

  const startEdit = (child: Child) => {
    setEditingId(child.id)
    setForm({
      name: child.name,
      avatar: child.avatar,
      color: child.color,
      grade: child.grade ?? '',
    })
    setFormError(null)
    setShowForm(true)
    setConfirmDeleteId(null)
  }

  const submitForm = async (e: FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setFormError('Enter a name for the learner.')
      return
    }
    setBusy(true)
    setFormError(null)
    try {
      const payload = {
        name,
        avatar: form.avatar,
        color: form.color,
        grade: form.grade.trim() || null,
      }
      if (editingId === null) {
        const { child } = await childrenApi.create(payload)
        setChildren((prev) => [...prev, child])
      } else {
        const { child } = await childrenApi.update(editingId, payload)
        setChildren((prev) => prev.map((c) => (c.id === child.id ? child : c)))
      }
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save the learner.')
    } finally {
      setBusy(false)
    }
  }

  const onDelete = async (child: Child) => {
    if (confirmDeleteId !== child.id) {
      setConfirmDeleteId(child.id)
      return
    }
    try {
      await childrenApi.remove(child.id)
      setChildren((prev) => prev.filter((c) => c.id !== child.id))
      setConfirmDeleteId(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not remove the learner.')
    }
  }

  return (
    <DashboardShell
      items={navItems}
      title="My learners"
      subtitle="Profiles, avatars and grade details for your family"
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="space-y-6">
        <Notice tone="info">
          <strong className="font-bold">Set up arcade logins here.</strong> Each learner gets a
          username + password to sign in at <strong className="font-bold">/play</strong> on their own
          — you can read the password back, switch the login off, lock avatar editing and reset marks
          any time.
        </Notice>

        {pageError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {pageError}
          </Notice>
        )}

        {/* Header + add button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-fg">
              {children.length} {children.length === 1 ? 'learner' : 'learners'}
            </h2>
            <p className="text-sm text-muted">Each learner gets their own avatar and progress path.</p>
          </div>
          <Button onClick={startAdd} disabled={showForm}>
            <Plus className="h-4 w-4" aria-hidden />
            Add learner
          </Button>
        </div>

        {/* Add / edit form */}
        {showForm && (
          <Card className="border-brand-500/30">
            <form onSubmit={submitForm} noValidate className="space-y-5">
              <div>
                <h3 className="font-display text-lg font-semibold text-fg">
                  {editingId === null ? 'Add a learner' : 'Edit learner'}
                </h3>
                <p className="text-sm text-muted">Pick an avatar — this is what your kid sees.</p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label="Display name"
                  placeholder="Aria Rivera"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
                <TextField
                  label="Grade (optional)"
                  placeholder="e.g. Grade 3"
                  value={form.grade}
                  onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
                />
              </div>

              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-fg">Avatar</legend>
                <div className="flex flex-wrap gap-2">
                  {AVATARS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label={`Avatar ${emoji}`}
                      aria-pressed={form.avatar === emoji}
                      onClick={() => setForm((f) => ({ ...f, avatar: emoji }))}
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-xl border text-xl transition-all',
                        form.avatar === emoji
                          ? 'border-brand-500 bg-brand-500/10 shadow-ring-soft'
                          : 'border-line bg-raised hover:border-brand-500/40',
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-fg">Colour</legend>
                <div className="flex gap-2.5">
                  {COLORS.map((color) => (
                    <button
                      key={color.id}
                      type="button"
                      aria-label={`Colour ${color.id}`}
                      aria-pressed={form.color === color.id}
                      onClick={() => setForm((f) => ({ ...f, color: color.id }))}
                      className={cn(
                        'h-9 w-9 rounded-full transition-all',
                        color.swatch,
                        form.color === color.id
                          ? 'ring-2 ring-fg ring-offset-2 ring-offset-surface'
                          : 'ring-1 ring-white/15 hover:scale-110',
                      )}
                    />
                  ))}
                </div>
              </fieldset>

              {formError && (
                <p className="text-sm font-medium text-danger-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex gap-3">
                <Button type="submit" disabled={busy}>
                  {busy ? 'Saving…' : editingId === null ? 'Add learner' : 'Save changes'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowForm(false)
                    setEditingId(null)
                    setFormError(null)
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Learner cards */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2" aria-label="Loading learners">
            {[0, 1].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl border border-line bg-raised" />
            ))}
          </div>
        ) : children.length === 0 && !showForm ? (
          <Card className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="text-4xl" aria-hidden>
              🦊
            </span>
            <div>
              <h3 className="font-display text-lg font-semibold text-fg">No learners yet</h3>
              <p className="mx-auto max-w-sm text-sm text-muted">
                Add your first learner to set up their avatar and start tracking quests.
              </p>
            </div>
            <Button onClick={startAdd}>
              <Plus className="h-4 w-4" aria-hidden />
              Add learner
            </Button>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {children.map((child) => (
              <Card key={child.id} className="flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <Avatar name={child.name} emoji={child.avatar} tone={asAvatarTone(child.color)} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-semibold text-fg">{child.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {child.grade && <Badge tone="neutral">{child.grade}</Badge>}
                      {child.username ? (
                        <Badge tone={child.login_enabled === 1 ? 'mint' : 'neutral'}>
                          @{child.username}
                        </Badge>
                      ) : (
                        <Badge tone="gold">No login yet</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button variant="secondary" size="sm" onClick={() => startEdit(child)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Edit profile
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void onDelete(child)}
                    className={cn(
                      confirmDeleteId === child.id && 'text-danger-400 hover:text-danger-300',
                    )}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    {confirmDeleteId === child.id ? 'Tap again to confirm' : 'Remove'}
                  </Button>
                </div>
                <KidLoginPanel
                  childId={child.id}
                  childName={child.name}
                  initialUsername={child.username}
                  initialLoginEnabled={child.login_enabled}
                  initialAvatarEditable={child.avatar_editable}
                />
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
