import { audit } from '../_lib/audit.js';
import { findUserById, issueSession, requireSuperadmin, revokeCurrentSession, } from '../_lib/auth.js';
import { getJson, methodNotAllowed, sendError, sendJson, withErrors } from '../_lib/http.js';
import { str } from '../_lib/validate.js';
/**
 * POST /api/admin/impersonate — "view as" a parent for support/testing.
 * Issues a fresh session acting as the target, remembering the real admin so
 * the session can be exited later. Fully audited.
 */
const handler = async (req, res) => {
    if (req.method !== 'POST')
        return methodNotAllowed(res, ['POST']);
    const auth = await requireSuperadmin(req, res);
    if (!auth)
        return;
    const body = getJson(req);
    const targetId = Number(body.userId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
        return sendError(res, 400, 'invalid_user', 'Choose a user to view as.');
    }
    if (targetId === auth.user.id) {
        return sendError(res, 400, 'cannot_impersonate_self', 'You already are that user.');
    }
    const target = await findUserById(targetId);
    if (!target)
        return sendError(res, 404, 'not_found', 'User not found.');
    if (target.status !== 'active') {
        return sendError(res, 400, 'account_suspended', 'Cannot view a suspended account.');
    }
    // The admin's own cookie session ends here; exit() issues a fresh one.
    await revokeCurrentSession(req, res);
    const session = await issueSession(res, target, {
        remember: true,
        impersonatorId: auth.user.id,
    });
    await audit(auth.user.id, 'session.impersonate.start', 'user', target.id, `${target.email} (${str(target.name)})`);
    sendJson(res, 200, session);
};
export default withErrors(handler);
