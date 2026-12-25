# 🤝 HANDOFF — QuizQuest Kids

> **Purpose:** resume work in a fresh session with full context.
> **Last updated:** 2026-12-25 · **Phase:** 2a complete + **deployed to production (Vercel + Turso, all checks green)** · **Next:** Phase 2 quests/progress/badges API

---

## 1. Current status

| Item | Status |
| --- | --- |
| Phase 1 UI prototype | ✅ Complete, committed, pushed |
| Phase 2a — authentication & user management | ✅ Implemented + 28/28 API tests + user-tested locally + **pushed to GitHub** |
| Logout everywhere fix | ✅ Navbar (desktop+mobile) + login/register "signed in as" banner with Log out; login form no longer blocked by an existing session |
| GitHub repo | ✅ https://github.com/anooptv/quizquest (public, `main` branch) |
| CI (GitHub Actions) | ✅ `.github/workflows/ci.yml` — typecheck + build, passing |
| Vercel deployment | ✅ `https://quizquest-ten.vercel.app` (live: Vercel + Turso, `iad1`) — **not** `quizquest.vercel.app` (stale Phase 1, see §6) |
| Local dev | `start-dev.bat` (double-click) / `npm run dev` (5173) — **serves frontend + API**; `stop-dev.bat` to stop |
| Git identity (repo-local) | `Anoop <anooptv@users.noreply.github.com>` |
| Auth for pushes | GitHub CLI (`gh`) installed & authenticated as `anooptv` with `repo` + `workflow` scopes |

---

## 2. What exists

### Routes
| Route | Page | File | Guard |
| --- | --- | --- | --- |
| `/` | Landing | `src/pages/LandingPage.tsx` | — |
| `/login` | Login (real API submit) | `src/pages/LoginPage.tsx` | `GuestOnly` |
| `/register` | Parent registration (real API submit) | `src/pages/RegisterPage.tsx` | `GuestOnly` |
| `/parent` | Parent dashboard | `src/pages/ParentDashboard.tsx` | `RequireAuth` |
| `/parent/children` | Learner profiles (avatar, name, grade) | `src/pages/ChildrenPage.tsx` | `RequireAuth` |
| `/parent/profile` | Parent profile + password change | `src/pages/ProfilePage.tsx` | `RequireAuth` |
| `/child` | Child UI **preview** (no child login exists) | `src/pages/ChildDashboard.tsx` | `RequireAuth` |
| `/admin` | Superadmin: users, health, audit trail | `src/pages/AdminUsersPage.tsx` | `RequireAuth superadminOnly` |
| `/admin/children` | Superadmin: learner↔parent mapping fixes | `src/pages/AdminChildrenPage.tsx` | `RequireAuth superadminOnly` |
| `*` | 404 | `src/pages/NotFoundPage.tsx` | — |

Routing lives in `src/App.tsx` (React Router 6) wrapped in `AuthProvider`; `ScrollManager` kept.

### Auth architecture (Phase 2a)
- **Access token:** JWT HS256, 15 min, held **in memory only** (`src/lib/api.ts`). Claims: `sub`, `role`, `name`, `email`, `imp` (impersonator id).
- **Refresh token:** random 32-byte, SHA-256-hashed in DB, **httpOnly cookie `qq_rt`** (`Path=/api`, `SameSite=Lax`, `Secure` in prod), 30 days, **rotated on every refresh**; reuse of a rotated token revokes all of that user's sessions.
- **Client:** `src/lib/auth.tsx` (AuthProvider/useAuth) bootstraps via `POST /api/auth/refresh` on load; `apiFetch` auto-refreshes once on 401. Single-flight refresh (StrictMode-safe).
- **Roles:** `parent` (owns learner profiles) and `superadmin`. **Children never authenticate** — learner rows live under a parent; profiles are edited by the parent (or a superadmin in a support view).
- **Superadmin seed:** on first login attempt, if `SUPERADMIN_EMAIL` + `SUPERADMIN_PASSWORD` env are set and the email doesn't exist, the account is created as `superadmin`.
- **Impersonation ("view as"):** `POST /api/admin/impersonate` issues a session for the target with `imp` claim; admin APIs are **blocked while impersonating** (forces "support view" mindset); `POST /api/admin/impersonate/exit` returns to a fresh admin session. Gold floating banner in `DashboardShell` with **Exit view**. All audited.
- **Password hashing:** scrypt (N=16384, r=8, p=1), constant-time compare; dummy verify for unknown emails.
- **Audit trail:** `audit_log` table — logins, registrations, role/status/email changes, password resets, impersonation start/exit, learner create/update/delete/reassign. Shown on `/admin`.

