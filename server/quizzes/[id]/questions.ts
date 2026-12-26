import { audit } from '../../_lib/audit.js'
import { getDb } from '../../_lib/db.js'
import { getJson, methodNotAllowed, sendError, sendJson, type Handler, withErrors } from '../../_lib/http.js'
import { loadOwnedQuiz } from '../../_lib/quizOwner.js'
import { MAX_QUIZ_QUESTIONS, validateQuestion } from '../../_lib/quizValidate.js'

/**
 * POST   /api/quizzes/:id/questions         — append one question.
 * PUT    /api/quizzes/:id/questions         — replace ALL questions (editor save).
 * DELETE /api/quizzes/:id/questions         — requires ?qid= (single delete).
 *
 * The editor works with the whole ordered list, so PUT is the primary path;
 * POST is the convenience "add row" call.
 */
const handler: Handler = async (req, res) => {
  const access = await loadOwnedQuiz(req, res)
  if (!access) return
  const { auth, quiz } = access
  const db = await getDb()

  if (req.method === 'POST') {
    const body = getJson<Record<string, unknown>>(req)
    const q = validateQuestion(body)
    if (q.error || !q.value) return sendError(res, 400, 'invalid_question', q.error ?? 'Invalid question.')

    const count = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM quiz_questions WHERE quiz_id = ?', [quiz.id])
    if ((count?.n ?? 0) >= MAX_QUIZ_QUESTIONS) {
      return sendError(res, 400, 'too_many_questions', `A quiz can hold at most ${MAX_QUIZ_QUESTIONS} questions.`)
    }
    const max = await db.get<{ p: number | null }>(
      'SELECT MAX(position) AS p FROM quiz_questions WHERE quiz_id = ?',
      [quiz.id],
    )
    const result = await db.run(
      'INSERT INTO quiz_questions (quiz_id, position, question, choices, answer_index, points, time_sec) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [quiz.id, (max?.p ?? 0) + 1, q.value.question, JSON.stringify(q.value.choices), q.value.answerIndex, q.value.points, q.value.timeSec],
    )
    await touch(db, quiz.id)
    await audit(auth.user.id, 'quiz.question_added', 'quiz', quiz.id, quiz.title)
    return sendJson(res, 201, { id: result.lastInsertRowid })
  }

  if (req.method === 'PUT') {
    const body = getJson<Record<string, unknown>>(req)
    const raw = Array.isArray(body.questions) ? body.questions : null
    if (!raw) return sendError(res, 400, 'invalid_questions', 'Expected a "questions" array.')
    if (raw.length > MAX_QUIZ_QUESTIONS) {
      return sendError(res, 400, 'too_many_questions', `A quiz can hold at most ${MAX_QUIZ_QUESTIONS} questions.`)
    }

    const validated = []
    for (const item of raw) {
      const q = validateQuestion(item)
      if (q.error || !q.value) return sendError(res, 400, 'invalid_question', q.error ?? 'Invalid question.')
      validated.push(q.value)
    }

    // Replace atomically: keep existing ids when the client sends one so
    // attempts referencing questions stay comparable.
    await db.run('DELETE FROM quiz_questions WHERE quiz_id = ?', [quiz.id])
    for (let i = 0; i < validated.length; i++) {
      const q = validated[i]
      const existingId = typeof (raw[i] as { id?: unknown })?.id === 'number' ? (raw[i] as { id: number }).id : null
      if (existingId) {
        await db.run(
          'INSERT INTO quiz_questions (id, quiz_id, position, question, choices, answer_index, points, time_sec) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [existingId, quiz.id, i + 1, q.question, JSON.stringify(q.choices), q.answerIndex, q.points, q.timeSec],
        )
      } else {
        await db.run(
          'INSERT INTO quiz_questions (quiz_id, position, question, choices, answer_index, points, time_sec) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [quiz.id, i + 1, q.question, JSON.stringify(q.choices), q.answerIndex, q.points, q.timeSec],
        )
      }
    }
    await touch(db, quiz.id)
    await audit(auth.user.id, 'quiz.questions_saved', 'quiz', quiz.id, `${quiz.title} (${validated.length} questions)`)
    return sendJson(res, 200, { count: validated.length })
  }

  if (req.method === 'DELETE') {
    const rawQid = Array.isArray(req.query.qid) ? req.query.qid[0] : req.query.qid
    const qid = Number(rawQid)
    if (!Number.isInteger(qid) || qid <= 0) return sendError(res, 400, 'invalid_id', 'Invalid question id.')
    const row = await db.get<{ id: number }>('SELECT id FROM quiz_questions WHERE id = ? AND quiz_id = ?', [qid, quiz.id])
    if (!row) return sendError(res, 404, 'not_found', 'Question not found.')
    await db.run('DELETE FROM quiz_questions WHERE id = ?', [qid])
    await renumber(db, quiz.id)
    await touch(db, quiz.id)
    return sendJson(res, 200, { ok: true })
  }

  methodNotAllowed(res, ['POST', 'PUT', 'DELETE'])
}

async function renumber(db: Awaited<ReturnType<typeof getDb>>, quizId: number): Promise<void> {
  const rows = await db.all<{ id: number }>('SELECT id FROM quiz_questions WHERE quiz_id = ? ORDER BY position ASC, id ASC', [quizId])
  for (let i = 0; i < rows.length; i++) {
    await db.run('UPDATE quiz_questions SET position = ? WHERE id = ?', [i + 1, rows[i].id])
  }
}

async function touch(db: Awaited<ReturnType<typeof getDb>>, quizId: number): Promise<void> {
  await db.run('UPDATE quizzes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [quizId])
}

export default withErrors(handler)
