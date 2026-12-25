import { requireSuperadmin } from '../_lib/auth.js'
import { getDb } from '../_lib/db.js'
import { methodNotAllowed, sendJson, type Handler, withErrors } from '../_lib/http.js'

export interface AuditRow {
  id: number
  actor_id: number | null
  action: string
  target_type: string | null
  target_id: string | null
  detail: string | null
  created_at: string
  actor_name: string | null
  actor_email: string | null
}

/** GET /api/admin/audit — recent support/audit trail (superadmin). */
const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])

  const auth = await requireSuperadmin(req, res)
  if (!auth) return

  const db = await getDb()
  const entries = await db.all<AuditRow>(
    `SELECT a.*, u.name AS actor_name, u.email AS actor_email
       FROM audit_log a
       LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.id DESC
      LIMIT 50`,
  )

  sendJson(res, 200, { entries })
}

export default withErrors(handler)
