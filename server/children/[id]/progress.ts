/**
 * DELETE /api/children/:id/progress — parent's "reset marks" button.
 * Wipes every attempt, badge and XP/coin/streak counter for one learner.
 * Owner parent or non-impersonating superadmin only.
 */
import { audit } from '../../_lib/audit.js'
import { loadOwnedChild } from '../../_lib/childAuth.js'
import { getDb } from '../../_lib/db.js'
import { methodNotAllowed, sendJson, type Handler, withErrors } from '../../_lib/http.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'DELETE') return methodNotAllowed(res, ['DELETE'])

  const access = await loadOwnedChild(req, res)
  if (!access) return
  const { auth, child } = access
  const db = await getDb()

  await db.run('DELETE FROM quiz_attempts WHERE child_id = ?', [child.id])
  await db.run('DELETE FROM child_badges WHERE child_id = ?', [child.id])
  await db.run(
    'UPDATE children SET xp = 0, coins = 0, streak = 0, streak_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [child.id],
  )

  await audit(auth.user.id, 'child.progress_reset', 'child', child.id, child.name)
  sendJson(res, 200, { ok: true })
}

export default withErrors(handler)
