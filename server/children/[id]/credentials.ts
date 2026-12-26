/**
 * GET/PATCH /api/children/:id/credentials — the parent's kid-login box.
 *
 * GET   → { username, password, loginEnabled, avatarEditable } (password is
 *          decrypted here on purpose: parents must be able to read it back).
 * PATCH → set/reset username + password, enable/disable login, lock/unlock the
 *          avatar editor. Any subset of fields.
 *
 * Owner parent or non-impersonating superadmin only.
 */
import { audit } from '../../_lib/audit.js'
import { loadOwnedChild } from '../../_lib/childAuth.js'
import { getDb } from '../../_lib/db.js'
import { methodNotAllowed, sendError, sendJson, type Handler, withErrors } from '../../_lib/http.js'
import { decryptSecret, encryptSecret } from '../../_lib/secretBox.js'
import { str } from '../../_lib/validate.js'

const USERNAME_RE = /^[a-z0-9_]{3,24}$/

const handler: Handler = async (req, res) => {
  const access = await loadOwnedChild(req, res)
  if (!access) return
  const { auth, child } = access
  const db = await getDb()

  if (req.method === 'GET') {
    return sendJson(res, 200, {
      username: child.username,
      password: child.password_enc ? decryptSecret(child.password_enc) : null,
      loginEnabled: child.login_enabled === 1,
      avatarEditable: child.avatar_editable === 1,
    })
  }

  if (req.method !== 'PATCH') return methodNotAllowed(res, ['GET', 'PATCH'])
  if (auth.user.role !== 'parent' && auth.claims.role !== 'superadmin') {
    return sendError(res, 403, 'parent_only', 'Only parents can manage kid logins.')
  }

  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {}
  const sets: string[] = []
  const params: (string | number | null)[] = []
  const notes: string[] = []

  // Effective values AFTER this patch — used so username/password/loginEnabled
  // can arrive together in one request (the normal "create login" flow).
  let nextUsername = child.username
  let nextPasswordSet = Boolean(child.password_enc)

  if (body.username !== undefined) {
    const username = str(body.username).trim().toLowerCase()
    if (username !== '' && !USERNAME_RE.test(username)) {
      return sendError(
        res,
        400,
        'invalid_username',
        'Username must be 3–24 characters: lowercase letters, numbers or underscores.',
      )
    }
    if (username) {
      const taken = await db.get<{ id: number }>(
        'SELECT id FROM children WHERE username = ? AND id != ?',
        [username, child.id],
      )
      if (taken) return sendError(res, 409, 'username_taken', 'That username is already in use.')
    }
    nextUsername = username === '' ? null : username
    sets.push('username = ?')
    params.push(nextUsername)
    notes.push(`username=${username || 'cleared'}`)
  }

  if (body.password !== undefined) {
    const password = str(body.password)
    if (password !== '' && (password.length < 6 || password.length > 64)) {
      return sendError(res, 400, 'invalid_password', 'Password must be 6–64 characters.')
    }
    nextPasswordSet = password !== ''
    sets.push('password_enc = ?')
    params.push(password === '' ? null : encryptSecret(password))
    notes.push(password === '' ? 'password cleared' : 'password set')
  }

  if (body.loginEnabled !== undefined) {
    const enable = Boolean(body.loginEnabled)
    if (enable && !nextUsername) {
      return sendError(res, 400, 'username_required', 'Set a username before switching the login on.')
    }
    if (enable && !nextPasswordSet) {
      return sendError(res, 400, 'password_required', 'Set a password before switching the login on.')
    }
    sets.push('login_enabled = ?')
    params.push(enable ? 1 : 0)
    notes.push(enable ? 'login enabled' : 'login disabled')
  }

  if (body.avatarEditable !== undefined) {
    sets.push('avatar_editable = ?')
    params.push(Boolean(body.avatarEditable) ? 1 : 0)
    notes.push(Boolean(body.avatarEditable) ? 'avatar unlocked' : 'avatar locked')
  }

  if (sets.length === 0) return sendError(res, 400, 'nothing_to_update', 'Nothing to update.')

  sets.push('updated_at = CURRENT_TIMESTAMP')
  params.push(child.id)
  await db.run(`UPDATE children SET ${sets.join(', ')} WHERE id = ?`, params)

  // Turning the login off kills every live kid session immediately.
  if (body.loginEnabled !== undefined && !Boolean(body.loginEnabled)) {
    await db.run('DELETE FROM child_refresh_tokens WHERE child_id = ?', [child.id])
  }

  await audit(auth.user.id, 'child.credentials', 'child', child.id, `${child.name}: ${notes.join(', ')}`)
  const fresh = await db.get<typeof child>('SELECT * FROM children WHERE id = ?', [child.id])
  sendJson(res, 200, {
    username: fresh?.username ?? null,
    password: fresh?.password_enc ? decryptSecret(fresh.password_enc) : null,
    loginEnabled: fresh?.login_enabled === 1,
    avatarEditable: fresh?.avatar_editable === 1,
  })
}

export default withErrors(handler)
