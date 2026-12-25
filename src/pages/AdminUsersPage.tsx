import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, Eye, KeyRound, Search, ShieldCheck, Users } from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar from '@/components/ui/Avatar'
import Badge, { type BadgeTone } from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError, apiFetch, type AuditEntry, type HealthInfo, type PublicUser } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { formatDbTime } from '@/lib/utils'

type AdminUser = PublicUser & { childrenCount: number }

const navItems: DashNavItem[] = [
  { label: 'Users & security', icon: ShieldCheck, active: true, to: '/admin' },
  { label: 'Learners & mapping', icon: Users, to: '/admin/children' },
]

const roleTone: Record<PublicUser['role'], BadgeTone> = {
  superadmin: 'gold',
  parent: 'brand',
}

const actionLabels: Record<string, string> = {
  'user.register': 'Registered',
  'user.login': 'Logged in',
  'user.role_change': 'Role changed',
  'user.status_change': 'Status changed',
  'user.password_reset': 'Password reset',
  'user.password_change': 'Password changed',
  'user.email_change': 'Email changed',
  'user.profile_update': 'Profile updated',
  'session.impersonate.start': 'Started support view',
  'session.impersonate.exit': 'Exited support view',
  'child.created': 'Learner added',
  'child.updated': 'Learner updated',
  'child.deleted': 'Learner removed',
  'child.reassigned': 'Learner reassigned',
}

