import { requireSuperadmin } from '../_lib/auth.js'
import { getDb } from '../_lib/db.js'
import { methodNotAllowed, sendJson, type Handler, withErrors } from '../_lib/http.js'

export interface AdminChildRow {
  id: number
  parent_id: number
  name: string
  avatar: string
  color: string
  grade: string | null
  created_at: string
  parent_name: string
  parent_email: string
}

/** GET /api/admin/children — every learner with its parent (mapping view). */
const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  const auth = await requireSuperadmin(req, res)
  if (!auth) return

  const db = await getDb()
  const children = await db.all<AdminChildRow>(
    `SELECT c.*, u.name AS parent_name, u.email AS parent_email
       FROM children c
       JOIN users u ON u.id = c.parent_id
      ORDER BY c.created_at DESC, c.id DESC`,
  )

  sendJson(res, 200, { children })
}

export default withErrors(handler)
