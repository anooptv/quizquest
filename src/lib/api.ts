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
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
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

/* ------------------------------- quiz types ------------------------------- */

export interface QuizThemeQuestion {
  question: string
  choices: string[]
  answerIndex: number
  points: number
}

export interface QuizTheme {
  id: number
  key: string
  name: string
  tagline: string
  icon: string
  tone: string
  sort: number
  questions: QuizThemeQuestion[]
}

export type QuizStatus = 'draft' | 'published' | 'archived'

export interface QuizListItem {
  id: number
  title: string
  description: string
  status: QuizStatus
  time_limit_sec: number
  pass_percent: number
  created_at: string
  updated_at: string
  theme_key: string | null
  theme_name: string | null
  theme_icon: string | null
  question_count: number
  assigned_count: number
}

export interface QuizSettings {
  id: number
  title: string
  description: string
  status: QuizStatus
  timeLimitSec: number
  shuffleQuestions: boolean
  shuffleChoices: boolean
  passPercent: number
  allowRetake: boolean
  themeId: number | null
  createdAt: string
  updatedAt: string
}

export interface QuizQuestion {
  id?: number
  position?: number
  question: string
  choices: string[]
  answerIndex: number
  points: number
  timeSec: number | null
}

export interface QuizEditorPayload {
  quiz: QuizSettings
  questions: QuizQuestion[]
  assignments: number[]
}

export interface QuizCreateInput {
  source: 'blank' | 'template'
  themeKey?: string
  title: string
  description?: string
  timeLimitSec?: number
  shuffleQuestions?: boolean
  shuffleChoices?: boolean
  passPercent?: number
  allowRetake?: boolean
  status?: QuizStatus
}

export interface QuizCsvResult {
  dryRun?: boolean
  imported?: number
  importable?: number
  total: number
  issues: { line: number; message: string }[]
}

export interface QuizAttempt {
  id: number
  childId: number
  childName: string | null
  childAvatar: string | null
  childColor: string | null
  startedAt: string
  submittedAt: string | null
  durationSec: number | null
  correct: number
  total: number
  scorePercent: number
  xpEarned: number
  timedOut: boolean
}

export interface QuizAttemptsPayload {
  attempts: QuizAttempt[]
  notStarted: { childId: number; name: string; avatar: string; color: string }[]
}

export const themesApi = {
  list: () => apiFetch<{ themes: QuizTheme[] }>('/api/themes'),
}

export const quizzesApi = {
  list: () => apiFetch<{ quizzes: QuizListItem[] }>('/api/quizzes'),
  create: (input: QuizCreateInput) =>
    apiFetch<{ quiz: QuizSettings; questionCount: number }>('/api/quizzes', { method: 'POST', body: input }),
  get: (id: number) => apiFetch<QuizEditorPayload>(`/api/quizzes/${id}`),
  update: (
    id: number,
    input: Partial<{
      title: string
      description: string
      timeLimitSec: number
      shuffleQuestions: boolean
      shuffleChoices: boolean
      passPercent: number
      allowRetake: boolean
      status: QuizStatus
    }>,
  ) => apiFetch<{ quiz: QuizSettings }>(`/api/quizzes/${id}`, { method: 'PATCH', body: input }),
  remove: (id: number) => apiFetch<{ ok: true }>(`/api/quizzes/${id}`, { method: 'DELETE' }),
  saveQuestions: (id: number, questions: QuizQuestion[]) =>
    apiFetch<{ count: number }>(`/api/quizzes/${id}/questions`, { method: 'PUT', body: { questions } }),
  addQuestion: (id: number, question: Omit<QuizQuestion, 'id' | 'position'>) =>
    apiFetch<{ id: number }>(`/api/quizzes/${id}/questions`, { method: 'POST', body: question }),
  deleteQuestion: (id: number, questionId: number) =>
    apiFetch<{ ok: true }>(`/api/quizzes/${id}/questions?qid=${questionId}`, { method: 'DELETE' }),
  importCsv: (id: number, csv: string, dryRun = false) =>
    apiFetch<QuizCsvResult>(`/api/quizzes/${id}/import`, { method: 'POST', body: { csv, dryRun } }),
  assign: (id: number, childIds: number[]) =>
    apiFetch<{ assigned: number[] }>(`/api/quizzes/${id}/assign`, { method: 'POST', body: { childIds } }),
  attempts: (id: number, childId?: number) =>
    apiFetch<QuizAttemptsPayload>(`/api/quizzes/${id}/attempts${childId ? `?childId=${childId}` : ''}`),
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
