/**
 * POST /api/play/attempts/:id/answer — record ONE answer.
 *
 * Body: `{ questionId, choiceIndex, ms }`
 *   - `choiceIndex` is the index in the KID'S play order (from start); the
 *     server maps it back to the original index to score it;
 *   - never accepts a second pick for the same question;
 *   - validates timing against the server clock (overall deadline + per-
 *     question allowance), answering `expired` so the client can finish;
 *   - responds with immediate feedback (correct + reveal index + combo) —
 *     the ONLY place a correct answer is ever disclosed.
 */
import { requireChild } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { getJson, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import {
  GRACE_MS,
  isExpired,
  loadOwnAttempt,
  parseSession,
  questionAllowanceMs,
  utcMs,
  type QuestionRow,
  type QuizRow,
} from './engine.js'

const PER_QUESTION_GRACE_MS = 2000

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
  if (attempt.submitted_at) {
    return sendError(res, 409, 'already_finished', 'This attempt is already finished.')
  }

  const quiz = await db.get<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [attempt.quiz_id])
  if (!quiz) return sendError(res, 404, 'not_found', 'Game not found.')

  const now = Date.now()

  // Overall deadline (+grace) passed → client must call finish.
  if (isExpired(attempt, quiz, now)) {
    return sendJson(res, 200, { expired: true })
  }

  const body = getJson<Record<string, unknown>>(req)
  const questionId = Number(body.questionId)
  const choiceIndex = Number(body.choiceIndex)
  const ms = Number(body.ms)
  if (!Number.isInteger(questionId) || !Number.isInteger(choiceIndex) || !Number.isFinite(ms)) {
    return sendError(res, 400, 'bad_payload', 'That answer didn’t look right — try again.')
  }

  const session = parseSession(attempt.answers)
  const playPos = session.order.indexOf(questionId)
  if (playPos === -1) {
    return sendError(res, 400, 'unknown_question', 'That question isn’t part of this attempt.')
  }
  if (session.picks[String(questionId)]) {
    return sendError(res, 409, 'already_answered', 'That question was already answered.')
  }

  const q = await db.get<QuestionRow>('SELECT * FROM quiz_questions WHERE id = ? AND quiz_id = ?', [
    questionId,
    attempt.quiz_id,
  ])
  if (!q) return sendError(res, 404, 'not_found', 'Question not found.')

  const playOrder = session.choiceOrders[String(questionId)] ?? []
  const origIdx = playOrder[choiceIndex]
  if (origIdx === undefined) {
    return sendError(res, 400, 'bad_choice', 'That answer didn’t look right — try again.')
  }

  // ---- timing validation (server clock) ----
  const allowance = questionAllowanceMs(q, quiz)
  const startedMs = utcMs(attempt.started_at)
  const elapsedMs = now - startedMs
  const clampedMs = Math.max(0, Math.min(Math.round(ms), 24 * 60 * 60 * 1000))
  const perQuestionOver =
    allowance !== null && clampedMs > allowance + PER_QUESTION_GRACE_MS
  const quizClockOver =
    allowance === null && quiz.time_limit_sec > 0 && elapsedMs > quiz.time_limit_sec * 1000 + GRACE_MS

  let correct = false
  let recordedPick = origIdx
  if (perQuestionOver || quizClockOver) {
    // Ran out of time on this question → counts as unanswered/wrong.
    recordedPick = -1
    correct = false
  } else {
    correct = origIdx === q.answer_index
  }

  session.picks[String(questionId)] = {
    pick: recordedPick,
    ms: clampedMs,
    correct,
  }
  await db.run('UPDATE quiz_attempts SET answers = ? WHERE id = ?', [
    JSON.stringify(session),
    attempt.id,
  ])

  // Reveal index mapped into the kid's play order (for the green tile).
  const correctPlayIndex = playOrder.indexOf(q.answer_index)

  // Combo: consecutive correct picks ending at this question.
  let combo = 0
  for (let i = playPos; i >= 0; i--) {
    const pick = session.picks[String(session.order[i])]
    if (!pick) break
    if (pick.correct) combo++
    else break
  }

  sendJson(res, 200, {
    expired: false,
    correct,
    correctChoiceIndex: correctPlayIndex,
    earnedPoints: correct ? q.points : 0,
    combo,
    // Running totals for the HUD.
    answered: Object.keys(session.picks).length,
    correctSoFar: Object.values(session.picks).filter((p) => p.correct).length,
    timedOut: perQuestionOver || quizClockOver,
  })
}

export default withErrors(handler)
