import { revokeCurrentSession } from '../_lib/auth.js'
import { methodNotAllowed, sendJson, type Handler, withErrors } from '../_lib/http.js'

/** POST /api/auth/logout — revokes the refresh token and clears the cookie. */
const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST'])
  await revokeCurrentSession(req, res)
  sendJson(res, 200, { ok: true })
}

export default withErrors(handler)
