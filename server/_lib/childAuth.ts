/**
 * Kid sessions (Phase 2c): issue / refresh / guard.
 *
 * Design (DESIGN-QUIZZES-PLAYGROUND §2.2):
 *  - child access tokens carry `role: 'child'` + `kind: 'child'` so they can
 *    never collide with a user id, and `requireUser` rejects them outright;
 *  - refresh tokens live in `child_refresh_tokens` with the same rotation +
 *    reuse-detection machinery as the parent table;
 *  - the cookie is SEPARATE from `qq_rt` (`qq_ct`), so a kid logging in on the
 *    family device never clobbers the parent's session (and vice versa).
 */
import {
  clearCookie,
  sendError,
  setCookie,
  type ApiRequest,
  type ApiResponse,
} from './http.js'
import { requireUser, type AuthContext } from './auth.js'
import { env } from './env.js'
import { getDb } from './db.js'
import {
  REFRESH_TTL_DAYS,
  hashRefreshToken,
  newRefreshToken,
  signAccessToken,
  verifyAccessToken,
  type AccessClaims,
} from './security.js'

export const CHILD_REFRESH_COOKIE = 'qq_ct'

export interface ChildRow {
  id: number
  parent_id: number
  name: string
  avatar: string
  color: string
  grade: string | null
  username: string | null
  password_enc: string | null
  login_enabled: number
  avatar_editable: number
  avatar_config: string
  xp: number
  coins: number
  streak: number
  streak_at: string | null
  created_at: string
  updated_at: string
}

export interface PublicChild {
  id: number
  name: string
  username: string | null
  avatar: string
  color: string
  grade: string | null
  xp: number
  coins: number
  streak: number
  avatarEditable: boolean
  avatarConfig: unknown
}

export interface ChildSessionPayload {
  child: PublicChild
  accessToken: string
}

export interface ChildAuthContext {
  child: ChildRow
  claims: AccessClaims
}

/** Minimal shape the play endpoints need from a signed-in kid. */
export function toPublicChild(row: ChildRow): PublicChild {
  let avatarConfig: unknown = {}
  try {
    const parsed: unknown = JSON.parse(row.avatar_config || '{}')
    if (parsed && typeof parsed === 'object') avatarConfig = parsed
  } catch {
    avatarConfig = {}
  }
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    avatar: row.avatar,
    color: row.color,
    grade: row.grade,
    xp: row.xp,
    coins: row.coins,
    streak: row.streak,
    avatarEditable: row.avatar_editable === 1,
    avatarConfig,
  }
}

/* --------------------------------- sessions -------------------------------- */

export async function issueChildSession(
  res: ApiResponse,
  child: ChildRow,
): Promise<ChildSessionPayload> {
  const db = await getDb()
  const { token, hash } = newRefreshToken()
  await db.run(
    `INSERT INTO child_refresh_tokens (child_id, token_hash, expires_at)
     VALUES (?, ?, datetime('now', '+${REFRESH_TTL_DAYS} days'))`,
    [child.id, hash],
  )
  setCookie(res, CHILD_REFRESH_COOKIE, token, {
    path: '/api',
    secure: env.cookieSecure,
    maxAgeSeconds: REFRESH_TTL_DAYS * 24 * 60 * 60,
  })

  const accessToken = await signAccessToken({
    sub: String(child.id),
    role: 'child',
    name: child.name,
    email: '',
    kind: 'child',
  })

  return { child: toPublicChild(child), accessToken }
}

/** Logout: revoke the presented kid refresh token and clear the cookie. */
export async function revokeCurrentChildSession(req: ApiRequest, res: ApiResponse): Promise<void> {
  const raw = req.cookies[CHILD_REFRESH_COOKIE]
  if (!raw) {
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return
  }
  const db = await getDb()
  await db.run('DELETE FROM child_refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)])
  clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
}

/**
 * Refresh flow with rotation for kid sessions — mirrors `rotateSession`:
 * rotated tokens are single-use, and replaying one revokes every session of
 * that child (theft response).
 */
export async function rotateChildSession(
  req: ApiRequest,
  res: ApiResponse,
): Promise<ChildSessionPayload | null> {
  const raw = req.cookies[CHILD_REFRESH_COOKIE]
  if (!raw) return null

  const db = await getDb()
  const row = await db.get<{
    id: number
    child_id: number
    expires_at: string
    rotated_at: string | null
  }>('SELECT * FROM child_refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)])

  if (!row) {
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  if (row.rotated_at) {
    await db.run('DELETE FROM child_refresh_tokens WHERE child_id = ?', [row.child_id])
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  if (new Date(`${row.expires_at.replace(' ', 'T')}Z`).getTime() < Date.now()) {
    await db.run('DELETE FROM child_refresh_tokens WHERE id = ?', [row.id])
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  const child = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [row.child_id])
  if (!child || child.login_enabled !== 1) {
    await db.run('DELETE FROM child_refresh_tokens WHERE child_id = ?', [row.child_id])
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  const rotated = await db.run(
    'UPDATE child_refresh_tokens SET rotated_at = CURRENT_TIMESTAMP WHERE id = ? AND rotated_at IS NULL',
    [row.id],
  )
  if (rotated.changes === 0) {
    clearCookie(res, CHILD_REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  return issueChildSession(res, child)
}

/* ---------------------------------- guards ---------------------------------- */

/**
 * Validates a Bearer kid token for `/api/play/*`.
 * Sends the error response and returns `null` when it fails. Parent tokens are
 * rejected too — the playground is kid-only, parents "view as" via impersonation.
 */
export async function requireChild(
  req: ApiRequest,
  res: ApiResponse,
): Promise<ChildAuthContext | null> {
  const header = req.headers.authorization
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    sendError(res, 401, 'auth_required', 'Sign in to play.')
    return null
  }
  const claims = await verifyAccessToken(header.slice(7).trim())
  if (!claims || claims.kind !== 'child' || claims.role !== 'child') {
    sendError(res, 401, 'invalid_session', 'Your play session is invalid. Sign in again.')
    return null
  }

  const db = await getDb()
  const child = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [Number(claims.sub)])
  if (!child || child.login_enabled !== 1) {
    sendError(res, 401, 'auth_required', 'This kid login is disabled. Ask your parent.')
    return null
  }

  const parent = await db.get<{ status: string }>('SELECT status FROM users WHERE id = ?', [child.parent_id])
  if (!parent || parent.status !== 'active') {
    sendError(res, 401, 'auth_required', 'This account is unavailable.')
    return null
  }

  return { child, claims }
}

/** Loads a learner the caller owns (owner parent, or non-impersonating superadmin). */
export async function loadOwnedChild(
  req: ApiRequest,
  res: ApiResponse,
): Promise<{ auth: AuthContext; child: ChildRow } | null> {
  const auth = await requireUser(req, res)
  if (!auth) return null

  const raw = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) {
    sendError(res, 400, 'invalid_id', 'Invalid learner id.')
    return null
  }

  const db = await getDb()
  const child = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [id])
  if (!child) {
    sendError(res, 404, 'not_found', 'Learner not found.')
    return null
  }

  const isOwner = child.parent_id === auth.user.id
  const isAdmin = auth.claims.role === 'superadmin' && !auth.claims.imp
  if (!isOwner && !isAdmin) {
    sendError(res, 403, 'forbidden', 'You can only manage your own learners.')
    return null
  }

  return { auth, child }
}
