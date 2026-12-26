import {
  clearCookie,
  sendError,
  setCookie,
  type ApiRequest,
  type ApiResponse,
} from './http.js'
import { env } from './env.js'
import { getDb } from './db.js'
import {
  REFRESH_COOKIE,
  REFRESH_TTL_DAYS,
  hashPassword,
  hashRefreshToken,
  newRefreshToken,
  signAccessToken,
  verifyAccessToken,
  type AccessClaims,
  type Role,
} from './security.js'

/* ---------------------------------- types ---------------------------------- */

export interface UserRow {
  id: number
  email: string
  password_hash: string
  role: Role
  name: string
  status: 'active' | 'suspended'
  created_at: string
  updated_at: string
}

export interface PublicUser {
  id: number
  name: string
  email: string
  role: Role
  status: 'active' | 'suspended'
  createdAt: string
}

export interface AuthContext {
  /** Effective user (the impersonated parent while in a support session). */
  user: UserRow
  claims: AccessClaims
  /** Admin who started the support session, when impersonating. */
  impersonator: UserRow | null
}

export interface SessionPayload {
  user: PublicUser
  accessToken: string
  impersonating: boolean
  impersonatorName?: string
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
  }
}

/* --------------------------------- queries --------------------------------- */

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const db = await getDb()
  return db.get<UserRow>('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()])
}

export async function findUserById(id: number): Promise<UserRow | undefined> {
  const db = await getDb()
  return db.get<UserRow>('SELECT * FROM users WHERE id = ?', [id])
}

export async function revokeUserSessions(userId: number, exceptTokenId?: number): Promise<void> {
  const db = await getDb()
  if (exceptTokenId !== undefined) {
    await db.run('DELETE FROM refresh_tokens WHERE user_id = ? AND id != ?', [userId, exceptTokenId])
  } else {
    await db.run('DELETE FROM refresh_tokens WHERE user_id = ?', [userId])
  }
}

/* --------------------------- superadmin bootstrap --------------------------- */

/**
 * Creates the superadmin account from SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD
 * the first time someone logs in (dev convenience; prod seeds the same way).
 */
export async function ensureSuperadminSeed(): Promise<void> {
  const email = env.superadminEmail
  const password = env.superadminPassword
  if (!email || !password) return
  const db = await getDb()
  const existing = await db.get<{ id: number }>('SELECT id FROM users WHERE email = ?', [email])
  if (existing) return
  await db.run(
    "INSERT INTO users (email, password_hash, role, name, status) VALUES (?, ?, 'superadmin', 'Super Admin', 'active')",
    [email, hashPassword(password)],
  )
  console.log(`[auth] seeded superadmin account for ${email}`)
}

/* --------------------------------- sessions -------------------------------- */

export interface IssueSessionOptions {
  remember?: boolean
  impersonatorId?: number | null
}

