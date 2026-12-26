import { audit } from '../../_lib/audit.js';
import { findUserByEmail, findUserById, requireSuperadmin, revokeUserSessions, toPublicUser } from '../../_lib/auth.js';
import { getDb } from '../../_lib/db.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../../_lib/http.js';
import { hashPassword } from '../../_lib/security.js';
import { EMAIL_RE, isValidName, isValidPassword, str } from '../../_lib/validate.js';
function parseId(raw) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}
/**
 * PATCH /api/admin/users/:id — superadmin corrections: role, status,
 * name/email fixes and password resets (with audit trail).
 */
const handler = async (req, res) => {
    if (req.method !== 'PATCH')
        return methodNotAllowed(res, ['PATCH']);
    const auth = await requireSuperadmin(req, res);
    if (!auth)
        return;
    const id = parseId(req.query.id);
    if (!id)
        return sendError(res, 400, 'invalid_id', 'Invalid user id.');
    if (id === auth.user.id) {
        return sendError(res, 400, 'self_modification', 'Use your profile page to change your own details.');
    }
    const target = await findUserById(id);
    if (!target)
        return sendError(res, 404, 'not_found', 'User not found.');
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const db = await getDb();
    let updated = false;
    if (body.role !== undefined) {
        const role = str(body.role);
        if (role !== 'parent' && role !== 'superadmin') {
            return sendError(res, 400, 'invalid_role', 'Role must be parent or superadmin.');
        }
        if (role !== target.role) {
            await db.run("UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [role, id]);
            await audit(auth.user.id, 'user.role_change', 'user', id, `${target.email}: ${target.role} → ${role}`);
            updated = true;
        }
    }
    if (body.status !== undefined) {
        const status = str(body.status);
        if (status !== 'active' && status !== 'suspended') {
            return sendError(res, 400, 'invalid_status', 'Status must be active or suspended.');
        }
        if (status !== target.status) {
            await db.run("UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [status, id]);
            if (status === 'suspended')
                await revokeUserSessions(id);
            await audit(auth.user.id, 'user.status_change', 'user', id, `${target.email}: ${status}`);
            updated = true;
        }
    }
    if (body.name !== undefined) {
        const name = str(body.name);
        if (!isValidName(name)) {
            return sendError(res, 400, 'invalid_name', 'Enter a name between 2 and 80 characters.');
        }
        if (name !== target.name) {
            await db.run('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [name, id]);
            updated = true;
        }
    }
    if (body.email !== undefined) {
        const email = str(body.email).toLowerCase();
        if (!EMAIL_RE.test(email))
            return sendError(res, 400, 'invalid_email', 'That email doesn’t look right.');
        if (email !== target.email) {
            const taken = await findUserByEmail(email);
            if (taken && taken.id !== target.id) {
                return sendError(res, 409, 'email_taken', 'Another account already uses that email.');
            }
            await db.run('UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [email, id]);
            await audit(auth.user.id, 'user.email_change', 'user', id, `${target.email} → ${email}`);
            updated = true;
        }
    }
    if (body.password !== undefined) {
        const password = String(body.password);
        if (!isValidPassword(password)) {
            return sendError(res, 400, 'invalid_password', 'Use at least 8 characters.');
        }
        await db.run('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
            hashPassword(password),
            id,
        ]);
        await revokeUserSessions(id);
        await audit(auth.user.id, 'user.password_reset', 'user', id, target.email);
        updated = true;
    }
    if (!updated)
        return sendError(res, 400, 'nothing_to_update', 'Nothing to update.');
    const fresh = await findUserById(id);
    sendJson(res, 200, { user: toPublicUser(fresh ?? target) });
};
export default withErrors(handler);
