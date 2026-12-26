import { requireUser, type AuthContext } from './auth.js'
import { getDb } from './db.js'
import { sendError, type ApiRequest, type ApiResponse } from './http.js'

export interface QuizRow {
  id: number
  parent_id: number
  theme_id: number | null
  title: string
  description: string
  time_limit_sec: number
  shuffle_questions: number
  shuffle_choices: number
  pass_percent: number
  allow_retake: number
  status: 'draft' | 'published' | 'archived'
  created_at: string
  updated_at: string
}

export function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * Authenticates the caller and loads a quiz they are allowed to manage
 * (owner parent, or a non-impersonating superadmin). Writes the standard
 * JSON error and returns `null` when any step fails.
 */
export async function loadOwnedQuiz(
  req: ApiRequest,
  res: ApiResponse,
): Promise<{ auth: AuthContext; quiz: QuizRow } | null> {
  const auth = await requireUser(req, res)
  if (!auth) return null

  const id = parseId(req.query.id)
  if (!id) {
    sendError(res, 400, 'invalid_id', 'Invalid quiz id.')
    return null
  }

  const db = await getDb()
  const quiz = await db.get<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [id])
  if (!quiz) {
    sendError(res, 404, 'not_found', 'Quiz not found.')
    return null
  }

  const isOwner = quiz.parent_id === auth.user.id
  const isAdmin = auth.claims.role === 'superadmin' && !auth.claims.imp
  if (!isOwner && !isAdmin) {
    sendError(res, 403, 'forbidden', 'You can only manage your own quizzes.')
    return null
  }

  return { auth, quiz }
}
