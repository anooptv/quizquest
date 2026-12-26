import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, KeyRound, Loader2, Lock, RotateCcw, Unlock } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError, childrenApi, type KidCredentials } from '@/lib/api'
import { cn } from '@/lib/utils'

interface KidLoginPanelProps {
  childId: number
  childName: string
  /** From the children list (SELECT *): current login state, no round-trip. */
  initialUsername?: string | null
  initialLoginEnabled?: number
  initialAvatarEditable?: number
}

/**
 * Parent's "Login & password" box for one learner (DESIGN §2.3):
 * set/reset username + password (readable on purpose), switch the login on/off,
 * lock avatar editing, reset marks. Owner-parent only (enforced server-side).
 */
export default function KidLoginPanel({
  childId,
  childName,
  initialUsername,
  initialLoginEnabled,
  initialAvatarEditable,
}: KidLoginPanelProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [username, setUsername] = useState(initialUsername ?? '')
  const [password, setPassword] = useState('')
  const [loginEnabled, setLoginEnabled] = useState(initialLoginEnabled === 1)
  const [avatarEditable, setAvatarEditable] = useState(initialAvatarEditable !== 0)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const creds: KidCredentials = await childrenApi.credentials(childId)
      setUsername(creds.username ?? '')
      setPassword(creds.password ?? '')
      setLoginEnabled(creds.loginEnabled)
      setAvatarEditable(creds.avatarEditable)
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load the login settings.')
    } finally {
      setLoading(false)
    }
  }, [childId])

  // Lazy-load the (decrypted) password only when the panel is opened.
  useEffect(() => {
    if (open) void load()
  }, [open, load])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      const creds = await childrenApi.saveCredentials(childId, {
        username: username.trim().toLowerCase() || null,
        password: password || null,
        loginEnabled,
        avatarEditable,
      })
      setUsername(creds.username ?? '')
      setPassword(creds.password ?? '')
      setLoginEnabled(creds.loginEnabled)
      setAvatarEditable(creds.avatarEditable)
      setSaved(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the login settings.')
    } finally {
      setBusy(false)
    }
  }

  const resetProgress = async () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await childrenApi.resetProgress(childId)
      setConfirmReset(false)
      setSaved(false)
      setError(null)
      setLoadError(null)
      // Show a transient success via the saved flag on the reset button area.
      setResetDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset progress.')
    } finally {
      setBusy(false)
    }
  }

  const hasLogin = Boolean(initialUsername) || loginEnabled

  return (
    <div className="border-t border-line pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 text-left"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/10 text-brand-300">
          <KeyRound className="h-4 w-4" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-bold text-fg">Login &amp; password</span>
          <span className="block text-xs font-medium text-subtle">
            {hasLogin
              ? `Arcade login @${initialUsername ?? username ?? '—'}`
              : 'No arcade login yet — create one so they can play on their own'}
          </span>
        </span>
        <Badge tone={loginEnabled ? 'mint' : 'neutral'}>{loginEnabled ? 'On' : 'Off'}</Badge>
      </button>

      {open && (
        <form onSubmit={save} noValidate className="mt-4 space-y-4">
          {loading ? (
            <p className="flex items-center gap-2 text-sm font-medium text-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading login settings…
            </p>
          ) : (
            <>
              {loadError && (
                <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
                  {loadError}
                </Notice>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Username"
                  placeholder="e.g. ava2018"
                  autoComplete="off"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    setSaved(false)
                  }}
                  hint="3–24 chars: lowercase letters, numbers, underscores"
                />
                <PasswordField
                  label="Password"
                  autoComplete="new-password"
                  placeholder={password ? undefined : 'Leave empty for none'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setSaved(false)
                  }}
                  hint="Shown on purpose — share it with your kid. 6–64 chars."
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <label
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
                    loginEnabled
                      ? 'border-mint-400/50 bg-mint-400/10 text-mint-300'
                      : 'border-line bg-raised text-muted hover:border-mint-400/30',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={loginEnabled}
                    onChange={(e) => {
                      setLoginEnabled(e.target.checked)
                      setSaved(false)
                    }}
                    className="h-4 w-4 accent-mint-500"
                  />
                  <Unlock className="h-4 w-4" aria-hidden />
                  Arcade login enabled
                </label>
                <label
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors',
                    !avatarEditable
                      ? 'border-gold-400/50 bg-gold-400/10 text-gold-300'
                      : 'border-line bg-raised text-muted hover:border-gold-400/30',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={!avatarEditable}
                    onChange={(e) => {
                      setAvatarEditable(!e.target.checked)
                      setSaved(false)
                    }}
                    className="h-4 w-4 accent-gold-400"
                  />
                  <Lock className="h-4 w-4" aria-hidden />
                  Lock avatar editing
                </label>
              </div>

              {error && (
                <p className="text-sm font-medium text-danger-400" role="alert">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? 'Saving…' : 'Save login'}
                </Button>
                {saved && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-mint-300">
                    <Check className="h-4 w-4" aria-hidden />
                    Saved
                  </span>
                )}
                <Button variant="ghost" size="sm" to="/play/login">
                  Open arcade login
                </Button>
              </div>

              {/* Reset marks */}
              <div className="rounded-xl border border-danger-500/30 bg-danger-500/5 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-danger-400">
                  Reset progress
                </p>
                <p className="mt-1 text-xs text-muted">
                  Wipes every attempt, badge and XP/coin/streak for {childName}. This can’t be undone.
                </p>
                <Button
                  variant="danger"
                  size="sm"
                  className="mt-2.5"
                  onClick={() => void resetProgress()}
                  disabled={busy}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  {confirmReset ? 'Tap again to confirm' : 'Reset marks'}
                </Button>
                {resetDone && (
                  <span className="ml-3 text-sm font-semibold text-mint-300">Progress reset.</span>
                )}
              </div>
            </>
          )}
        </form>
      )}
    </div>
  )
}
