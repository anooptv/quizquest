import { audit } from '../_lib/audit.js'
import {
  ensureSuperadminSeed,
  findUserByEmail,
  findUserById,
  issueSession,
  toPublicUser,
} from '../_lib/auth.js'
import { getDb } from '../_lib/db.js'
import { env } from '../_lib/env.js'
import { getJson, methodNotAllowed, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import { hashPassword } from '../_lib/security.js'
import { EMAIL_RE, isValidName, isValidPassword, str } from '../_lib/validate.js'

/** POST /api/auth/register — creates a parent account (children never sign up). */
const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  await ensureSuperadminSeed()

  const body = getJson<{ name?: unknown; email?: unknown; password?: unknown }>(req)
  const name = str(body.name)
  const email = str(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''

  if (!isValidName(name)) {
    return sendError(res, 400, 'invalid_name', 'Enter a name between 2 and 80 characters.')
  }
  if (!EMAIL_RE.test(email)) {
    return sendError(res, 400, 'invalid_email', 'That email doesn’t look right.')
  }
  if (!isValidPassword(password)) {
    return sendError(res, 400, 'invalid_password', 'Use at least 8 characters.')
  }
  if (env.superadminEmail && email === env.superadminEmail) {
    return sendError(res, 403, 'reserved_email', 'That email address is reserved.')
  }

  const existing = await findUserByEmail(email)
  if (existing) {
    return sendError(res, 409, 'email_taken', 'An account with that email already exists.')
  }

  const db = await getDb()
  const result = await db.run(
    "INSERT INTO users (email, password_hash, role, name, status) VALUES (?, ?, 'parent', ?, 'active')",
    [email, hashPassword(password), name],
  )

  const user = await findUserById(result.lastInsertRowid)
  if (!user) return sendError(res, 500, 'internal_error', 'Could not create the account.')

  await audit(user.id, 'user.register', 'user', user.id, email)
  const session = await issueSession(res, user, { remember: true })
  sendJson(res, 201, { ...session, user: toPublicUser(user) })
}

export default withErrors(handler)
