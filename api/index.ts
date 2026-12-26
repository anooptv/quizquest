import { sendError, withErrors, type ApiRequest, type Handler } from '../server/_lib/http.js'
import health from '../server/health.js'
import profile from '../server/profile.js'
import listChildren from '../server/children.js'
import childById from '../server/children/[id].js'
import register from '../server/auth/register.js'
import login from '../server/auth/login.js'
import logout from '../server/auth/logout.js'
import refresh from '../server/auth/refresh.js'
import me from '../server/auth/me.js'
import adminUsers from '../server/admin/users.js'
import adminUserById from '../server/admin/users/[id].js'
import adminChildren from '../server/admin/children.js'
import adminAudit from '../server/admin/audit.js'
import adminImpersonate from '../server/admin/impersonate.js'
import adminImpersonateExit from '../server/admin/impersonate/exit.js'
import themes from '../server/themes.js'
import quizzes from '../server/quizzes.js'
import quizById from '../server/quizzes/[id].js'
import quizQuestions from '../server/quizzes/[id]/questions.js'
import quizImport from '../server/quizzes/[id]/import.js'
import quizAssign from '../server/quizzes/[id]/assign.js'
import quizAttempts from '../server/quizzes/[id]/attempts.js'
import childLogin from '../server/auth/child-login.js'
import childLogout from '../server/auth/child-logout.js'
import childRefresh from '../server/auth/child-refresh.js'
import childCredentials from '../server/children/[id]/credentials.js'
import childProgress from '../server/children/[id]/progress.js'
import playMe from '../server/play/me.js'
import playGames from '../server/play/games.js'
import playAvatar from '../server/play/avatar.js'
import playStart from '../server/play/start.js'
import playAnswer from '../server/play/answer.js'
import playFinish from '../server/play/finish.js'
import playAttempt from '../server/play/attempt.js'
import playStory from '../server/play/story.js'
import stories from '../server/stories.js'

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
  { pattern: /^\/api\/auth\/child-login$/, handler: childLogin },
  { pattern: /^\/api\/auth\/child-logout$/, handler: childLogout },
  { pattern: /^\/api\/auth\/child-refresh$/, handler: childRefresh },
  { pattern: /^\/api\/profile$/, handler: profile },
  { pattern: /^\/api\/children$/, handler: listChildren },
  { pattern: /^\/api\/children\/([^/]+)\/credentials$/, handler: childCredentials },
  { pattern: /^\/api\/children\/([^/]+)\/progress$/, handler: childProgress },
  { pattern: /^\/api\/children\/([^/]+)$/, handler: childById },
  { pattern: /^\/api\/play\/me$/, handler: playMe },
  { pattern: /^\/api\/play\/games$/, handler: playGames },
  { pattern: /^\/api\/play\/avatar$/, handler: playAvatar },
  { pattern: /^\/api\/play\/story$/, handler: playStory },
  // Game engine — the specific sub-paths MUST precede /attempts/:id.
  { pattern: /^\/api\/play\/quizzes\/([^/]+)\/start$/, handler: playStart },
  { pattern: /^\/api\/play\/attempts\/([^/]+)\/answer$/, handler: playAnswer },
  { pattern: /^\/api\/play\/attempts\/([^/]+)\/finish$/, handler: playFinish },
  { pattern: /^\/api\/play\/attempts\/([^/]+)$/, handler: playAttempt },
  { pattern: /^\/api\/admin\/users$/, handler: adminUsers },
  { pattern: /^\/api\/admin\/users\/([^/]+)$/, handler: adminUserById },
  { pattern: /^\/api\/admin\/children$/, handler: adminChildren },
  { pattern: /^\/api\/admin\/audit$/, handler: adminAudit },
  { pattern: /^\/api\/admin\/impersonate$/, handler: adminImpersonate },
  { pattern: /^\/api\/admin\/impersonate\/exit$/, handler: adminImpersonateExit },
  { pattern: /^\/api\/themes$/, handler: themes },
  { pattern: /^\/api\/stories$/, handler: stories },
  { pattern: /^\/api\/quizzes$/, handler: quizzes },
  { pattern: /^\/api\/quizzes\/([^/]+)\/questions$/, handler: quizQuestions },
  { pattern: /^\/api\/quizzes\/([^/]+)\/import$/, handler: quizImport },
  { pattern: /^\/api\/quizzes\/([^/]+)\/assign$/, handler: quizAssign },
  { pattern: /^\/api\/quizzes\/([^/]+)\/attempts$/, handler: quizAttempts },
  { pattern: /^\/api\/quizzes\/([^/]+)$/, handler: quizById },
]

/**
 * Original request path (query string stripped, trailing slash trimmed).
 *
 * The vercel.json rewrite passes the path tail explicitly as `?p=…` so the
 * router works whether or not the platform rewrites `req.url`; locally the dev
 * plugin serves the original URL directly and never sets `p`.
 */
function requestPath(req: ApiRequest): string {
  const p = req.query?.p
  const tail = Array.isArray(p) ? p[0] : p
  if (typeof tail === 'string' && tail.length > 0) return `/api/${tail.replace(/\/+$/, '')}`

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
