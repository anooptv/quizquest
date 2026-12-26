/**
 * POST /api/play/attempts/:id/finish — final server-side scoring.
 *
 * Body: `{ timedOut?: boolean }` (optional — the server also detects expiry
 * from its own clock).
 *
 * Computes correct/total/percent, duration, XP, coins and the day streak,
 * awards any due badges and writes everything in ONE place. Idempotent:
 * finishing an already-submitted attempt returns the stored result.
 */
import { audit } from '../_lib/audit.js'
import { requireChild, type ChildRow } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { getJson, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import {
  awardBadges,
  isExpired,
  loadOwnAttempt,
  parseSession,
  starsFor,
  utcMs,
  type QuestionRow,
  type QuizRow,
} from './engine.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: POST')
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

  const quiz = await db.get<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [attempt.quiz_id])
  if (!quiz) return sendError(res, 404, 'not_found', 'Game not found.')

  const body = getJson<Record<string, unknown>>(req)
  const now = Date.now()

  /* --------------------------- already finished? --------------------------- */
  if (attempt.submitted_at) {
    // Idempotent replay (refresh / double-tap): return the stored result.
    const child = auth.child
    const badges = await db.all<{ badge_key: string }>(
      'SELECT badge_key FROM child_badges WHERE child_id = ? ORDER BY earned_at ASC',
      [child.id],
    )
    return sendJson(res, 200, {
      result: {
        correct: attempt.correct,
        total: attempt.total,
        scorePercent: attempt.score_percent,
        durationSec: attempt.duration_sec ?? 0,
        xpEarned: attempt.xp_earned,
        coinsEarned: Math.round(attempt.score_percent / 10) + (attempt.score_percent >= 100 ? 10 : 0),
        timedOut: attempt.timed_out === 1,
        passed: attempt.score_percent >= quiz.pass_percent,
        stars: starsFor(attempt.score_percent, quiz.pass_percent),
        newBadges: [] as string[],
      },
      badges: badges.map((b) => b.badge_key),
      child: { xp: child.xp, coins: child.coins, streak: child.streak },
      alreadyFinished: true,
    })
  }

  /* ------------------------------ scoring ------------------------------ */
  const session = parseSession(attempt.answers)
  const order = session.order.filter((n) => Number.isInteger(n) && n > 0)
  const total = order.length
  if (total === 0) {
    return sendError(res, 409, 'empty_attempt', 'This attempt has no questions.')
  }

  const questionRows = await db.all<QuestionRow>(
    `SELECT * FROM quiz_questions WHERE quiz_id = ? AND id IN (${order.join(',')})`,
    [attempt.quiz_id],
  )
  const pointsById = new Map(questionRows.map((q) => [q.id, q.points]))

  let correct = 0
  let correctPoints = 0
  for (const qid of order) {
    const pick = session.picks[String(qid)]
    if (pick?.correct) {
      correct++
      correctPoints += pointsById.get(qid) ?? 10
    }
  }

  const startedMs = utcMs(attempt.started_at)
  const durationSec = Math.max(0, Math.round((now - startedMs) / 1000))
  const scorePercent = Math.round((correct / total) * 100)
  const perfect = correct === total
  const timedOut = Boolean(body.timedOut) || isExpired(attempt, quiz, now)

  const xpEarned = correctPoints + (perfect ? 25 : 0)
  const coinsEarned = Math.round(scorePercent / 10) + (perfect ? 10 : 0)
  const answered = Object.keys(session.picks).length

  /* --------------------------- persist attempt --------------------------- */
  await db.run(
    `UPDATE quiz_attempts
     SET submitted_at = CURRENT_TIMESTAMP, duration_sec = ?, correct = ?, total = ?,
         score_percent = ?, xp_earned = ?, timed_out = ?
     WHERE id = ? AND submitted_at IS NULL`,
    [durationSec, correct, total, scorePercent, xpEarned, timedOut ? 1 : 0, attempt.id],
  )

  /* ---------------------- child counters + streak ---------------------- */
  let child: ChildRow = auth.child
  if (answered > 0) {
    const today = new Date(now).toISOString().slice(0, 10)
    const yesterday = new Date(now - 86_400_000).toISOString().slice(0, 10)
    const last = child.streak_at
    let streak = child.streak
    if (!last) streak = 1
    else if (last !== today) streak = last === yesterday ? child.streak + 1 : 1

    await db.run(
      `UPDATE children
       SET xp = xp + ?, coins = coins + ?, streak = ?, streak_at = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [xpEarned, coinsEarned, streak, today, child.id],
    )
    const fresh = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [child.id])
    if (fresh) child = fresh
  }

  /* ------------------------------ badges ------------------------------ */
  const newBadges = await awardBadges(child, quiz, {
    scorePercent,
    timedOut,
    durationSec,
  })

  await audit(
    child.parent_id,
    'child.attempt',
    'quiz',
    quiz.id,
    `${child.name}: ${correct}/${total} (${scorePercent}%) +${xpEarned}XP${timedOut ? ' [timed out]' : ''}`,
  )

  sendJson(res, 200, {
    result: {
      correct,
      total,
      scorePercent,
      durationSec,
      xpEarned,
      coinsEarned,
      timedOut,
      passed: scorePercent >= quiz.pass_percent,
      stars: starsFor(scorePercent, quiz.pass_percent),
      newBadges,
    },
    badges: newBadges,
    child: { xp: child.xp, coins: child.coins, streak: child.streak },
    alreadyFinished: false,
  })
}

export default withErrors(handler)
