import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Github, Lock, Mail, Chrome, Apple } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { TextField, PasswordField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'

type Errors = { email?: string; password?: string }

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const validate = (): boolean => {
    const next: Errors = {}
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'That email doesn’t look right.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (validate()) setSubmitted(true)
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
      {/* Social sign-in (visual only in Phase 1) */}
      <div className="grid grid-cols-3 gap-3">
        <Button
          variant="secondary"
          onClick={() => setSubmitted(true)}
          aria-label="Continue with Google"
          className="px-0"
        >
          <Chrome className="h-5 w-5" aria-hidden />
        </Button>
        <Button
          variant="secondary"
          onClick={() => setSubmitted(true)}
          aria-label="Continue with Apple"
          className="px-0"
        >
          <Apple className="h-5 w-5" aria-hidden />
        </Button>
        <Button
          variant="secondary"
          onClick={() => setSubmitted(true)}
          aria-label="Continue with GitHub"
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
                    title="Password reset arrives in Phase 2"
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
            defaultChecked
            className="h-4 w-4 rounded border-line bg-raised accent-brand-500"
          />
          Keep me signed in on this device
        </label>

        <Button type="submit" size="lg" fullWidth>
          Log in
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </form>

      {submitted && (
        <Notice tone="brand" className="mt-6">
          <strong className="font-bold">Phase 1 preview:</strong> authentication arrives in Phase&nbsp;2. For now,
          explore the prototype directly:
          <span className="mt-2.5 flex flex-wrap gap-2">
            <Link
              to="/parent"
              className="rounded-lg border border-brand-500/30 bg-brand-500/10 px-3 py-1.5 text-xs font-bold text-brand-200 transition-colors hover:bg-brand-500/20"
            >
              Parent dashboard →
            </Link>
            <Link
              to="/child"
              className="rounded-lg border border-mint-400/30 bg-mint-400/10 px-3 py-1.5 text-xs font-bold text-mint-200 transition-colors hover:bg-mint-400/20"
            >
              Child dashboard →
            </Link>
          </span>
        </Notice>
      )}

      {!submitted && (
        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-subtle">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          Demo tip: any email + password opens the prototype
        </p>
      )}
    </AuthLayout>
  )
}
