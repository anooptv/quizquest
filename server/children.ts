import { audit } from './_lib/audit.js'
import { requireUser } from './_lib/auth.js'
import { getDb } from './_lib/db.js'
import { getJson, methodNotAllowed, sendError, sendJson, type Handler, withErrors } from './_lib/http.js'
import { str } from './_lib/validate.js'

export interface ChildRow {
  id: number
  parent_id: number
  name: string
  avatar: string
  color: string
  grade: string | null
  created_at: string
  updated_at: string
}

const COLORS = ['brand', 'gold', 'mint', 'sky', 'rose']

function validateChildInput(body: {
  name?: unknown
  avatar?: unknown
  color?: unknown
  grade?: unknown
}): { error?: string; values?: { name: string; avatar: string; color: string; grade: string | null } } {
  const name = str(body.name)
  if (name.length < 1 || name.length > 60) return { error: 'Enter a name between 1 and 60 characters.' }
  const avatar = body.avatar === undefined ? '🦊' : str(body.avatar)
  if (!avatar || avatar.length > 8) return { error: 'Pick a valid avatar.' }
  const color = body.color === undefined ? 'brand' : str(body.color)
  if (!COLORS.includes(color)) return { error: 'Pick a valid colour.' }
  const grade = body.grade === undefined || body.grade === null || body.grade === '' ? null : str(body.grade)
  if (grade && grade.length > 24) return { error: 'Grade label is too long.' }
  return { values: { name, avatar, color, grade } }
}

/** GET/POST /api/children — learner profiles (managed by the parent only). */
const handler: Handler = async (req, res) => {
  const auth = await requireUser(req, res)
  if (!auth) return
  const db = await getDb()

  if (req.method === 'GET') {
    const children = await db.all<ChildRow>(
      'SELECT * FROM children WHERE parent_id = ? ORDER BY created_at ASC, id ASC',
      [auth.user.id],
    )
    return sendJson(res, 200, { children })
  }

  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST'])

  // Learner profiles belong to parents; superadmins manage them from /admin
  // (or via a support "view as" session).
  if (auth.user.role !== 'parent') {
    return sendError(res, 403, 'parent_only', 'Switch to a parent view to manage learners.')
  }

  const parsed = validateChildInput(getJson(req))
  if (parsed.error || !parsed.values) {
    return sendError(res, 400, 'invalid_child', parsed.error ?? 'Invalid learner data.')
  }
  const { name, avatar, color, grade } = parsed.values

  const result = await db.run(
    'INSERT INTO children (parent_id, name, avatar, color, grade) VALUES (?, ?, ?, ?, ?)',
    [auth.user.id, name, avatar, color, grade],
  )
  const child = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [result.lastInsertRowid])
  await audit(auth.user.id, 'child.created', 'child', result.lastInsertRowid, name)
  sendJson(res, 201, { child })
}

export default withErrors(handler)
