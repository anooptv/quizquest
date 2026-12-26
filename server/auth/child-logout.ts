/**
 * POST /api/auth/child-logout — ends the kid's arcade session.
 * Revokes the presented `qq_ct` refresh token and clears the cookie.
 */
import { revokeCurrentChildSession } from '../_lib/childAuth.js'
import { sendJson, type Handler, withErrors } from '../_lib/http.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Allowed: POST' } })
  }
  await revokeCurrentChildSession(req, res)
  sendJson(res, 200, { ok: true })
}

export default withErrors(handler)