### API (ONE Vercel serverless function + handler modules)
> **Why one function:** Vercel Hobby allows max **12 serverless functions per
> deployment** — a deploy with 15 files failed. Now `api/index.ts` is the
> only function: `vercel.json` rewrites every `/api/*` request to it (with the
> original path in `?p=…`) and it dispatches to handlers in **`server/`**
> (plain modules, never counted). Phase 2 endpoints (quests, progress…) can be
> added without ever hitting the limit again. A catch-all `api/[...path].ts`
> does NOT work for non-Next.js apps on Vercel.

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/health` | GET | — | environment, **region**, database mode |
| `/api/auth/register` | POST | — | parent signup → session |
| `/api/auth/login` | POST | — | parent/superadmin login → session (seeds superadmin) |
| `/api/auth/logout` | POST | cookie | revoke refresh token |
| `/api/auth/refresh` | POST | cookie | rotate → new access token |
| `/api/auth/me` | GET | Bearer | current user + impersonation state |
| `/api/profile` | GET/PATCH | Bearer | name/email/password change |
| `/api/children` | GET/POST | Bearer (parent) | learner profiles |
| `/api/children/:id` | PATCH/DELETE | owner or superadmin | edit/delete; `parentId` reassign = superadmin |
| `/api/admin/users` | GET | superadmin | users + learner counts |
| `/api/admin/users/:id` | PATCH | superadmin | role/status/name/email/password (audit, no self-edit) |
| `/api/admin/children` | GET | superadmin | all learners with parent info |
| `/api/admin/audit` | GET | superadmin | last 50 audit entries |
| `/api/admin/impersonate` | POST | superadmin | start support view |
| `/api/admin/impersonate/exit` | POST | support session | end support view |

Routing table lives in `api/index.ts` (path-only match on `req.query.p` /
`req.url`; handlers do their own method dispatch; `[id]` segments exposed as
`req.query.id`). Shared server
code: `server/_lib/` — `http.ts` (Vercel req/res types, cookies, `withErrors`), `env.ts` (region/env getters, **fails closed without `AUTH_SECRET` in prod**), `db.ts` (driver switch), `security.ts` (scrypt+JWT), `auth.ts` (sessions/guards), `audit.ts`, `validate.ts`.

### Database
- **Dev region (local):** SQLite file `data/dev.db` (gitignored) via `better-sqlite3` (devDependency, loaded by variable-specifier dynamic import so it is never bundled for Vercel).
- **Prod region (Vercel):** Turso/libSQL via `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (same schema, plain SQLite SQL). Without them, API answers `503 db_unavailable` and `/api/health` reports `database: unconfigured`.
- Schema (auto-created): `users`, `refresh_tokens` (rotation + impersonator), `children`, `audit_log`.
- Region label: `VERCEL_REGION` on Vercel, `local` in dev — surfaced at `/api/health` and on `/admin`.

### Dev-region API runner
`vite.config.ts` contains a **dev-only plugin** that loads the same `api/index.ts` router inside `npm run dev` (parses body/cookies/query, serves the original `/api/*` URL so `req.url` routing works, patches `res.status().json()`), so no `vercel dev` is needed. It also loads `.env.local` into `process.env`. `npm run preview` does **not** serve the API — use `npm run dev`.

### Frontend auth plumbing
- `src/lib/api.ts` — typed client, `ApiError {status, code, message}`, auto refresh-retry, `authApi`/`childrenApi`.
- `src/lib/auth.tsx` — `AuthProvider`, `useAuth()` → `{status, user, impersonating, login, register, logout, impersonate, exitImpersonation, updateUser}`.
- `src/components/AuthGuard.tsx` — `RequireAuth` (+`superadminOnly`), `GuestOnly`, full-screen loader.
- `DashboardShell` — nav items now support `to` links, **real logout**, impersonation banner.
- Social (Google/Apple/GitHub) buttons disabled with `title="… arrives in Phase 3"`; “Forgot password?” still a stub.

### Component library / design tokens (Phase 1, unchanged)
- `src/components/ui/`: `Button` (8 variants × 3 sizes, Link/a/button), `Card`, `Badge`, `Input` (TextField/PasswordField), `Section`, `ProgressBar`, `Reveal`, `Notice`, `Avatar` (**now accepts `emoji`**), `Logo`.
- Layouts: `MarketingLayout`, `AuthLayout`, `Navbar`, `Footer`; `dashboard/DashboardShell.tsx` (sidebar+topbar+drawer).
- Tokens: `tailwind.config.cjs` semantic colors + brand scales (violet `#7C5CFF`, gold `#FFB522`, mint `#2CE59B`); `:root`/`.dark` in `src/index.css`; Fredoka + Plus Jakarta Sans; `.glass`, `.surface-card`, `.text-gradient`, `.glow-*`, `.reveal`.

