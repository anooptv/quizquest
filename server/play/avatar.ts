/**
 * PATCH /api/play/avatar — the kid saves their own avatar config.
 * Blocked when the parent has locked avatar editing (`avatar_editable = 0`).
 *
 * The config is a flat JSON object of short string values rendered by the
 * client's SVG avatar (body colour, hat, face…). Kept deliberately boring:
 * object-only, ≤ 20 keys, each value ≤ 40 chars, whole payload ≤ 2 KB.
 */
import { audit } from '../_lib/audit.js'
import { requireChild } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'PATCH') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: PATCH')
  }
  const auth = await requireChild(req, res)
  if (!auth) return
  const { child } = auth

  if (child.avatar_editable !== 1) {
    return sendError(res, 403, 'avatar_locked', 'Your parent has locked avatar editing.')
  }

  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {}
  const config: Record<string, string> = {}
  const keys = Object.keys(body)
  if (keys.length === 0 || keys.length > 20) {
    return sendError(res, 400, 'invalid_avatar', 'Avatar config looks wrong — try again.')
  }
  for (const key of keys) {
    const value = body[key]
    if (typeof value !== 'string' || value.length > 40 || value.length === 0) {
      return sendError(res, 400, 'invalid_avatar', 'Avatar config looks wrong — try again.')
    }
    if (!/^[a-zA-Z0-9_-]{1,24}$/.test(key)) {
      return sendError(res, 400, 'invalid_avatar', 'Avatar config looks wrong — try again.')
    }
    config[key] = value
  }

  const json = JSON.stringify(config)
  if (json.length > 2048) {
    return sendError(res, 400, 'invalid_avatar', 'Avatar config is too large.')
  }

  const db = await getDb()
  await db.run('UPDATE children SET avatar_config = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
    json,
    child.id,
  ])
  await audit(child.parent_id, 'child.avatar_updated', 'child', child.id, `${child.name}: ${json}`)
  sendJson(res, 200, { avatarConfig: config })
}

export default withErrors(handler)
