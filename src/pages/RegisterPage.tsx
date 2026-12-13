import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Gamepad2, Lock, Mail, ShieldCheck, User, Users } from 'lucide-react'
import AuthLayout from '@/components/layout/AuthLayout'
import Button from '@/components/ui/Button'
import { TextField, PasswordField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { cn } from '@/lib/utils'

type Role = 'parent' | 'learner'
type Errors = Partial<Record<'name' | 'email' | 'password' | 'terms', string>>

const roles: { id: Role; icon: typeof Users; title: string; description: string }[] = [
  {
    id: 'parent',
    icon: Users,
    title: 'I’m a parent',
    description: 'Create the family account, add learners and control settings.',
  },
  {
    id: 'learner',
    icon: Gamepad2,
    title: 'I’m a learner',
    description: 'Join a family with a code from your parent (ages 6–14).',
  },
]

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
  const [role, setRole] = useState<Role>('parent')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const strength = useMemo(() => scorePassword(password), [password])
  const meta = strengthMeta[strength]

  const validate = (): boolean => {
    const next: Errors = {}
    if (!name.trim()) next.name = role === 'parent' ? 'Enter your full name.' : 'Pick a display name.'
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'That email doesn’t look right.'
    if (!password) next.password = 'Choose a password.'
    else if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (!terms) next.terms = 'Please accept the terms to continue.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (validate()) setSubmitted(true)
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
        {/* Role picker */}
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-fg">I am signing up as</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {roles.map((option) => {
              const selected = role === option.id
              return (
                <label
                  key={option.id}
                  className={cn(
                    'relative flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 transition-all duration-200',
                    selected
                      ? 'border-brand-500/60 bg-brand-500/10 shadow-ring-soft'
                      : 'border-line bg-raised hover:border-brand-500/30',
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.id}
                    checked={selected}
                    onChange={() => setRole(option.id)}
                    className="sr-only"
                  />
                  <span className="flex items-center justify-between">
                    <option.icon
                      className={cn('h-5 w-5', selected ? 'text-brand-300' : 'text-subtle')}
                      aria-hidden
                    />
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-gradient text-white">
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className={cn('text-sm font-bold', selected ? 'text-fg' : 'text-muted')}>
                    {option.title}
                  </span>
                  <span className="text-xs leading-relaxed text-subtle">{option.description}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <TextField
          label={role === 'parent' ? 'Full name' : 'Display name'}
          type="text"
          autoComplete="name"
          placeholder={role === 'parent' ? 'Alex Rivera' : 'Sky explorer'}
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
                      'h-1.5 flex-1 rounded-full transition-colors duration-300',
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

        <Button type="submit" size="lg" fullWidth>
          Create free account
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </form>

      {submitted && (
        <Notice tone="success" className="mt-6">
          <strong className="font-bold">You’re all set for the preview!</strong> Registration goes live in
          Phase&nbsp;2. Meanwhile, jump straight into the prototype:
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
          Nothing is stored yet — this is a Phase 1 UI prototype
        </p>
      )}
    </AuthLayout>
  )
}
