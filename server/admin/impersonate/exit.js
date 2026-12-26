import { audit } from '../../_lib/audit.js';
import { issueSession, requireUser, revokeCurrentSession } from '../../_lib/auth.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../../_lib/http.js';
/** POST /api/admin/impersonate/exit — end a support session, back to the admin. */
const handler = async (req, res) => {
    if (req.method !== 'POST')
        return methodNotAllowed(res, ['POST']);
    const auth = await requireUser(req, res);
    if (!auth)
        return;
    if (!auth.claims.imp || !auth.impersonator) {
        return sendError(res, 400, 'not_impersonating', 'No support session is active.');
    }
    const admin = auth.impersonator;
    await revokeCurrentSession(req, res);
    const session = await issueSession(res, admin, { remember: true });
    await audit(admin.id, 'session.impersonate.exit', 'user', auth.user.id, auth.user.email);
    sendJson(res, 200, session);
};
export default withErrors(handler);
