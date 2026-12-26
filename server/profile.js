import { audit } from './_lib/audit.js';
import { findUserByEmail, requireUser, revokeUserSessions, toPublicUser } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { REFRESH_COOKIE, hashPassword, hashRefreshToken, verifyPassword } from './_lib/security.js';
import { getJson, methodNotAllowed, sendError, sendJson, withErrors, } from './_lib/http.js';
import { EMAIL_RE, isValidName, isValidPassword, str } from './_lib/validate.js';
async function currentSessionTokenId(req) {
    const raw = req.cookies[REFRESH_COOKIE];
    if (!raw)
        return undefined;
    const db = await getDb();
    const row = await db.get('SELECT id FROM refresh_tokens WHERE token_hash = ?', [
        hashRefreshToken(raw),
    ]);
    return row?.id;
}
/** GET/PATCH /api/profile — the signed-in parent's own profile. */
const handler = async (req, res) => {
    if (req.method === 'GET') {
        const auth = await requireUser(req, res);
        if (!auth)
            return;
        return sendJson(res, 200, { user: toPublicUser(auth.user) });
    }
    if (req.method !== 'PATCH')
        return methodNotAllowed(res, ['GET', 'PATCH']);
    const auth = await requireUser(req, res);
    if (!auth)
        return;
    const body = getJson(req);
    const name = body.name === undefined ? undefined : str(body.name);
    const email = body.email === undefined ? undefined : str(body.email).toLowerCase();
    const newPassword = body.newPassword === undefined ? undefined : String(body.newPassword);
    if (name === undefined && email === undefined && newPassword === undefined) {
        return sendError(res, 400, 'nothing_to_update', 'Nothing to update.');
    }
    const db = await getDb();
    if (name !== undefined && name !== auth.user.name) {
        if (!isValidName(name)) {
            return sendError(res, 400, 'invalid_name', 'Enter a name between 2 and 80 characters.');
        }
        await db.run('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
            name,
            auth.user.id,
        ]);
        await audit(auth.user.id, 'user.profile_update', 'user', auth.user.id, 'name');
    }
    if (email !== undefined && email !== auth.user.email) {
        if (!EMAIL_RE.test(email)) {
            return sendError(res, 400, 'invalid_email', 'That email doesn’t look right.');
        }
        const taken = await findUserByEmail(email);
        if (taken && taken.id !== auth.user.id) {
            return sendError(res, 409, 'email_taken', 'Another account already uses that email.');
        }
        await db.run('UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
            email,
            auth.user.id,
        ]);
        await audit(auth.user.id, 'user.email_change', 'user', auth.user.id, email);
    }
    if (newPassword !== undefined) {
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        if (!verifyPassword(currentPassword, auth.user.password_hash)) {
            return sendError(res, 403, 'wrong_password', 'Your current password is incorrect.');
        }
        if (!isValidPassword(newPassword)) {
            return sendError(res, 400, 'invalid_password', 'Use at least 8 characters.');
        }
        await db.run('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
            hashPassword(newPassword),
            auth.user.id,
        ]);
        // Keep the current session alive, drop every other session.
        const keepId = await currentSessionTokenId(req);
        await revokeUserSessions(auth.user.id, keepId);
        await audit(auth.user.id, 'user.password_change', 'user', auth.user.id);
    }
    const fresh = await db.get('SELECT * FROM users WHERE id = ?', [auth.user.id]);
    sendJson(res, 200, { user: toPublicUser(fresh ?? auth.user) });
};
export default withErrors(handler);
