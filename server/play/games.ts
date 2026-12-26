/**
 * GET /api/play/games — the kid's game library: every quiz assigned to them
 * that is published, with best score and attempt count. Child session only.
 */
import { requireChild } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'

interface GameRow {
  id: number
  title: string
  description: string
  time_limit_sec: number
  pass_percent: number
  question_count: number
  theme_name: string | null
  theme_icon: string | null
  theme_tone: string | null
  attempt_count: number
  best_percent: number | null
}

const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: GET')
  }
  const auth = await requireChild(req, res)
  if (!auth) return
  const db = await getDb()

  const games = await db.all<GameRow>(
    `SELECT q.id, q.title, q.description, q.time_limit_sec, q.pass_percent,
            t.name AS theme_name, t.icon AS theme_icon, t.tone AS theme_tone,
            (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count,
            (SELECT COUNT(*) FROM quiz_attempts a WHERE a.quiz_id = q.id AND a.child_id = ? AND a.submitted_at IS NOT NULL) AS attempt_count,
            (SELECT MAX(a.score_percent) FROM quiz_attempts a WHERE a.quiz_id = q.id AND a.child_id = ? AND a.submitted_at IS NOT NULL) AS best_percent
     FROM quiz_assignments qa
     JOIN quizzes q ON q.id = qa.quiz_id AND q.status = 'published'
     LEFT JOIN quiz_themes t ON t.id = q.theme_id
     WHERE qa.child_id = ? AND qa.active = 1
     ORDER BY q.updated_at DESC, q.id DESC`,
    [auth.child.id, auth.child.id, auth.child.id],
  )

  sendJson(res, 200, {
    games: games.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      timeLimitSec: g.time_limit_sec,
      passPercent: g.pass_percent,
      questionCount: g.question_count,
      themeName: g.theme_name,
      themeIcon: g.theme_icon,
      themeTone: g.theme_tone,
      attemptCount: g.attempt_count,
      bestPercent: g.best_percent,
    })),
  })
}

export default withErrors(handler)
