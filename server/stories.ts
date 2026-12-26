import { requireUser } from './_lib/auth.js'
import { getDb } from './_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from './_lib/http.js'

interface StoryRow {
  id: number
  prompt: string
  body: string
  word_count: number
  time_spent_sec: number
  submitted_at: string
  child_id: number
  child_name: string
  child_avatar: string | null
  child_color: string | null
}

/**
 * GET /api/stories — every story this parent's learners have written,
 * newest first (Story Studio review view). Only the owning parent's
 * children are visible; bodies are included so the parent can read them.
 */
const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: GET')
  }
  const auth = await requireUser(req, res)
  if (!auth) return

  const db = await getDb()
  const rows = await db.all<StoryRow>(
    `SELECT s.id, s.prompt, s.body, s.word_count, s.time_spent_sec, s.submitted_at,
            c.id AS child_id, c.name AS child_name, c.avatar AS child_avatar, c.color AS child_color
     FROM story_submissions s
     JOIN children c ON c.id = s.child_id
     WHERE c.parent_id = ?
     ORDER BY s.id DESC
     LIMIT 200`,
    [auth.user.id],
  )

  sendJson(res, 200, {
    stories: rows.map((r) => ({
      id: r.id,
      prompt: r.prompt,
      body: r.body,
      wordCount: r.word_count,
      timeSpentSec: r.time_spent_sec,
      submittedAt: r.submitted_at,
      childId: r.child_id,
      childName: r.child_name,
      childAvatar: r.child_avatar,
      childColor: r.child_color,
    })),
  })
}

export default withErrors(handler)