---

## 3. Conventions to keep following

- TypeScript **strict** + `noUnusedLocals` — build fails on unused imports (three projects: `tsconfig.app.json` → `src`, `tsconfig.node.json` → `vite.config.ts`, **`tsconfig.api.json` → `api`**, all referenced from `tsconfig.json`).
- Path alias `@/*` → `src/*`; join classes with `cn()` from `src/lib/utils.ts`; `formatDbTime()` for SQLite timestamps.
- No images — code-drawn SVG/CSS, icons from `lucide-react`.
- Buttons: never raw `<button>` for CTAs — use `ui/Button`; icon-only utility buttons may be raw.
- Placeholder features get `title="Arrives in Phase X"` + disabled/Soon badge.
- Prefer semantic tokens (`bg-surface`, `text-muted`, `border-line`) over raw slate colors.
- API handlers: `const handler: Handler = …` in `server/` + dispatch entry is `export default withErrors(handler)`; validate with `str()`/`validate.ts`; send errors via `sendError(res, status, code, message)`; write `audit(...)` for support-relevant actions. New endpoints: add module under `server/`, register its pattern in `api/index.ts`.
- **Relative imports in `server/` and `api/` MUST carry an explicit `.js` extension** (`from './_lib/http.js'`) — package.json is `"type": "module"`, Vercel transpiles without bundling, and pure ESM never resolves extensionless imports (this exact bug crashed prod for hours; TS `bundler` resolution and Vite both map `.js` → `.ts` automatically).

---

## 4. Remaining Phase 2 scope

1. ~~Auth (register/login/logout/profiles/superadmin/user mgmt/SQLite/Vercel-compat)~~ ✅ Phase 2a.
2. ~~Wire dashboards to real data~~ ✅ — `ParentDashboard` loads `GET /api/children` (loading/error/empty states); `ChildDashboard` reads `location.state.childId` (falls back to first learner). Quest/XP/badge metrics are still deterministic samples until item 3. Shared `asAvatarTone()` lives in `src/components/ui/Avatar.tsx`.
3. Quests/progress/badges API + schema (quests, questions, attempts, badges, rewards).
4. Password reset (email), OAuth social login, login rate limiting.
5. Payments (Phase 3) — pricing buttons still `disabled` by design.

---

## 5. Commands

```bash
npm install          # deps (Node >= 20, .nvmrc = 24)
npm run dev          # dev server http://localhost:5173 — includes /api (SQLite)
npm run build        # tsc -b (src + vite config + api) + vite build → dist/
npm run preview      # serve dist/ locally (NO api — use dev for API tests)
npm run typecheck    # same tsc -b used by CI
git add . && git commit -m "type: message" && git push   # gh credentials configured
gh run list --repo anooptv/quizquest                     # CI status
```

---

## 6. Testing & deployment notes (Phase 2a)

### Local test (dev region)
1. **Double-click `start-dev.bat`** — checks Node/deps, starts the dev server in its own window,
   waits for `/api/health`, opens the browser. `stop-dev.bat` stops it (or close the server window).
   Equivalent: `npm run dev` → http://localhost:5173
2. `.env.local` already exists (gitignored) with dev values:
   `SUPERADMIN_EMAIL=admin@quizquest.dev`, `SUPERADMIN_PASSWORD=Admin123!`, dev `AUTH_SECRET`.
3. **Test accounts in the local DB** (created during user test; delete `data\dev.db*` to wipe):
   - Parent: `anooptv@test.dev` / `avyan123`
   - Superadmin: `admin@quizquest.dev` / `Admin123!`
4. Things to try:
   - `/register` → parent → `/parent` → **My learners** (avatar/colour/grade) → **Profile**.
   - Navbar/sidebar **Log out** works from anywhere; on `/login` a signed-in banner offers
     **Log out / Dashboard** and the form switches accounts directly (no forced redirect).
   - Superadmin `/admin` → **View as** parent (gold banner → Exit view), suspend/activate,
     role change, reset password, deployment health, audit trail.
   - `/admin/children` → **Reassign** a learner to another parent.
