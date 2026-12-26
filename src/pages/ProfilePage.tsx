import { useEffect, useState, type FormEvent } from 'react'
import { BarChart3, BookOpen, Check, Lock, Puzzle, Settings, Timer, TrendingUp, User, Users } from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { PasswordField, TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError, apiFetch, type PublicUser } from '@/lib/api'
import { useAuth } from '@/lib/auth'

const navItems: DashNavItem[] = [
  { label: 'Overview', icon: BarChart3, to: '/parent' },
  { label: 'My learners', icon: Users, to: '/parent/children' },
  { label: 'Quizzes', icon: Puzzle, to: '/parent/quizzes' },
  { label: 'Stories', icon: BookOpen, to: '/parent/stories' },
  { label: 'Reports', icon: TrendingUp, comingSoon: true },
  { label: 'Profile', icon: User, active: true, to: '/parent/profile' },
  { label: 'Time limits', icon: Timer, comingSoon: true },
  { label: 'Settings', icon: Settings, comingSoon: true },
]

export default function ProfilePage() {
  const { user, impersonating, updateUser } = useAuth()

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileNotice, setProfileNotice] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordFieldError, setPasswordFieldError] = useState<{ current?: string; next?: string }>({})

  useEffect(() => {
    if (!user) return
    setName(user.name)
    setEmail(user.email)
  }, [user])

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setProfileNotice(null)
    setProfileError(null)
    if (!name.trim()) {
      setProfileError('Enter your name.')
      return
    }
    setProfileBusy(true)
    try {
      const { user: updated } = await apiFetch<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: { name: name.trim(), email: email.trim() },
      })
      updateUser(updated)
      setProfileNotice('Profile updated.')
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_taken') {
        setProfileError('Another account already uses that email.')
      } else {
        setProfileError(err instanceof ApiError ? err.message : 'Could not save your profile.')
      }
    } finally {
      setProfileBusy(false)
    }
  }

  const savePassword = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordNotice(null)
    setPasswordError(null)
    setPasswordFieldError({})

    const fieldErrors: { current?: string; next?: string } = {}
    if (!currentPassword) fieldErrors.current = 'Enter your current password.'
    if (newPassword.length < 8) fieldErrors.next = 'Use at least 8 characters.'
    else if (newPassword !== confirmPassword) fieldErrors.next = 'Passwords don’t match.'
    setPasswordFieldError(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) return

    setPasswordBusy(true)
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      })
      setPasswordNotice('Password updated. Other devices were signed out.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      if (err instanceof ApiError && err.code === 'wrong_password') {
        setPasswordFieldError({ current: 'That password is incorrect.' })
      } else {
        setPasswordError(err instanceof ApiError ? err.message : 'Could not update your password.')
      }
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <DashboardShell
      items={navItems}
      title="Profile"
      subtitle="Your account details and sign-in settings"
      user={{
        name: user?.name ?? 'Parent',
        role: impersonating ? 'Support view · parent' : 'Parent account',
        tone: 'brand',
      }}
    >
      <div className="max-w-2xl space-y-6">
        {impersonating && (
          <Notice tone="warning">
            You’re viewing this account in support mode — edits here change the real parent’s data.
          </Notice>
        )}

        {/* Account details */}
        <Card>
          <div className="mb-5">
            <h2 className="font-display text-lg font-semibold text-fg">Account details</h2>
            <p className="text-sm text-muted">Used for sign-in and family notifications.</p>
          </div>

          <form onSubmit={saveProfile} noValidate className="space-y-4">
            <TextField
              label="Full name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              leadingIcon={<User className="h-4 w-4" aria-hidden />}
            />
            <TextField
              label="Email address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {profileError && (
              <p className="text-sm font-medium text-danger-400" role="alert">
                {profileError}
              </p>
            )}
            {profileNotice && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-mint-300" role="status">
                <Check className="h-4 w-4" aria-hidden />
                {profileNotice}
              </p>
            )}

            <Button type="submit" disabled={profileBusy}>
              {profileBusy ? 'Saving…' : 'Save changes'}
            </Button>
          </form>
        </Card>

        {/* Password */}
        <Card>
          <div className="mb-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-fg">
              <Lock className="h-4 w-4 text-subtle" aria-hidden />
              Change password
            </h2>
            <p className="text-sm text-muted">You’ll stay signed in on this device.</p>
          </div>

          <form onSubmit={savePassword} noValidate className="space-y-4">
            <PasswordField
              label="Current password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={passwordFieldError.current}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField
                label="New password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={passwordFieldError.next}
                hint="Minimum 8 characters."
              />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            {passwordError && (
              <p className="text-sm font-medium text-danger-400" role="alert">
                {passwordError}
              </p>
            )}
            {passwordNotice && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-mint-300" role="status">
                <Check className="h-4 w-4" aria-hidden />
                {passwordNotice}
              </p>
            )}

            <Button type="submit" variant="secondary" disabled={passwordBusy}>
              {passwordBusy ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </Card>
      </div>
    </DashboardShell>
  )
}
