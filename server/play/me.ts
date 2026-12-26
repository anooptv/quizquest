/**
 * GET /api/play/me — the kid's own profile for the arcade home:
 * avatar, XP/coins/streak, badges and aggregate play stats.
 * Only ever returns the signed-in child's own data (no parent info, no
 * siblings — every query is filtered by child_id).
 */
import { requireChild, toPublicChild } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: GET')
  }
  const auth = await requireChild(req, res)
  if (!auth) return
  const { child } = auth
  const db = await getDb()

  const [stats, badges] = await Promise.all([
    db.get<{ played: number; avg: number | null; best: number | null }>(
      `SELECT COUNT(*) AS played,
              AVG(score_percent) AS avg,
              MAX(score_percent) AS best
       FROM quiz_attempts WHERE child_id = ? AND submitted_at IS NOT NULL`,
      [child.id],
    ),
    db.all<{ badge_key: string; earned_at: string }>(
      'SELECT badge_key, earned_at FROM child_badges WHERE child_id = ? ORDER BY earned_at DESC, id DESC',
      [child.id],
    ),
  ])

  sendJson(res, 200, {
    child: toPublicChild(child),
    stats: {
      quizzesPlayed: stats?.played ?? 0,
      avgPercent: stats?.avg != null ? Math.round(stats.avg) : 0,
      bestPercent: stats?.best ?? 0,
    },
    badges: badges.map((b) => ({ key: b.badge_key, earnedAt: b.earned_at })),
  })
}

export default withErrors(handler)
