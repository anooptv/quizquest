import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CircleAlert, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

type Errors = Partial<Record<'name' | 'email' | 'password' | 'terms', string>>

/** Lightweight client-side strength signal (0–4). */
function scorePassword(pw: string): number {
  let score = 0
  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw) && /[^\w\s]/.test(pw)) score++
  return score
}

const strengthMeta = [
  { label: 'Too short', bar: 'bg-danger-500', text: 'text-danger-400' },
  { label: 'Weak', bar: 'bg-danger-500', text: 'text-danger-400' },
  { label: 'Fair', bar: 'bg-gold-400', text: 'text-gold-300' },
  { label: 'Good', bar: 'bg-gold-400', text: 'text-gold-300' },
  { label: 'Strong', bar: 'bg-mint-400', text: 'text-mint-300' },
]

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { register } = useAuth()
  const navigate = useNavigate()

  const strength = useMemo(() => scorePassword(password), [password])
  const meta = strengthMeta[strength]

  const validate = (): boolean => {
    const next: Errors = {}
    if (!name.trim()) next.name = 'Enter your full name.'
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'That email doesn’t look right.'
    if (!password) next.password = 'Choose a password.'
    else if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (!terms) next.terms = 'Please accept the terms to continue.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validate()) return

    setBusy(true)
    try {
      await register({ name: name.trim(), email: email.trim(), password })
      navigate('/parent', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_taken') {
        setErrors((prev) => ({ ...prev, email: 'An account with that email already exists.' }))
      } else if (err instanceof ApiError && err.code === 'reserved_email') {
        setErrors((prev) => ({ ...prev, email: 'That email address is reserved.' }))
      } else {
        setFormError(
          err instanceof ApiError
            ? err.message
            : 'Could not reach the server. Check your connection and try again.',
        )
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Create your account"
      title={
        <>
          Start your family’s <span className="text-gradient">first quest</span>
        </>
      }
      subtitle="One free account becomes the control centre for your whole family."
      bullets={[
        { title: 'Free during beta', description: 'Full access while we build — no card required.' },
        { title: 'Parent-managed by default', description: 'Kids never get unsupervised settings access.' },
        { title: 'Set up in 3 minutes', description: 'Add a learner and launch the first quest today.' },
        { title: 'Export or delete anytime', description: 'You own your family’s data, period.' },
      ]}
      quote={{
        text: 'Setup took two minutes. By Friday I had a real report showing exactly what my son practised.',
        author: 'Daniel K., parent',
      }}
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-300 underline-offset-4 transition-colors hover:text-brand-200 hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Notice tone="info">
          <strong className="font-bold">Kids don’t create accounts.</strong> You’ll add learner profiles
          (avatar, name, grade) from your parent dashboard — learners never sign in.
        </Notice>

        <TextField
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Alex Rivera"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          leadingIcon={<User className="h-4 w-4" aria-hidden />}
        />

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
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            hint="Minimum 8 characters — mix letters, numbers & symbols."
          />
          {password.length > 0 && (
            <div className="mt-2.5" aria-live="polite">
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-colors duration-200',
                      i < strength ? meta.bar : 'bg-raised',
                    )}
                  />
                ))}
              </div>
              <p className={cn('mt-1.5 text-xs font-semibold', meta.text)}>
                Password strength: {meta.label}
              </p>
            </div>
          )}
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-muted">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line bg-raised accent-brand-500"
            />
            <span>
              I agree to the{' '}
              <span className="font-semibold text-brand-300" title="Coming soon">
                Terms of Service
              </span>{' '}
              and{' '}
              <span className="font-semibold text-brand-300" title="Coming soon">
                Privacy Policy
              </span>
              , and confirm a parent or guardian manages this account.
            </span>
          </label>
          {errors.terms && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              {errors.terms}
            </p>
          )}
        </div>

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
          {busy ? 'Creating your account…' : 'Create free account'}
          {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </form>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Passwords are hashed — your family’s data stays yours
      </p>
    </AuthLayout>
  )
}
