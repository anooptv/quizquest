import { sendError, withErrors } from '../server/_lib/http.js';
import health from '../server/health.js';
import profile from '../server/profile.js';
import listChildren from '../server/children.js';
import childById from '../server/children/[id].js';
import register from '../server/auth/register.js';
import login from '../server/auth/login.js';
import logout from '../server/auth/logout.js';
import refresh from '../server/auth/refresh.js';
import me from '../server/auth/me.js';
import adminUsers from '../server/admin/users.js';
import adminUserById from '../server/admin/users/[id].js';
import adminChildren from '../server/admin/children.js';
import adminAudit from '../server/admin/audit.js';
import adminImpersonate from '../server/admin/impersonate.js';
import adminImpersonateExit from '../server/admin/impersonate/exit.js';
import themes from '../server/themes.js';
import quizzes from '../server/quizzes.js';
import quizById from '../server/quizzes/[id].js';
import quizQuestions from '../server/quizzes/[id]/questions.js';
import quizImport from '../server/quizzes/[id]/import.js';
import quizAssign from '../server/quizzes/[id]/assign.js';
import quizAttempts from '../server/quizzes/[id]/attempts.js';
const routes = [
    { pattern: /^\/api\/health$/, handler: health },
    { pattern: /^\/api\/auth\/register$/, handler: register },
    { pattern: /^\/api\/auth\/login$/, handler: login },
    { pattern: /^\/api\/auth\/logout$/, handler: logout },
    { pattern: /^\/api\/auth\/refresh$/, handler: refresh },
    { pattern: /^\/api\/auth\/me$/, handler: me },
    { pattern: /^\/api\/profile$/, handler: profile },
    { pattern: /^\/api\/children$/, handler: listChildren },
    { pattern: /^\/api\/children\/([^/]+)$/, handler: childById },
    { pattern: /^\/api\/admin\/users$/, handler: adminUsers },
    { pattern: /^\/api\/admin\/users\/([^/]+)$/, handler: adminUserById },
    { pattern: /^\/api\/admin\/children$/, handler: adminChildren },
    { pattern: /^\/api\/admin\/audit$/, handler: adminAudit },
    { pattern: /^\/api\/admin\/impersonate$/, handler: adminImpersonate },
    { pattern: /^\/api\/admin\/impersonate\/exit$/, handler: adminImpersonateExit },
    { pattern: /^\/api\/themes$/, handler: themes },
    { pattern: /^\/api\/quizzes$/, handler: quizzes },
    { pattern: /^\/api\/quizzes\/([^/]+)\/questions$/, handler: quizQuestions },
    { pattern: /^\/api\/quizzes\/([^/]+)\/import$/, handler: quizImport },
    { pattern: /^\/api\/quizzes\/([^/]+)\/assign$/, handler: quizAssign },
    { pattern: /^\/api\/quizzes\/([^/]+)\/attempts$/, handler: quizAttempts },
    { pattern: /^\/api\/quizzes\/([^/]+)$/, handler: quizById },
];
/**
 * Original request path (query string stripped, trailing slash trimmed).
 *
 * The vercel.json rewrite passes the path tail explicitly as `?p=…` so the
 * router works whether or not the platform rewrites `req.url`; locally the dev
 * plugin serves the original URL directly and never sets `p`.
 */
function requestPath(req) {
    const p = req.query?.p;
    const tail = Array.isArray(p) ? p[0] : p;
    if (typeof tail === 'string' && tail.length > 0)
        return `/api/${tail.replace(/\/+$/, '')}`;
    const raw = (req.url ?? '/').split('?')[0];
    return raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
}
const handler = async (req, res) => {
    const path = requestPath(req);
    for (const route of routes) {
        const match = path.match(route.pattern);
        if (match) {
            if (match[1] !== undefined)
                req.query.id = match[1];
            await route.handler(req, res);
            return;
        }
    }
    sendError(res, 404, 'not_found', 'No such API endpoint.');
};
export default withErrors(handler);
