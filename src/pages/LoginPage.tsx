import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Apple, CircleAlert, Github, Lock, Mail, Chrome } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Input'
import { ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'

type Errors = { email?: string; password?: string }

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const validate = (): boolean => {
    const next: Errors = {}
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'That email doesn’t look right.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validate()) return

    setBusy(true)
    try {
      const user = await login({ email: email.trim(), password, remember })
      navigate(from || (user.role === 'superadmin' ? '/admin' : '/parent'), { replace: true })
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : 'Could not reach the server. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title={
        <>
          Log in to <span className="text-gradient">QuizQuest Kids</span>
        </>
      }
      subtitle="Pick up your quest where you left off — XP, streaks and reports are waiting."
      footer={
        <>
          New to QuizQuest Kids?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand-300 underline-offset-4 transition-colors hover:text-brand-200 hover:underline"
          >
            Create a free account
          </Link>
        </>
      }
    >
      {/* Social sign-in (OAuth arrives in a later phase) */}
      <div className="grid grid-cols-3 gap-3">
        <Button
          variant="secondary"
          disabled
          title="Google sign-in arrives in Phase 3"
          aria-label="Continue with Google (coming soon)"
          className="px-0"
        >
          <Chrome className="h-5 w-5" aria-hidden />
        </Button>
        <Button
          variant="secondary"
          disabled
          title="Apple sign-in arrives in Phase 3"
          aria-label="Continue with Apple (coming soon)"
          className="px-0"
        >
          <Apple className="h-5 w-5" aria-hidden />
        </Button>
        <Button
          variant="secondary"
          disabled
          title="GitHub sign-in arrives in Phase 3"
          aria-label="Continue with GitHub (coming soon)"
          className="px-0"
        >
          <Github className="h-5 w-5" aria-hidden />
        </Button>
      </div>

      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs font-semibold uppercase tracking-widest text-subtle">or with email</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          leadingIcon={<Mail className="h-4 w-4" aria-hidden />}
        />

        <div>
          <PasswordField
            label="Password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            hint={
              !errors.password ? (
                <span className="flex items-center justify-between gap-2">
                  <span>Minimum 8 characters</span>
                  <button
                    type="button"
                    title="Password reset arrives soon"
                    className="font-semibold text-brand-300 underline-offset-4 transition-colors hover:text-brand-200 hover:underline"
                  >
                    Forgot password?
                  </button>
                </span>
              ) : undefined
            }
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-line bg-raised accent-brand-500"
          />
          Keep me signed in on this device
        </label>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm font-medium text-danger-300"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{formError}</span>
          </div>
        )}

        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'Signing in…' : 'Log in'}
          {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Kids sign in at the{' '}
        <Link
          to="/play/login"
          className="font-semibold text-brand-300 underline-offset-4 hover:text-brand-200 hover:underline"
        >
          arcade
        </Link>{' '}
        with their own username
      </p>
    </AuthLayout>
  )
}
