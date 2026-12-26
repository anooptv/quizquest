/**
 * POST /api/auth/child-refresh — exchanges the `qq_ct` cookie for a fresh kid
 * access token (rotation; replay of a rotated token revokes the child's
 * sessions). Kept separate from /api/auth/refresh so parent and kid sessions
 * can coexist on the same browser.
 */
import { rotateChildSession } from '../_lib/childAuth.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Allowed: POST' } })
  }
  const session = await rotateChildSession(req, res)
  if (!session) return sendError(res, 401, 'no_session', 'No kid session.')
  sendJson(res, 200, session)
}

export default withErrors(handler)
