import { requireUser, toPublicUser } from '../_lib/auth.js';
import { methodNotAllowed, sendJson, withErrors } from '../_lib/http.js';
/** GET /api/auth/me — current user + impersonation state. */
const handler = async (req, res) => {
    if (req.method !== 'GET')
        return methodNotAllowed(res, ['GET']);
    const auth = await requireUser(req, res);
    if (!auth)
        return;
    sendJson(res, 200, {
        user: toPublicUser(auth.user),
        impersonating: Boolean(auth.impersonator),
        ...(auth.impersonator ? { impersonatorName: auth.impersonator.name } : {}),
    });
};
export default withErrors(handler);
