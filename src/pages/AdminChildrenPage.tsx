import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowRightLeft, Search, ShieldCheck, Users } from 'lucide-react'
import DashboardShell, { type DashNavItem } from '@/components/dashboard/DashboardShell'
import Avatar, { type AvatarTone } from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { TextField } from '@/components/ui/Input'
import Notice from '@/components/ui/Notice'
import { ApiError, apiFetch, type AdminChild, type PublicUser } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { cn, formatDbTime } from '@/lib/utils'

type AdminUser = PublicUser & { childrenCount: number }

const navItems: DashNavItem[] = [
  { label: 'Users & security', icon: ShieldCheck, to: '/admin' },
  { label: 'Learners & mapping', icon: Users, active: true, to: '/admin/children' },
]

function asTone(color: string): AvatarTone {
  const tones: AvatarTone[] = ['brand', 'gold', 'mint', 'sky', 'rose']
  return tones.includes(color as AvatarTone) ? (color as AvatarTone) : 'brand'
}

export default function AdminChildrenPage() {
  const { user } = useAuth()

  const [children, setChildren] = useState<AdminChild[]>([])
  const [parents, setParents] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const [reassignId, setReassignId] = useState<number | null>(null)
  const [reassignValue, setReassignValue] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [rowError, setRowError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [childrenRes, usersRes] = await Promise.all([
        apiFetch<{ children: AdminChild[] }>('/api/admin/children'),
        apiFetch<{ users: AdminUser[] }>('/api/admin/users'),
      ])
      setChildren(childrenRes.children)
      setParents(usersRes.users.filter((u) => u.role === 'parent'))
      setPageError(null)
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Could not load learner mapping.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filteredChildren = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return children
    return children.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.parent_name.toLowerCase().includes(q) ||
        c.parent_email.toLowerCase().includes(q),
    )
  }, [children, search])

  const submitReassign = async (e: FormEvent) => {
    e.preventDefault()
    const child = children.find((c) => c.id === reassignId)
    if (!child || !reassignValue) return

    const parentId = Number(reassignValue)
    const newParent = parents.find((p) => p.id === parentId)
    if (!child || !newParent) return

    setBusyId(child.id)
    setRowError(null)
    setNotice(null)
    try {
      await apiFetch(`/api/children/${child.id}`, { method: 'PATCH', body: { parentId } })
      setChildren((prev) =>
        prev.map((c) =>
          c.id === child.id
            ? { ...c, parent_id: parentId, parent_name: newParent.name, parent_email: newParent.email }
            : c,
        ),
      )
      setNotice(`“${child.name}” now belongs to ${newParent.email}.`)
      setReassignId(null)
      setReassignValue('')
    } catch (err) {
      setRowError(err instanceof ApiError ? err.message : 'Could not reassign the learner.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardShell
      items={navItems}
      title="Learners & mapping"
      subtitle="Check and correct which parent owns each learner profile"
      user={{ name: user?.name ?? 'Super Admin', role: 'Super admin', tone: 'gold' }}
    >
      <div className="space-y-6">
        <Notice tone="info">
          <strong className="font-bold">Mapping fixes:</strong> move a learner to the correct parent
          account when a profile was created under the wrong family. Every change is audited.
        </Notice>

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

        <Card flush>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-fg">
                {children.length} {children.length === 1 ? 'learner' : 'learners'}
              </h2>
              <p className="text-sm text-muted">Every learner profile and its parent account.</p>
            </div>
            <TextField
              label="Search learners"
              placeholder="Learner or parent…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" aria-hidden />}
              className="w-full sm:w-64"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-subtle">
                  <th className="px-6 py-3 font-semibold">Learner</th>
                  <th className="px-4 py-3 font-semibold">Parent account</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-6 py-3 text-right font-semibold">Reassign</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-subtle">
                      Loading learners…
                    </td>
                  </tr>
                ) : filteredChildren.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-subtle">
                      {children.length === 0 ? 'No learners yet.' : `No matches for “${search}”.`}
                    </td>
                  </tr>
                ) : (
                  filteredChildren.map((child) => (
                    <tr key={child.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={child.name}
                            emoji={child.avatar}
                            tone={asTone(child.color)}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-fg">{child.name}</p>
                            <p className="text-xs text-subtle">{child.grade ?? 'No grade set'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="truncate font-medium text-fg">{child.parent_name}</p>
                        <p className="truncate text-xs text-subtle">{child.parent_email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-subtle">
                        {formatDbTime(child.created_at).split(',')[0]}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex justify-end">
                          {reassignId === child.id ? (
                            <form onSubmit={submitReassign} className="flex items-end gap-2">
                              <div>
                                <label
                                  htmlFor={`reassign-${child.id}`}
                                  className="mb-1 block text-xs font-semibold text-subtle"
                                >
                                  New parent
                                </label>
                                <select
                                  id={`reassign-${child.id}`}
                                  value={reassignValue}
                                  onChange={(e) => setReassignValue(e.target.value)}
                                  className="h-9 rounded-lg border border-line bg-raised px-3 text-sm text-fg focus:border-brand-500/60 focus:outline-none"
                                >
                                  <option value="">Choose a parent…</option>
                                  {parents
                                    .filter((p) => p.id !== child.parent_id)
                                    .map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name} ({p.email})
                                      </option>
                                    ))}
                                </select>
                              </div>
                              <Button
                                type="submit"
                                size="sm"
                                disabled={!reassignValue || busyId === child.id}
                              >
                                {busyId === child.id ? 'Moving…' : 'Move'}
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setReassignId(null)}>
                                Cancel
                              </Button>
                            </form>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setReassignId(child.id)
                                setReassignValue('')
                                setRowError(null)
                              }}
                              title="Move this learner to a different parent account"
                              className={cn(busyId === child.id && 'opacity-60')}
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden />
                              Reassign
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-lg font-semibold text-fg">Parent accounts</h2>
          <div className="flex flex-wrap gap-2.5">
            {parents.length === 0 ? (
              <p className="text-sm text-subtle">No parent accounts yet.</p>
            ) : (
              parents.map((p) => (
                <Badge key={p.id} tone="neutral">
                  {p.name} · {p.childrenCount} {p.childrenCount === 1 ? 'learner' : 'learners'}
                </Badge>
              ))
            )}
          </div>
        </Card>
      </div>
    </DashboardShell>
  )
}