export default function AdminUsersPage() {
  const { user, impersonate } = useAuth()
  const navigate = useNavigate()

  const [users, setUsers] = useState<AdminUser[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [health, setHealth] = useState<HealthInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [busyId, setBusyId] = useState<number | null>(null)
  const [resettingId, setResettingId] = useState<number | null>(null)
  const [resetValue, setResetValue] = useState('')
  const [rowError, setRowError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [usersRes, auditRes, healthRes] = await Promise.all([
        apiFetch<{ users: AdminUser[] }>('/api/admin/users'),
        apiFetch<{ entries: AuditEntry[] }>('/api/admin/audit'),
        apiFetch<HealthInfo>('/api/health'),
      ])
      setUsers(usersRes.users)
      setAudit(auditRes.entries)
      setHealth(healthRes)
      setPageError(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not load admin data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
  }, [users, search])

  const patchUser = async (target: AdminUser, body: Record<string, unknown>, success: string) => {
    setBusyId(target.id)
    setRowError(null)
    setNotice(null)
    try {
      const { user: updated } = await apiFetch<{ user: PublicUser }>(
        `/api/admin/users/${target.id}`,
        { method: 'PATCH', body },
      )
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? { ...u, ...updated, childrenCount: u.childrenCount } : u)),
      )
      setNotice(success)
      void load() // refresh audit trail
    } catch (err) {
      setRowError(err instanceof ApiError ? err.message : 'Update failed.')
    } finally {
      setBusyId(null)
    }
  }

  const viewAs = async (target: AdminUser) => {
    setRowError(null)
    try {
      await impersonate(target.id)
      navigate('/parent')
    } catch (err) {
      setRowError(err instanceof ApiError ? err.message : 'Could not start the support view.')
    }
  }

  const submitReset = async (e: FormEvent) => {
    e.preventDefault()
    const target = users.find((u) => u.id === resettingId)
    if (!target || resetValue.length < 8) {
      setRowError('Use at least 8 characters for the new password.')
      return
    }
    await patchUser(target, { password: resetValue }, `Password reset for ${target.email}.`)
    setResettingId(null)
    setResetValue('')
  }

  return (
    <DashboardShell
      items={navItems}
      title="User management"
      subtitle="Support, security and deployment health"
      user={{ name: user?.name ?? 'Super Admin', role: 'Super admin', tone: 'gold' }}
    >
      <div className="space-y-6">
        {pageError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {pageError}
          </Notice>
        )}
        {notice && <Notice tone="success">{notice}</Notice>}
        {rowError && (
          <Notice tone="warning" className="border-danger-500/40 bg-danger-500/10 text-danger-300">
            {rowError}
          </Notice>
        )}

        {/* ---------- Deployment health ---------- */}
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-mint-400" aria-hidden />
            <h2 className="font-display text-lg font-semibold text-fg">Deployment health</h2>
          </div>
          {health ? (
            <div className="flex flex-wrap gap-2.5">
              <Badge tone={health.environment === 'prod' ? 'mint' : 'sky'}>
                {health.environment === 'prod' ? 'Production' : 'Development'}
              </Badge>
              <Badge tone="brand">Region: {health.region}</Badge>
              <Badge tone={health.database === 'unconfigured' ? 'danger' : 'neutral'}>
                Database: {health.database}
              </Badge>
              <Badge tone="neutral">{health.service}</Badge>
            </div>
          ) : (
            <div className="h-7 w-48 animate-pulse rounded-lg bg-raised" />
          )}
          <p className="mt-3 text-xs text-subtle">
            Dev region runs locally on SQLite; the prod region runs on Vercel and needs a Turso
            connection (see .env.example).
          </p>
        </Card>

        {/* ---------- Users ---------- */}
        <Card flush>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-fg">All users</h2>
              <p className="text-sm text-muted">
                {users.length} {users.length === 1 ? 'account' : 'accounts'} · parents and admins
              </p>
            </div>
            <TextField
              label="Search users"
              placeholder="Name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" aria-hidden />}
              className="w-full sm:w-64"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-subtle">
                  <th className="px-6 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Learners</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-subtle">
                      Loading users…
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-subtle">
                      No users match “{search}”.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id
                    const busy = busyId === u.id
                    return (
                      <tr key={u.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} size="sm" tone={u.role === 'superadmin' ? 'gold' : 'brand'} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 truncate font-semibold text-fg">
                                {u.name}
                                {isSelf && (
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-subtle">
                                    you
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-subtle">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={roleTone[u.role]}>
                            {u.role === 'superadmin' ? 'Super admin' : 'Parent'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={u.status === 'active' ? 'mint' : 'danger'}>
                            {u.status === 'active' ? 'Active' : 'Suspended'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-fg">{u.childrenCount}</td>
                        <td className="px-4 py-3.5 text-xs text-subtle">
                          {formatDbTime(u.createdAt).split(',')[0]}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex flex-wrap justify-end gap-2">
                            {!isSelf && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => void viewAs(u)}
                                  disabled={busy}
                                  title={`Open the app exactly as ${u.name} sees it`}
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden />
                                  View as
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() =>
                                    void patchUser(
                                      u,
                                      { role: u.role === 'parent' ? 'superadmin' : 'parent' },
                                      `${u.email} is now ${u.role === 'parent' ? 'a super admin' : 'a parent'}.`,
                                    )
                                  }
                                >
                                  {u.role === 'parent' ? 'Make admin' : 'Make parent'}
                                </Button>
                                <Button
                                  variant={u.status === 'active' ? 'danger' : 'secondary'}
                                  size="sm"
                                  disabled={busy}
                                  onClick={() =>
                                    void patchUser(
                                      u,
                                      { status: u.status === 'active' ? 'suspended' : 'active' },
                                      `${u.email} ${u.status === 'active' ? 'suspended' : 're-activated'}.`,
                                    )
                                  }
                                >
                                  {u.status === 'active' ? 'Suspend' : 'Activate'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => {
                                    setResettingId(resettingId === u.id ? null : u.id)
                                    setResetValue('')
                                    setRowError(null)
                                  }}
                                >
                                  <KeyRound className="h-3.5 w-3.5" aria-hidden />
                                  Reset password
                                </Button>
                              </>
                            )}
                            {isSelf && (
                              <span className="text-xs text-subtle" title="Use the Profile page instead">
                                Use your profile page
                              </span>
                            )}
                          </div>
                          {resettingId === u.id && (
                            <form onSubmit={submitReset} className="mt-3 flex justify-end gap-2">
                              <TextField
                                label="New password"
                                type="password"
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                value={resetValue}
                                onChange={(e) => setResetValue(e.target.value)}
                                className="w-56"
                              />
                              <div className="flex items-end gap-2 pb-0.5">
                                <Button type="submit" size="sm" disabled={busyId === u.id}>
                                  {busyId === u.id ? 'Saving…' : 'Set'}
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setResettingId(null)}>
                                  Cancel
                                </Button>
                              </div>
                            </form>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* ---------- Audit trail ---------- */}
        <Card flush>
          <div className="border-b border-line p-6">
            <h2 className="font-display text-lg font-semibold text-fg">Support audit trail</h2>
            <p className="text-sm text-muted">Logins, role changes, password resets, support views.</p>
          </div>
          <ul className="divide-y divide-line/60">
            {audit.length === 0 ? (
              <li className="px-6 py-8 text-center text-sm text-subtle">No activity yet.</li>
            ) : (
              audit.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-6 py-3 text-sm">
                  <span className="w-40 shrink-0 text-xs text-subtle">
                    {formatDbTime(entry.created_at)}
                  </span>
                  <span className="font-semibold text-fg">
                    {actionLabels[entry.action] ?? entry.action}
                  </span>
                  <span className="text-muted">
                    {entry.actor_name ?? 'system'}
                    {entry.detail ? ` — ${entry.detail}` : ''}
                  </span>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </DashboardShell>
  )
}
