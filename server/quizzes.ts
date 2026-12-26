import { audit } from './_lib/audit.js'
import { requireUser } from './_lib/auth.js'
import { getDb } from './_lib/db.js'
import { getJson, methodNotAllowed, sendError, sendJson, type Handler, withErrors } from './_lib/http.js'
import { MAX_QUIZ_QUESTIONS, validateQuestion, validateSettings } from './_lib/quizValidate.js'
import { str } from './_lib/validate.js'

interface QuizListRow {
  id: number
  title: string
  description: string
  status: string
  time_limit_sec: number
  pass_percent: number
  created_at: string
  updated_at: string
  theme_key: string | null
  theme_name: string | null
  theme_icon: string | null
  question_count: number
  assigned_count: number
}

/**
 * GET  /api/quizzes — the parent's quiz library (with question/assignment
 *                      counts for the list cards).
 * POST /api/quizzes — create from a theme template or blank.
 */
const handler: Handler = async (req, res) => {
  const auth = await requireUser(req, res)
  if (!auth) return

  if (req.method === 'GET') {
    const db = await getDb()
    const quizzes = await db.all<QuizListRow>(
      `SELECT q.id, q.title, q.description, q.status, q.time_limit_sec, q.pass_percent,
              q.created_at, q.updated_at,
              t.key AS theme_key, t.name AS theme_name, t.icon AS theme_icon,
              (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count,
              (SELECT COUNT(*) FROM quiz_assignments qa WHERE qa.quiz_id = q.id AND qa.active = 1) AS assigned_count
       FROM quizzes q
       LEFT JOIN quiz_themes t ON t.id = q.theme_id
       WHERE q.parent_id = ?
       ORDER BY q.updated_at DESC, q.id DESC`,
      [auth.user.id],
    )
    return sendJson(res, 200, { quizzes })
  }

  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST'])
  if (auth.user.role !== 'parent') {
    return sendError(res, 403, 'parent_only', 'Switch to a parent view to create quizzes.')
  }

  const body = getJson<Record<string, unknown>>(req)
  const settings = validateSettings(body, false)
  if (settings.error || !settings.value) {
    return sendError(res, 400, 'invalid_quiz', settings.error ?? 'Invalid quiz settings.')
  }
  const db = await getDb()

  /* ------------------------------ resolve source ------------------------------ */
  const source = str(body.source) || 'blank'
  let themeId: number | null = null
  let templateQuestions: { question: string; choices: string[]; answerIndex: number; points: number; timeSec: number | null }[] = []

  if (source === 'template') {
    const themeKey = str(body.themeKey)
    const theme = await db.get<{ id: number }>('SELECT id FROM quiz_themes WHERE key = ?', [themeKey])
    if (!theme) return sendError(res, 400, 'invalid_theme', 'Pick a valid theme.')
    themeId = theme.id
    const rows = await db.all<{ question: string; choices: string; answer_index: number; points: number }>(
      'SELECT question, choices, answer_index, points FROM template_questions WHERE theme_id = ? ORDER BY position ASC, id ASC',
      [theme.id],
    )
    templateQuestions = rows.map((r) => {
      let choices: string[] = []
      try {
        const parsed: unknown = JSON.parse(r.choices)
        if (Array.isArray(parsed)) choices = parsed.map((c) => String(c))
      } catch {
        choices = []
      }
      return { question: r.question, choices, answerIndex: r.answer_index, points: r.points, timeSec: null }
    })
    if (templateQuestions.length === 0) {
      return sendError(res, 400, 'empty_theme', 'That theme has no template questions yet.')
    }
  } else if (source !== 'blank') {
    return sendError(res, 400, 'invalid_source', 'Source must be "template" or "blank".')
  }

  /* --------------------------- optional inline rows --------------------------- */
  let inlineQuestions: typeof templateQuestions = []
  if (Array.isArray(body.questions)) {
    if (body.questions.length > MAX_QUIZ_QUESTIONS) {
      return sendError(res, 400, 'too_many_questions', `A quiz can hold at most ${MAX_QUIZ_QUESTIONS} questions.`)
    }
    for (const raw of body.questions) {
      const q = validateQuestion(raw)
      if (q.error || !q.value) return sendError(res, 400, 'invalid_question', q.error ?? 'Invalid question.')
      inlineQuestions.push(q.value)
    }
  }

  const questions = templateQuestions.length > 0 ? templateQuestions : inlineQuestions
  const v = settings.value

  const created = await db.run(
    `INSERT INTO quizzes (parent_id, theme_id, title, description, time_limit_sec, shuffle_questions,
                          shuffle_choices, pass_percent, allow_retake, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      auth.user.id,
      themeId,
      v.title ?? '',
      v.description ?? '',
      v.timeLimitSec ?? 0,
      v.shuffleQuestions ? 1 : 0,
      v.shuffleChoices ? 1 : 0,
      v.passPercent ?? 60,
      v.allowRetake ? 1 : 0,
      v.status ?? 'draft',
    ],
  )
  const quizId = created.lastInsertRowid

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    await db.run(
      'INSERT INTO quiz_questions (quiz_id, position, question, choices, answer_index, points, time_sec) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [quizId, i + 1, q.question, JSON.stringify(q.choices), q.answerIndex, q.points, q.timeSec],
    )
  }

  await audit(auth.user.id, 'quiz.created', 'quiz', quizId, `${v.title} (${questions.length} questions)`)
  const quiz = await db.get('SELECT * FROM quizzes WHERE id = ?', [quizId])
  sendJson(res, 201, { quiz, questionCount: questions.length })
}

export default withErrors(handler)
