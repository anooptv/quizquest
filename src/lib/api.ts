/**
 * Tiny API client for the QuizQuest serverless API.
 *
 * Access tokens live in memory only; the refresh token is an httpOnly cookie
 * set by the API, so a page reload recovers the session via POST /api/auth/refresh.
 */

export interface PublicUser {
  id: number
  name: string
  email: string
  role: 'parent' | 'superadmin'
  status: 'active' | 'suspended'
  createdAt: string
}

export interface SessionPayload {
  user: PublicUser
  accessToken: string
  impersonating: boolean
  impersonatorName?: string
}

export interface Child {
  id: number
  parent_id: number
  name: string
  avatar: string
  color: string
  grade: string | null
  created_at: string
  updated_at: string
}

export interface AdminChild extends Child {
  parent_name: string
  parent_email: string
}

export interface AuditEntry {
  id: number
  actor_id: number | null
  action: string
  target_type: string | null
  target_id: string | null
  detail: string | null
  created_at: string
  actor_name: string | null
  actor_email: string | null
}

export interface HealthInfo {
  ok: boolean
  service: string
  environment: 'dev' | 'prod'
  region: string
  database: 'sqlite' | 'turso' | 'unconfigured'
  time: string
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

let accessToken: string | null = null
let authLostHandler: (() => void) | null = null
let refreshInFlight: Promise<SessionPayload | null> | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

/** Registered by AuthProvider so a failed refresh can flip the app to guest. */
export function onAuthLost(handler: (() => void) | null): void {
  authLostHandler = handler
}

async function postSession(url: string, body?: unknown): Promise<SessionPayload | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
    })
    if (!res.ok) return null
    const data = (await res.json()) as SessionPayload
    accessToken = data.accessToken
    return data
  } catch {
    return null
  }
}

/**
 * Exchanges the refresh cookie for a new access token.
 * Single-flight: concurrent callers (React StrictMode, parallel requests)
 * share one rotation instead of racing each other's token.
 */
export function refreshSession(): Promise<SessionPayload | null> {
  if (!refreshInFlight) {
    refreshInFlight = postSession('/api/auth/refresh').finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

interface ApiInit {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

/** Fetch wrapper with automatic one-shot refresh-and-retry on 401. */
export async function apiFetch<T>(path: string, init: ApiInit = {}): Promise<T> {
  const doFetch = () =>
    fetch(path, {
      method: init.method ?? 'GET',
      headers: {
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: 'include',
    })

  let res = await doFetch()

  if (res.status === 401) {
    const session = await refreshSession()
    if (session) {
      res = await doFetch()
    } else {
      accessToken = null
      authLostHandler?.()
    }
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } } | null)?.error
    throw new ApiError(
      res.status,
      err?.code ?? 'request_failed',
      err?.message ?? `Request failed (${res.status}).`,
    )
  }
  return data as T
}

/* --------------------------- convenience wrappers --------------------------- */

export const authApi = {
  login: (input: { email: string; password: string; remember?: boolean }) =>
    apiFetch<SessionPayload>('/api/auth/login', { method: 'POST', body: input }),
  register: (input: { name: string; email: string; password: string }) =>
    apiFetch<SessionPayload>('/api/auth/register', { method: 'POST', body: input }),
  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {
      // Network errors on logout are harmless — the cookie dies with the server anyway.
    }
  },
}

export const childrenApi = {
  list: () => apiFetch<{ children: Child[] }>('/api/children'),
  create: (input: { name: string; avatar: string; color: string; grade?: string | null }) =>
    apiFetch<{ child: Child }>('/api/children', { method: 'POST', body: input }),
  update: (id: number, input: Partial<{ name: string; avatar: string; color: string; grade: string | null }>) =>
    apiFetch<{ child: Child }>(`/api/children/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) =>
    apiFetch<{ ok: true }>(`/api/children/${id}`, { method: 'DELETE' }),
}
