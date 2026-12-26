import { rotateSession } from '../_lib/auth.js';
import { methodNotAllowed, sendError, sendJson, withErrors } from '../_lib/http.js';
/** POST /api/auth/refresh — rotates the refresh cookie into a new access token. */
const handler = async (req, res) => {
    if (req.method !== 'POST')
        return methodNotAllowed(res, ['POST']);
    const session = await rotateSession(req, res);
    if (!session) {
        return sendError(res, 401, 'invalid_session', 'Your session expired. Sign in again.');
    }
    sendJson(res, 200, session);
};
export default withErrors(handler);
