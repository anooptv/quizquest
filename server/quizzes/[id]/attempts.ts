import { getDb } from '../../_lib/db.js'
import { methodNotAllowed, sendError, sendJson, type Handler, withErrors } from '../../_lib/http.js'
import { loadOwnedQuiz } from '../../_lib/quizOwner.js'

interface AttemptRow {
  id: number
  child_id: number
  started_at: string
  submitted_at: string | null
  duration_sec: number | null
  correct: number
  total: number
  score_percent: number
  xp_earned: number
  timed_out: number
  child_name: string | null
  child_avatar: string | null
  child_color: string | null
}

/**
 * GET /api/quizzes/:id/attempts — marks report: every attempt for this quiz
 * plus the assigned learners who haven't attempted yet (so the parent sees
 * the full class grid, including "not started").
 *
 * Query: `?childId=` narrows to one learner (drill-in view).
 */
const handler: Handler = async (req, res) => {
  const access = await loadOwnedQuiz(req, res)
  if (!access) return
  const { quiz } = access

  if (req.method !== 'GET') return methodNotAllowed(res, ['GET'])
  const db = await getDb()

  const childIdRaw = Array.isArray(req.query.childId) ? req.query.childId[0] : req.query.childId
  const filterChild = childIdRaw ? Number(childIdRaw) : null
  if (childIdRaw && (!Number.isInteger(filterChild) || (filterChild ?? 0) <= 0)) {
    return sendError(res, 400, 'invalid_id', 'Invalid learner id.')
  }

  const attempts = await db.all<AttemptRow>(
    `SELECT a.id, a.child_id, a.started_at, a.submitted_at, a.duration_sec, a.correct, a.total,
            a.score_percent, a.xp_earned, a.timed_out,
            c.name AS child_name, c.avatar AS child_avatar, c.color AS child_color
     FROM quiz_attempts a
     LEFT JOIN children c ON c.id = a.child_id
     WHERE a.quiz_id = ?${filterChild ? ' AND a.child_id = ?' : ''}
     ORDER BY a.started_at DESC, a.id DESC`,
    filterChild ? [quiz.id, filterChild] : [quiz.id],
  )

  const assigned = await db.all<{ child_id: number; name: string; avatar: string; color: string }>(
    `SELECT qa.child_id, c.name, c.avatar, c.color
     FROM quiz_assignments qa
     JOIN children c ON c.id = qa.child_id
     WHERE qa.quiz_id = ? AND qa.active = 1
     ORDER BY c.name ASC`,
    [quiz.id],
  )

  const attemptedIds = new Set(attempts.map((a) => a.child_id))
  const notStarted = assigned
    .filter((a) => !attemptedIds.has(a.child_id))
    .map((a) => ({ childId: a.child_id, name: a.name, avatar: a.avatar, color: a.color }))

  /* -------------------- per-question accuracy drill-in -------------------- */
  // Aggregated server-side from the stored session JSON (unanswered = wrong),
  // so the parent sees "Learner missed: 7 × 8" style insight (DESIGN §2.5).
  const submittedRows = await db.all<{ id: number; answers: string }>(
    `SELECT id, answers FROM quiz_attempts
     WHERE quiz_id = ? AND submitted_at IS NOT NULL${filterChild ? ' AND child_id = ?' : ''}`,
    filterChild ? [quiz.id, filterChild] : [quiz.id],
  )
  const questionRows = await db.all<{ id: number; question: string; position: number }>(
    'SELECT id, question, position FROM quiz_questions WHERE quiz_id = ? ORDER BY position ASC, id ASC',
    [quiz.id],
  )
  const accuracy = new Map<number, { correct: number; total: number }>()
  interface PickSession {
    order?: unknown
    picks?: Record<string, { correct?: unknown }>
  }
  for (const row of submittedRows) {
    let session: PickSession
    try {
      session = JSON.parse(row.answers) as PickSession
    } catch {
      continue
    }
    if (!Array.isArray(session.order)) continue
    for (const rawQid of session.order) {
      const qid = Number(rawQid)
      if (!Number.isInteger(qid)) continue
      const entry = accuracy.get(qid) ?? { correct: 0, total: 0 }
      entry.total += 1
      if (session.picks?.[String(qid)]?.correct === true) entry.correct += 1
      accuracy.set(qid, entry)
    }
  }
  const questionStats = questionRows
    .filter((q) => (accuracy.get(q.id)?.total ?? 0) > 0)
    .map((q) => {
      const a = accuracy.get(q.id) ?? { correct: 0, total: 0 }
      return {
        questionId: q.id,
        question: q.question,
        correct: a.correct,
        total: a.total,
        percent: a.total > 0 ? Math.round((a.correct / a.total) * 100) : 0,
      }
    })

  sendJson(res, 200, {
    attempts: attempts.map((a) => ({
      id: a.id,
      childId: a.child_id,
      childName: a.child_name,
      childAvatar: a.child_avatar,
      childColor: a.child_color,
      startedAt: a.started_at,
      submittedAt: a.submitted_at,
      durationSec: a.duration_sec,
      correct: a.correct,
      total: a.total,
      scorePercent: a.score_percent,
      xpEarned: a.xp_earned,
      timedOut: a.timed_out === 1,
    })),
    notStarted,
    questionStats,
  })
}

export default withErrors(handler)
