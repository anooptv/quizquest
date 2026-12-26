/**
 * POST /api/play/quizzes/:id/start — begin a quiz attempt.
 *
 * Validates: published, assigned to THIS kid, has questions, retake rules.
 * Creates the attempt row, applies server-side shuffling (persisted in the
 * session JSON) and returns the questions WITHOUT answer indices.
 */
import { requireChild, type ChildRow } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import {
  parseChoices,
  shuffle,
  type AttemptRow,
  type QuestionRow,
  type QuizRow,
} from './engine.js'

const handler: Handler = async (req, res) => {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: POST')
  }
  const auth = await requireChild(req, res)
  if (!auth) return
  const child: ChildRow = auth.child
  const db = await getDb()

  const quizId = Number(Array.isArray(req.query.id) ? req.query.id[0] : req.query.id)
  if (!Number.isInteger(quizId) || quizId <= 0) {
    return sendError(res, 400, 'invalid_id', 'Invalid game id.')
  }

  const quiz = await db.get<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [quizId])
  if (!quiz) return sendError(res, 404, 'not_found', 'Game not found.')

  if (quiz.status !== 'published') {
    return sendError(res, 403, 'not_published', 'This game isn’t available yet.')
  }

  const assigned = await db.get<{ id: number }>(
    'SELECT id FROM quiz_assignments WHERE quiz_id = ? AND child_id = ? AND active = 1',
    [quizId, child.id],
  )
  if (!assigned) {
    return sendError(res, 403, 'not_assigned', 'This game isn’t assigned to you.')
  }

  const questions = await db.all<QuestionRow>(
    'SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY position ASC, id ASC',
    [quizId],
  )
  if (questions.length === 0) {
    return sendError(res, 409, 'empty_quiz', 'This game has no questions yet.')
  }

  // Retake rules: a submitted attempt blocks play when retakes are off.
  const prior = await db.get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM quiz_attempts WHERE quiz_id = ? AND child_id = ? AND submitted_at IS NOT NULL",
    [quizId, child.id],
  )
  if ((prior?.n ?? 0) > 0 && quiz.allow_retake !== 1) {
    return sendError(res, 409, 'no_retakes', 'You’ve already played this game — no retakes allowed.')
  }

  // Abandoned in-progress attempt from a previous visit: reuse it (it was
  // never scored) instead of piling up rows.
  const stale = await db.get<AttemptRow>(
    "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND child_id = ? AND submitted_at IS NULL ORDER BY id DESC",
    [quizId, child.id],
  )

  // ---- server-side shuffle (answers never sent to the client) ----
  const ordered = quiz.shuffle_questions === 1 ? shuffle(questions) : questions
  const order = ordered.map((q) => q.id)
  const choiceOrders: Record<string, number[]> = {}
  for (const q of ordered) {
    const idx = parseChoices(q.choices).map((_, i) => i)
    choiceOrders[String(q.id)] = quiz.shuffle_choices === 1 ? shuffle(idx) : idx
  }

  const session = JSON.stringify({ order, choiceOrders, picks: {} })

  let attemptId: number
  if (stale) {
    await db.run('UPDATE quiz_attempts SET started_at = CURRENT_TIMESTAMP, answers = ? WHERE id = ?', [
      session,
      stale.id,
    ])
    attemptId = stale.id
  } else {
    const inserted = await db.run(
      'INSERT INTO quiz_attempts (quiz_id, child_id, answers) VALUES (?, ?, ?)',
      [quizId, child.id, session],
    )
    attemptId = inserted.lastInsertRowid as number
  }

  const row = await db.get<AttemptRow>('SELECT * FROM quiz_attempts WHERE id = ?', [attemptId])
  const now = Date.now()
  sendJson(res, 201, {
    attemptId,
    quiz: {
      id: quiz.id,
      title: quiz.title,
      timeLimitSec: quiz.time_limit_sec,
      passPercent: quiz.pass_percent,
      shuffleQuestions: quiz.shuffle_questions === 1,
      shuffleChoices: quiz.shuffle_choices === 1,
    },
    questions: ordered.map((q) => {
      const choices = parseChoices(q.choices)
      const playOrder = choiceOrders[String(q.id)]
      return {
        id: q.id,
        question: q.question,
        // Choices in THIS session's play order — the client never sees which
        // one is correct until it picks.
        choices: playOrder.map((orig) => choices[orig] ?? ''),
        points: q.points,
        timeSec: q.time_sec,
      }
    }),
    startedAt: row?.started_at,
    serverNow: now,
  })
}

export default withErrors(handler)