5. Fresh start: delete `data\dev.db*` — schema and superadmin re-create automatically.
6. API responses are logged in the dev server terminal (`[api] METHOD /path`).

### Vercel (prod region) — DEPLOYED ✅ (2026-12-25)
- **Canonical production URL: https://quizquest-ten.vercel.app** (project `quizquest`, account `anoopkumartv-6153`, linked via gitignored `.vercel/project.json`).
- ⚠️ **Only `quizquest-ten.vercel.app` is verified ours.** The other `quizquest*.vercel.app` URLs are NOT safe to test against:
  - `https://quizquest.vercel.app` → stale 11-day-old Phase 1 build (`assets/index-4ca5930c.js`); `vercel alias set` fails with "already in use".
  - `https://quizquest-anoopkumartv-6153.vercel.app` → serves a **foreign Next.js app** (`/_next/static/…`, `data-dpl-id="dpl_FNDjS8xrdsMfWcLdAa4joct9KEV7"`, 614KB HTML) even though `vercel alias ls` claims this alias points at the current production deployment — CLI metadata disagrees with reality, and `/api/health` there does not answer. **Check the Domains/Deployments tabs in the Vercel web dashboard** to see what actually owns these two subdomains (worth doing alongside reviewing account activity — an odd instruction string also appeared in CLI output once on 2026-12-24).
- Function region `iad1` matches Turso `aws-us-east-1` (low latency).
- Env vars set in Vercel (Production): `AUTH_SECRET`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`. App **fails closed** without `AUTH_SECRET`.
- **Prod superadmin:** `admin@quizquest.dev` / `kAptVIt-PiPolCa1` (first login seeds it into Turso). Dev credentials differ (`Admin123!`) — never commit either.
- Prod parent test account: `prod1@test.dev` / `Password1!` (created during verification).
- Deploy: `npx vercel --prod` (from repo root, CLI logged in). CI (GitHub Actions) runs `npm run build` on every push — green.
- Architecture that made it work (do NOT regress):
  - ONE serverless function: `api/index.ts` (Hobby = 12-function limit). `vercel.json` rewrites `/api/(.*)` → `/api/index?p=$1` **before** the SPA rewrite; the router in `api/index.ts` prefers `req.query.p`, falls back to `req.url`. A catch-all `api/[...path].ts` does NOT work for non-Next apps.
  - All relative imports in `server/`+`api/` end in `.js` (ESM runtime; see §3).
- Verification done (2026-12-25), **10/10 green** against quizquest-ten: health (`env=prod region=iad1 db=turso`), homepage SPA, superadmin login (seeds Turso), 3-segment `/api/admin/users`, parent register, children create+patch by id, `?limit=` query survives rewrite, impersonate→exit, deep-route 404, `/login` SPA route.
- **Without Turso yet:** deploy still works — SPA loads, API answers `503 db_unavailable`, `/api/health` shows `database: unconfigured`.

### Verification done
- **Prod (2026-12-25):** 10/10 live checks — see the Vercel section above.
- Local (2026-12-25, after `.js`-extension + dashboard work): `npx tsc -b` green, `npm run build` green, 8/8 API smoke (login, users, me, register, children CRUD by id, impersonate/exit, logout, 404).
- Earlier (2026-12-24): 28/28 curl-level API tests: register, login (good/bad password), me, refresh rotation, logout, children CRUD, superadmin seed+login, user list, impersonate → write lands on parent → admin APIs blocked while impersonating → exit, reassign mapping, suspend→login blocked→reactivate, audit entries, profile patch, wrong-current-password rejected, password change, dupe email 409, no-token 401, role change, self-suspend blocked.

---

## 7. 📌 Prompt to continue (paste into a fresh session)

```
Continue building QuizQuest Kids: read HANDOFF.md in the repo root
(git: https://github.com/anooptv/quizquest, local path C:\Projects\QuizQuest).

Phase 2a auth is DONE and DEPLOYED: production is live at
https://quizquest-ten.vercel.app (Vercel + Turso, iad1) — verify with
GET /api/health before starting (env=prod, db=turso). Do NOT use
quizquest.vercel.app (stale old build, see HANDOFF §6). Dashboards are
wired to real learner data. All CI green.

Next: Phase 2 quests/progress/badges API + schema (HANDOFF §4 item 3).
Remember: new endpoints = module in server/ + pattern in api/index.ts,
relative imports need explicit .js extensions (HANDOFF §3).

Follow HANDOFF §3 conventions. Run npm run build before each commit.
If anything in HANDOFF.md conflicts with the code, trust the code and tell me.
```

---

*End of handoff.*
