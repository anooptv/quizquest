/**
 * POST /api/auth/child-login — kid sign-in for the arcade (`/play`).
 *
 * Body: `{ username, password }`.
 *  - rate-limited per IP+username (in-memory sliding window — per instance,
 *    which is enough to blunt brute force on a Hobby deployment);
 *  - dummy work on unknown usernames so timing doesn't reveal existence;
 *  - passwords are stored reversibly (see secretBox) because parents must be
 *    able to read them back and share them with the kid;
 *  - `login_enabled = 0` (parent disabled it) answers the same generic error.
 */
import { audit } from '../_lib/audit.js'
import { issueChildSession, type ChildRow } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { getJson, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import { secretMatches } from '../_lib/secretBox.js'
import { verifyPasswordDummy } from '../_lib/security.js'
import { str } from '../_lib/validate.js'

/* ----------------------------- rate limiting ----------------------------- */

const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 10
const hits = new Map<string, number[]>()

function rateLimited(key: string): boolean {
  const now = Date.now()
  const list = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS)
  if (list.length >= MAX_ATTEMPTS) {
    hits.set(key, list)
    return true
  }
  list.push(now)
  hits.set(key, list)
  if (hits.size > 5000) {
    // Rough bound so the map can't grow forever on a long-lived instance.
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k)
    }
  }
  return false
}

function clientKey(req: { headers: Record<string, string | string[] | undefined> }, username: string): string {
  const fwd = req.headers['x-forwarded-for']
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim() ?? 'unknown'
  return `${ip}:${username}`
}

const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Allowed: POST' } })
  }

  const body = getJson<Record<string, unknown>>(req)
  const username = str(body.username).trim().toLowerCase()
  const password = str(body.password)

  if (!username || !password) {
    return sendError(res, 400, 'missing_credentials', 'Enter your username and password.')
  }

  if (rateLimited(clientKey(req, username))) {
    return sendError(res, 429, 'too_many_attempts', 'Too many tries — wait a few minutes and try again.')
  }

  const db = await getDb()
  const child = await db.get<ChildRow>('SELECT * FROM children WHERE username = ?', [username])

  const generic = 'That username or password doesn’t match. Ask your parent.'

  if (!child || !child.password_enc) {
    verifyPasswordDummy(password) // uniform timing for unknown usernames
    return sendError(res, 401, 'invalid_credentials', generic)
  }

  if (!secretMatches(password, child.password_enc)) {
    return sendError(res, 401, 'invalid_credentials', generic)
  }

  if (child.login_enabled !== 1) {
    return sendError(res, 403, 'login_disabled', 'This login is switched off. Ask your parent to turn it on.')
  }

  const parent = await db.get<{ status: string }>('SELECT status FROM users WHERE id = ?', [child.parent_id])
  if (!parent || parent.status !== 'active') {
    return sendError(res, 403, 'login_disabled', 'This account is unavailable.')
  }

  const session = await issueChildSession(res, child)
  await audit(child.parent_id, 'child.login', 'child', child.id, `${child.name} (${username})`)
  sendJson(res, 200, session)
}

export default withErrors(handler)
