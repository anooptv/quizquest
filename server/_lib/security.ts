import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { env } from './env.js'

/* -------------------------------- passwords -------------------------------- */

const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LEN = 64

/** `scrypt$<salt-b64>$<hash-b64>` */
export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, saltB64, hashB64] = stored.split('$')
    if (scheme !== 'scrypt' || !saltB64 || !hashB64) return false
    const salt = Buffer.from(saltB64, 'base64')
    const expected = Buffer.from(hashB64, 'base64')
    const actual = scryptSync(password, salt, expected.length, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P })
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

/** Fixed hash used to keep login timing uniform when an email doesn't exist. */
let dummyHash: string | null = null
export function verifyPasswordDummy(password: string): void {
  if (!dummyHash) dummyHash = hashPassword('dummy-password-for-timing-equalisation')
  verifyPassword(password, dummyHash)
}

/* ------------------------------- access tokens ------------------------------- */

export type Role = 'parent' | 'superadmin' | 'child'

export interface AccessClaims {
  /** Effective user id (the impersonated parent while in a support session). */
  sub: string
  role: Role
  name: string
  email: string
  /** Admin id when this session is an impersonation ("view as") session. */
  imp?: string
  /**
   * `child` marks a kid session (issued by /api/auth/child-login). Guards rely
   * on this so a child id can never be treated as a user id, and child tokens
   * are rejected by every parent/admin endpoint.
   */
  kind?: 'user' | 'child'
}

const ACCESS_TOKEN_TTL = '15m'

function secretKey(): Uint8Array {
  return new TextEncoder().encode(env.authSecret)
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({
    role: claims.role,
    name: claims.name,
    email: claims.email,
    imp: claims.imp,
    kind: claims.kind ?? 'user',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setIssuer('quizquest')
    .setAudience('quizquest-app')
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(secretKey())
}

export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { issuer: 'quizquest', audience: 'quizquest-app' })
    if (!payload.sub) return null
    const role = payload.role
    if (role !== 'parent' && role !== 'superadmin' && role !== 'child') return null
    const kind = payload.kind === 'child' ? 'child' : 'user'
    // Defence in depth: role and kind must agree.
    if (kind === 'child' && role !== 'child') return null
    if (kind === 'user' && role === 'child') return null
    return {
      sub: payload.sub,
      role,
      name: String(payload.name ?? ''),
      email: String(payload.email ?? ''),
      imp: payload.imp ? String(payload.imp) : undefined,
      kind,
    }
  } catch {
    return null
  }
}

/* ------------------------------ refresh tokens ------------------------------ */

export const REFRESH_COOKIE = 'qq_rt'
export const REFRESH_TTL_DAYS = 30

export interface RefreshToken {
  token: string
  hash: string
}

export function newRefreshToken(): RefreshToken {
  const token = randomBytes(32).toString('hex')
  return { token, hash: hashRefreshToken(token) }
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function refreshExpirySql(): string {
  // SQLite-compatible: current UTC time + N days.
  return `datetime('now', '+${REFRESH_TTL_DAYS} days')`
}
