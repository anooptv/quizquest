import { requireSuperadmin, toPublicUser, type UserRow } from '../_lib/auth.js'
import { getDb } from '../_lib/db.js'
import { methodNotAllowed, sendJson, type Handler, withErrors } from '../_lib/http.js'

export interface AdminUserRow extends UserRow {
  children_count: number
}

/** GET /api/admin/users — full user list with learner counts (superadmin). */
const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  const auth = await requireSuperadmin(req, res)
  if (!auth) return

  const db = await getDb()
  const users = await db.all<AdminUserRow>(
    `SELECT u.*, (SELECT COUNT(*) FROM children c WHERE c.parent_id = u.id) AS children_count
       FROM users u
      ORDER BY u.created_at DESC, u.id DESC`,
  )

  sendJson(res, 200, {
    users: users.map((u) => ({
      ...toPublicUser(u),
      childrenCount: u.children_count,
    })),
  })
}

export default withErrors(handler)
