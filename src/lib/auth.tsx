import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  apiFetch,
  authApi,
  onAuthLost,
  refreshSession,
  setAccessToken,
  type PublicUser,
  type SessionPayload,
} from './api'

type AuthStatus = 'loading' | 'guest' | 'auth'

interface AuthValue {
  status: AuthStatus
  user: PublicUser | null
  /** True while a superadmin is using a "view as" support session. */
  impersonating: boolean
  impersonatorName: string | null
  login: (input: { email: string; password: string; remember?: boolean }) => Promise<PublicUser>
  register: (input: { name: string; email: string; password: string }) => Promise<PublicUser>
  logout: () => Promise<void>
  impersonate: (userId: number) => Promise<void>
  exitImpersonation: () => Promise<void>
  /** Applies a fresh session payload (after profile edits, impersonation, …). */
  applySession: (session: SessionPayload) => void
  /** Updates the cached user after a profile PATCH. */
  updateUser: (user: PublicUser) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<PublicUser | null>(null)
  const [impersonating, setImpersonating] = useState(false)
  const [impersonatorName, setImpersonatorName] = useState<string | null>(null)

  const applySession = useCallback((session: SessionPayload) => {
    setAccessToken(session.accessToken)
    setUser(session.user)
    setImpersonating(session.impersonating)
    setImpersonatorName(session.impersonatorName ?? null)
    setStatus('auth')
  }, [])

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setImpersonating(false)
    setImpersonatorName(null)
    setStatus('guest')
  }, [])

  // Bootstrap: recover the session from the httpOnly refresh cookie.
  useEffect(() => {
    onAuthLost(clearSession)
    let cancelled = false
    void refreshSession().then((session) => {
      if (cancelled) return
      if (session) applySession(session)
      else setStatus('guest')
    })
    return () => {
      cancelled = true
      onAuthLost(null)
    }
  }, [applySession, clearSession])

  const login = useCallback<AuthValue['login']>(
    async (input) => {
      const session = await authApi.login(input)
      applySession(session)
      return session.user
    },
    [applySession],
  )

  const register = useCallback<AuthValue['register']>(
    async (input) => {
      const session = await authApi.register(input)
      applySession(session)
      return session.user
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    await authApi.logout()
    clearSession()
  }, [clearSession])

  const impersonate = useCallback<AuthValue['impersonate']>(
    async (userId) => {
      const session = await apiFetch<SessionPayload>('/api/admin/impersonate', {
        method: 'POST',
        body: { userId },
      })
      applySession(session)
    },
    [applySession],
  )

  const exitImpersonation = useCallback<AuthValue['exitImpersonation']>(async () => {
    const session = await apiFetch<SessionPayload>('/api/admin/impersonate/exit', { method: 'POST' })
    applySession(session)
  }, [applySession])

  const updateUser = useCallback((next: PublicUser) => setUser(next), [])

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      impersonating,
      impersonatorName,
      login,
      register,
      logout,
      impersonate,
      exitImpersonation,
      applySession,
      updateUser,
    }),
    [
      status,
      user,
      impersonating,
      impersonatorName,
      login,
      register,
      logout,
      impersonate,
      exitImpersonation,
      applySession,
      updateUser,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
