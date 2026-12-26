/**
 * Kid-side auth context for the arcade (`/play`).
 *
 * Deliberately separate from the parent `AuthProvider`: two tokens, two
 * cookies, two providers — a kid signing in on the family tablet never
 * replaces the parent's session in the same browser.
 */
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
  childAuthApi,
  onChildAuthLost,
  refreshChildSession,
  setChildAccessToken,
  type ChildSessionPayload,
  type PublicChild,
} from './api'

type ChildStatus = 'loading' | 'guest' | 'auth'

interface ChildAuthValue {
  status: ChildStatus
  child: PublicChild | null
  login: (input: { username: string; password: string }) => Promise<PublicChild>
  logout: () => Promise<void>
  /** Applies a fresh kid session (after avatar edits, refresh, …). */
  applySession: (session: ChildSessionPayload) => void
  /** Updates the cached kid after a PATCH (avatar save, XP award, …). */
  updateChild: (child: PublicChild) => void
}

const ChildAuthContext = createContext<ChildAuthValue | null>(null)

export function ChildAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ChildStatus>('loading')
  const [child, setChild] = useState<PublicChild | null>(null)

  const applySession = useCallback((session: ChildSessionPayload) => {
    setChildAccessToken(session.accessToken)
    setChild(session.child)
    setStatus('auth')
  }, [])

  const clearSession = useCallback(() => {
    setChildAccessToken(null)
    setChild(null)
    setStatus('guest')
  }, [])

  // Bootstrap: recover the kid session from the `qq_ct` refresh cookie.
  useEffect(() => {
    onChildAuthLost(clearSession)
    let cancelled = false
    void refreshChildSession().then((session) => {
      if (cancelled) return
      if (session) applySession(session)
      else setStatus('guest')
    })
    return () => {
      cancelled = true
      onChildAuthLost(null)
    }
  }, [applySession, clearSession])

  const login = useCallback<ChildAuthValue['login']>(
    async (input) => {
      const session = await childAuthApi.login(input)
      applySession(session)
      return session.child
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    await childAuthApi.logout()
    clearSession()
  }, [clearSession])

  const updateChild = useCallback((next: PublicChild) => setChild(next), [])

  const value = useMemo<ChildAuthValue>(
    () => ({ status, child, login, logout, applySession, updateChild }),
    [status, child, login, logout, applySession, updateChild],
  )

  return <ChildAuthContext.Provider value={value}>{children}</ChildAuthContext.Provider>
}

export function useChildAuth(): ChildAuthValue {
  const ctx = useContext(ChildAuthContext)
  if (!ctx) throw new Error('useChildAuth must be used inside <ChildAuthProvider>')
  return ctx
}
