# 🤝 HANDOFF — QuizQuest Kids

> **Purpose:** resume work in a fresh session with full context.
> **Last updated:** 2026-12-24 · **Phase:** 2a complete + user-tested locally, pushed · **Next:** Vercel deploy (Turso DB) → Phase 2 quests

---

## 1. Current status

| Item | Status |
| --- | --- |
| Phase 1 UI prototype | ✅ Complete, committed, pushed |
| Phase 2a — authentication & user management | ✅ Implemented + 28/28 API tests + user-tested locally + **pushed to GitHub** |
| Logout everywhere fix | ✅ Navbar (desktop+mobile) + login/register "signed in as" banner with Log out; login form no longer blocked by an existing session |
| GitHub repo | ✅ https://github.com/anooptv/quizquest (public, `main` branch) |
| CI (GitHub Actions) | ✅ `.github/workflows/ci.yml` — typecheck + build, passing |
| Vercel deployment | ✅ `https://quizquest.vercel.app` (still Phase 1 build until Phase 2a is pushed) |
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
> deployment** — a deploy with 15 files failed. Now `api/[...path].ts` is the
> only function; it receives path segments in `req.query.path` and dispatches
> to handlers in **`server/`** (plain modules, never counted). Phase 2 endpoints
> (quests, progress…) can be added without ever hitting the limit again.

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

Routing table lives in `api/[...path].ts` (path-only match; handlers do their
own method dispatch; `[id]` segments exposed as `req.query.id`). Shared server
code: `server/_lib/` — `http.ts` (Vercel req/res types, cookies, `withErrors`), `env.ts` (region/env getters, **fails closed without `AUTH_SECRET` in prod**), `db.ts` (driver switch), `security.ts` (scrypt+JWT), `auth.ts` (sessions/guards), `audit.ts`, `validate.ts`.

### Database
- **Dev region (local):** SQLite file `data/dev.db` (gitignored) via `better-sqlite3` (devDependency, loaded by variable-specifier dynamic import so it is never bundled for Vercel).
- **Prod region (Vercel):** Turso/libSQL via `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (same schema, plain SQLite SQL). Without them, API answers `503 db_unavailable` and `/api/health` reports `database: unconfigured`.
- Schema (auto-created): `users`, `refresh_tokens` (rotation + impersonator), `children`, `audit_log`.
- Region label: `VERCEL_REGION` on Vercel, `local` in dev — surfaced at `/api/health` and on `/admin`.

### Dev-region API runner
`vite.config.ts` contains a **dev-only plugin** that loads the same `api/[...path].ts` catch-all inside `npm run dev` (parses body/cookies/query, sets `req.query.path` segments, patches `res.status().json()`), so no `vercel dev` is needed. It also loads `.env.local` into `process.env`. `npm run preview` does **not** serve the API — use `npm run dev`.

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
- API handlers: `const handler: Handler = …` in `server/` + dispatch entry is `export default withErrors(handler)`; validate with `str()`/`validate.ts`; send errors via `sendError(res, status, code, message)`; write `audit(...)` for support-relevant actions. New endpoints: add module under `server/`, register its pattern in `api/[...path].ts`.

---

## 4. Remaining Phase 2 scope

1. ~~Auth (register/login/logout/profiles/superadmin/user mgmt/SQLite/Vercel-compat)~~ ✅ Phase 2a.
2. Wire dashboards to real data — replace sample-data constants in `ParentDashboard.tsx` / `ChildDashboard.tsx` (keep the data shapes of the local constants); `/parent/children` already reads real learner data.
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

### Vercel (prod region) — deploy steps
Env vars needed in Vercel project settings:
- `AUTH_SECRET` — required, app **fails closed** without it. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` — first login seeds the superadmin (use strong values, not the dev ones!).
- `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` — required for data; SQLite is dev-only. **Ask user before creating any account (Turso).**
- Function region: Vercel project settings → Settings → Functions. Verify with `GET /api/health` → `region`.
- `vercel.json` rewrite already excludes `/api` (`/((?!api/).*)` → `index.html`), so functions are not shadowed.
- CLI deploy: `npx vercel` (link project) → `npx vercel --prod`. Project: `quizquest` → https://quizquest.vercel.app
- **Without Turso yet:** deploy still works — the SPA loads, API answers `503 db_unavailable`, `/api/health` shows `database: unconfigured`.

### Verification done (2026-12-24)
- `npm run build` green; `npx tsc -b` green (all 3 projects).
- 28/28 curl-level API tests: register, login (good/bad password), me, refresh rotation, logout, children CRUD, superadmin seed+login, user list, impersonate → write lands on parent → admin APIs blocked while impersonating → exit, reassign mapping, suspend→login blocked→reactivate, audit entries, profile patch, wrong-current-password rejected, password change, dupe email 409, no-token 401, role change, self-suspend blocked.

---

## 7. 📌 Prompt to continue (paste into a fresh session)

```
Continue building QuizQuest Kids: read HANDOFF.md in the repo root
(git: https://github.com/anooptv/quizquest, local path C:\Projects\QuizQuest).

Phase 2a (auth) is committed and pushed (HANDOFF §6). Next: deploy to Vercel —
set env vars (AUTH_SECRET, SUPERADMIN_*, TURSO_* — ASK the user before creating
a Turso account), npx vercel --prod, verify GET /api/health (region + database).

Then continue Phase 2: wire ParentDashboard/ChildDashboard sample data to the
API (keep data shapes), then quests/progress/badges endpoints.

Follow HANDOFF §3 conventions. Run npm run build before each commit.
If anything in HANDOFF.md conflicts with the code, trust the code and tell me.
```

---

*End of handoff.*
