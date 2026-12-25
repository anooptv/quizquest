import { sendError, withErrors, type ApiRequest, type Handler } from '../server/_lib/http'
import health from '../server/health'
import profile from '../server/profile'
import listChildren from '../server/children'
import childById from '../server/children/[id]'
import register from '../server/auth/register'
import login from '../server/auth/login'
import logout from '../server/auth/logout'
import refresh from '../server/auth/refresh'
import me from '../server/auth/me'
import adminUsers from '../server/admin/users'
import adminUserById from '../server/admin/users/[id]'
import adminChildren from '../server/admin/children'
import adminAudit from '../server/admin/audit'
import adminImpersonate from '../server/admin/impersonate'
import adminImpersonateExit from '../server/admin/impersonate/exit'

/**
 * The whole API ships as ONE serverless function.
 *
 * Vercel Hobby allows at most 12 functions per deployment, and Phase 2 will
 * keep adding endpoints (quests, progress, badges…) — so every `/api/*` request
 * is rewritten here by vercel.json (`/api/(.*)` → `/api/index`). The original
 * request path arrives in `req.url` and is dispatched to the individual
 * handlers in `server/` (plain modules, never counted as functions).
 *
 * NOTE: a catch-all file like `api/[...path].ts` is NOT supported for
 * non-Next.js apps on Vercel — it only matches one path segment and breaks
 * bundling. `api/index.ts` + the rewrite is the documented pattern.
 *
 * Handlers do their own method dispatch (`methodNotAllowed`), so matching is
 * path-only. Dynamic `[id]` routes expose the segment as `req.query.id`,
 * exactly as Vercel would for a real `api/children/[id].ts` file — the dev
 * plugin in vite.config.ts sets the same shape locally.
 */

interface Route {
  /** Matched against the full path, e.g. `/api/children/1`. */
  pattern: RegExp
  handler: Handler
}

const routes: Route[] = [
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
]

/** Original request path (query string stripped, trailing slash trimmed). */
function requestPath(req: ApiRequest): string {
  const raw = (req.url ?? '/').split('?')[0]
  return raw.length > 1 ? raw.replace(/\/+$/, '') : raw
}

const handler: Handler = async (req, res) => {
  const path = requestPath(req)

  for (const route of routes) {
    const match = path.match(route.pattern)
    if (match) {
      if (match[1] !== undefined) req.query.id = match[1]
      await route.handler(req, res)
      return
    }
  }

  sendError(res, 404, 'not_found', 'No such API endpoint.')
}

export default withErrors(handler)
