import { audit } from '../_lib/audit.js'
import { ensureSuperadminSeed, findUserByEmail, issueSession } from '../_lib/auth.js'
import { getJson, methodNotAllowed, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import { verifyPassword, verifyPasswordDummy } from '../_lib/security.js'
import { EMAIL_RE, str } from '../_lib/validate.js'

/** POST /api/auth/login — parent or superadmin. Children never log in. */
const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])

  await ensureSuperadminSeed()

  const body = getJson<{ email?: unknown; password?: unknown; remember?: unknown }>(req)
  const email = str(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const remember = body.remember !== false

  if (!EMAIL_RE.test(email) || !password) {
    return sendError(res, 401, 'invalid_credentials', 'Email or password is incorrect.')
  }

  const user = await findUserByEmail(email)
  const ok = user ? verifyPassword(password, user.password_hash) : (verifyPasswordDummy(password), false)

  if (!user || !ok) {
    return sendError(res, 401, 'invalid_credentials', 'Email or password is incorrect.')
  }
  if (user.status !== 'active') {
    return sendError(
      res,
      403,
      'account_suspended',
      'This account is suspended. Contact support if you think this is a mistake.',
    )
  }

  await audit(user.id, 'user.login', 'user', user.id, email)
  const session = await issueSession(res, user, { remember })
  sendJson(res, 200, session)
}

export default withErrors(handler)
