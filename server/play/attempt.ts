/**
 * GET /api/play/attempts/:id — the kid's OWN attempt result (results screen).
 *
 * Only submitted attempts are visible (the results page always follows a
 * finish). Returns the score breakdown plus the kid's current counters so
 * the results screen can count up XP/coins after a refresh too.
 */
import { requireChild } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import { loadOwnAttempt, parseSession, starsFor, type QuizRow } from './engine.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: GET')
  }
  const auth = await requireChild(req, res)
  if (!auth) return
  const db = await getDb()

  const attemptId = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id)
  if (!Number.isInteger(attemptId) || attemptId <= 0) {
    return sendError(res, 400, 'invalid_id', 'Invalid attempt id.')
  }

  const attempt = await loadOwnAttempt(attemptId, auth.child.id)
  if (!attempt) return sendError(res, 404, 'not_found', 'Attempt not found.')
  if (!attempt.submitted_at) {
    return sendError(res, 409, 'in_progress', 'This attempt hasn’t finished yet.')
  }

  const quiz = await db.get<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [attempt.quiz_id])
  if (!quiz) return sendError(res, 404, 'not_found', 'Game not found.')

  const session = parseSession(attempt.answers)
  const badges = await db.all<{ badge_key: string }>(
    'SELECT badge_key FROM child_badges WHERE child_id = ? ORDER BY earned_at ASC, id ASC',
    [auth.child.id],
  )

  sendJson(res, 200, {
    attempt: {
      id: attempt.id,
      quizId: attempt.quiz_id,
      quizTitle: quiz.title,
      passPercent: quiz.pass_percent,
      correct: attempt.correct,
      total: attempt.total,
      scorePercent: attempt.score_percent,
      durationSec: attempt.duration_sec ?? 0,
      xpEarned: attempt.xp_earned,
      timedOut: attempt.timed_out === 1,
      submittedAt: attempt.submitted_at,
      answeredCount: Object.keys(session.picks).length,
    },
    stars: starsFor(attempt.score_percent, quiz.pass_percent),
    passed: attempt.score_percent >= quiz.pass_percent,
    badges: badges.map((b) => b.badge_key),
    child: { xp: auth.child.xp, coins: auth.child.coins, streak: auth.child.streak },
  })
}

export default withErrors(handler)
