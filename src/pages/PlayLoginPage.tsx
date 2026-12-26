import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, CircleAlert, Gamepad2, Lock, User } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Input'
import { ApiError } from '@/lib/api'
import { useChildAuth } from '@/lib/childAuth'

/**
 * Kid sign-in for the arcade (`/play`). Username + password are set by the
 * parent under My learners → Login & password.
 */
export default function PlayLoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { login } = useChildAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!username.trim() || !password) {
      setFormError('Enter your username and password.')
      return
    }
    setBusy(true)
    try {
      await login({ username: username.trim().toLowerCase(), password })
      navigate(from || '/play', { replace: true })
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
      eyebrow="Arcade entrance"
      title={
        <>
          Hi there, <span className="text-gradient">player!</span>
        </>
      }
      subtitle="Sign in with the username your parent gave you to start earning XP."
      footer={
        <>
          A parent manages kid logins —{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-300 underline-offset-4 transition-colors hover:text-brand-200 hover:underline"
          >
            parent sign-in
          </Link>
        </>
      }
    >
      <div className="mb-6 flex justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-gradient text-white shadow-glow-brand">
          <Gamepad2 className="h-8 w-8" aria-hidden />
        </span>
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <TextField
          label="Username"
          autoComplete="username"
          placeholder="e.g. ava2018"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          leadingIcon={<User className="h-4 w-4" aria-hidden />}
        />

        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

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
          {busy ? 'Signing in…' : 'Let’s play!'}
          {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Forgotten your password? Ask your parent to check it for you.
      </p>
    </AuthLayout>
  )
}
