import { audit } from '../_lib/audit.js';
import { findUserById, requireUser } from '../_lib/auth.js';
import { getDb } from '../_lib/db.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../_lib/http.js';
import { str } from '../_lib/validate.js';
const COLORS = ['brand', 'gold', 'mint', 'sky', 'rose'];
function parseId(raw) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}
/** PATCH/DELETE /api/children/:id — owner parent or superadmin. */
const handler = async (req, res) => {
    if (req.method !== 'PATCH' && req.method !== 'DELETE')
        return methodNotAllowed(res, ['PATCH', 'DELETE']);
    const auth = await requireUser(req, res);
    if (!auth)
        return;
    const id = parseId(req.query.id);
    if (!id)
        return sendError(res, 400, 'invalid_id', 'Invalid learner id.');
    const db = await getDb();
    const child = await db.get('SELECT * FROM children WHERE id = ?', [id]);
    if (!child)
        return sendError(res, 404, 'not_found', 'Learner not found.');
    const isOwner = child.parent_id === auth.user.id;
    const isAdmin = auth.claims.role === 'superadmin' && !auth.claims.imp;
    if (!isOwner && !isAdmin) {
        return sendError(res, 403, 'forbidden', 'You can only manage your own learners.');
    }
    if (req.method === 'DELETE') {
        await db.run('DELETE FROM children WHERE id = ?', [id]);
        await audit(auth.user.id, 'child.deleted', 'child', id, child.name);
        return sendJson(res, 200, { ok: true });
    }
    /* ---------------------------------- PATCH ---------------------------------- */
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const sets = [];
    const params = [];
    if (body.name !== undefined) {
        const name = str(body.name);
        if (name.length < 1 || name.length > 60) {
            return sendError(res, 400, 'invalid_child', 'Enter a name between 1 and 60 characters.');
        }
        sets.push('name = ?');
        params.push(name);
    }
    if (body.avatar !== undefined) {
        const avatar = str(body.avatar);
        if (!avatar || avatar.length > 8)
            return sendError(res, 400, 'invalid_child', 'Pick a valid avatar.');
        sets.push('avatar = ?');
        params.push(avatar);
    }
    if (body.color !== undefined) {
        const color = str(body.color);
        if (!COLORS.includes(color))
            return sendError(res, 400, 'invalid_child', 'Pick a valid colour.');
        sets.push('color = ?');
        params.push(color);
    }
    if (body.grade !== undefined) {
        const grade = body.grade === null || body.grade === '' ? null : str(body.grade);
        if (grade && grade.length > 24)
            return sendError(res, 400, 'invalid_child', 'Grade label is too long.');
        sets.push('grade = ?');
        params.push(grade);
    }
    // Reassignment is a superadmin support action ("mapping of the child" fixes).
    if (body.parentId !== undefined) {
        if (!isAdmin)
            return sendError(res, 403, 'forbidden', 'Only super admins can reassign learners.');
        const parentId = Number(body.parentId);
        const newParent = await findUserById(parentId);
        if (!newParent || newParent.role !== 'parent' || newParent.status !== 'active') {
            return sendError(res, 400, 'invalid_parent', 'Choose an active parent account.');
        }
        if (newParent.id !== child.parent_id) {
            sets.push('parent_id = ?');
            params.push(newParent.id);
            await audit(auth.user.id, 'child.reassigned', 'child', id, `${child.name}: → ${newParent.email}`);
        }
    }
    if (sets.length === 0)
        return sendError(res, 400, 'nothing_to_update', 'Nothing to update.');
    sets.push('updated_at = CURRENT_TIMESTAMP');
    params.push(id);
    await db.run(`UPDATE children SET ${sets.join(', ')} WHERE id = ?`, params);
    const fresh = await db.get('SELECT * FROM children WHERE id = ?', [id]);
    await audit(auth.user.id, 'child.updated', 'child', id, child.name);
    sendJson(res, 200, { child: fresh });
};
export default withErrors(handler);