export async function issueSession(
  res: ApiResponse,
  user: UserRow,
  opts: IssueSessionOptions = {},
): Promise<SessionPayload> {
  const db = await getDb()
  const { token, hash } = newRefreshToken()
  await db.run(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, impersonator_id)
     VALUES (?, ?, datetime('now', '+${REFRESH_TTL_DAYS} days'), ?)`,
    [user.id, hash, opts.impersonatorId ?? null],
  )
  setCookie(res, REFRESH_COOKIE, token, {
    path: '/api',
    secure: env.cookieSecure,
    ...(opts.remember === false ? {} : { maxAgeSeconds: REFRESH_TTL_DAYS * 24 * 60 * 60 }),
  })

  const impersonator = opts.impersonatorId ? await findUserById(opts.impersonatorId) : null
  const accessToken = await signAccessToken({
    sub: String(user.id),
    role: user.role,
    name: user.name,
    email: user.email,
    imp: impersonator ? String(impersonator.id) : undefined,
  })

  return {
    user: toPublicUser(user),
    accessToken,
    impersonating: Boolean(impersonator),
    ...(impersonator ? { impersonatorName: impersonator.name } : {}),
  }
}

/** Logout: revoke the presented refresh token and clear the cookie. */
export async function revokeCurrentSession(req: ApiRequest, res: ApiResponse): Promise<void> {
  const raw = req.cookies[REFRESH_COOKIE]
  if (!raw) {
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return
  }
  const db = await getDb()
  await db.run('DELETE FROM refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)])
  clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
}

/**
 * Refresh flow with rotation: the presented token is revoked and a new one is
 * issued. Presenting an already-rotated token is treated as theft and revokes
 * every session of that user.
 */
export async function rotateSession(req: ApiRequest, res: ApiResponse): Promise<SessionPayload | null> {
  const raw = req.cookies[REFRESH_COOKIE]
  if (!raw) return null

  const db = await getDb()
  const row = await db.get<{
    id: number
    user_id: number
    expires_at: string
    rotated_at: string | null
    impersonator_id: number | null
  }>('SELECT * FROM refresh_tokens WHERE token_hash = ?', [hashRefreshToken(raw)])

  if (!row) {
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  if (row.rotated_at) {
    // Reuse of a rotated token → assume compromise, kill all sessions.
    await revokeUserSessions(row.user_id)
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  if (new Date(`${row.expires_at.replace(' ', 'T')}Z`).getTime() < Date.now()) {
    await db.run('DELETE FROM refresh_tokens WHERE id = ?', [row.id])
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  const user = await findUserById(row.user_id)
  if (!user || user.status !== 'active') {
    await revokeUserSessions(row.user_id)
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  let impersonatorId: number | null = row.impersonator_id
  if (impersonatorId !== null) {
    const impersonator = await findUserById(impersonatorId)
    if (!impersonator || impersonator.status !== 'active' || impersonator.role !== 'superadmin') {
      await revokeUserSessions(row.user_id)
      clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
      return null
    }
  }

  // Atomic-ish rotation: only one concurrent refresh may claim the token.
  const rotated = await db.run(
    "UPDATE refresh_tokens SET rotated_at = CURRENT_TIMESTAMP WHERE id = ? AND rotated_at IS NULL",
    [row.id],
  )
  if (rotated.changes === 0) {
    clearCookie(res, REFRESH_COOKIE, { path: '/api', secure: env.cookieSecure })
    return null
  }

  return issueSession(res, user, { remember: true, impersonatorId })
}

/* --------------------------------- guards ---------------------------------- */

async function authenticate(req: ApiRequest): Promise<{ claims: AccessClaims } | { error: { status: number; code: string; message: string } }> {
  const header = req.headers.authorization
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    return { error: { status: 401, code: 'auth_required', message: 'Sign in to continue.' } }
  }
  const claims = await verifyAccessToken(header.slice(7).trim())
  if (!claims) {
    return { error: { status: 401, code: 'auth_required', message: 'Your session is invalid. Sign in again.' } }
  }

  // Kid sessions are valid — but only for /api/play/* (see requireChild).
  // Every parent/admin endpoint rejects them outright.
  if (claims.kind === 'child' || claims.role === 'child') {
    return {
      error: {
        status: 403,
        code: 'child_session',
        message: 'This is a kid account — parent sign-in required for this page.',
      },
    }
  }

  const user = await findUserById(Number(claims.sub))
  if (!user || user.status !== 'active') {
    return { error: { status: 401, code: 'auth_required', message: 'Your account is unavailable.' } }
  }

  if (claims.imp) {
    const impersonator = await findUserById(Number(claims.imp))
    if (!impersonator || impersonator.status !== 'active' || impersonator.role !== 'superadmin') {
      return { error: { status: 401, code: 'invalid_session', message: 'The support session ended.' } }
    }
  }

  return { claims }
}

/**
 * Validates the Bearer access token and loads fresh user data.
 * Sends an appropriate error response and returns `null` when it fails.
 */
export async function requireUser(req: ApiRequest, res: ApiResponse): Promise<AuthContext | null> {
  const result = await authenticate(req)
  if ('error' in result) {
    sendError(res, result.error.status, result.error.code, result.error.message)
    return null
  }
  const claims = result.claims
  const user = await findUserById(Number(claims.sub))
  if (!user) {
    sendError(res, 401, 'auth_required', 'Sign in to continue.')
    return null
  }
  const impersonator = claims.imp ? ((await findUserById(Number(claims.imp))) ?? null) : null
  return { user, claims, impersonator }
}

/** Like `requireUser`, but demands a superadmin who is NOT impersonating. */
export async function requireSuperadmin(req: ApiRequest, res: ApiResponse): Promise<AuthContext | null> {
  const auth = await requireUser(req, res)
  if (!auth) return null
  if (auth.claims.role !== 'superadmin' || auth.claims.imp) {
    sendError(res, 403, 'forbidden', 'Super admin access required.')
    return null
  }
  return auth
}
