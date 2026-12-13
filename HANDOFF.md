# 🤝 HANDOFF — QuizQuest Kids

> **Purpose:** resume work in a fresh session with full context.
> **Last updated:** 2026-12-13 · **Phase:** 1 complete (UI/UX) · **Next:** Phase 2 (backend)

---

## 1. Current status

| Item | Status |
| --- | --- |
| Phase 1 UI prototype | ✅ Complete, committed, pushed |
| GitHub repo | ✅ https://github.com/anooptv/quizquest (public, `main` branch) |
| CI (GitHub Actions) | ✅ `.github/workflows/ci.yml` — typecheck + build, passing |
| Vercel deployment | ✅ Deployed by user — production URL: `https://quizquest.vercel.app` |
| Local dev | `npm run dev` (5173) · `npm run preview` (4173) |
| Git identity (repo-local) | `Anoop <anooptv@users.noreply.github.com>` |
| Auth for pushes | GitHub CLI (`gh`) installed & authenticated as `anooptv` with `repo` + `workflow` scopes |

**Phase 1 scope honored:** no backend, no database, no authentication, no payments.
Forms validate client-side and show a "Phase 2 preview" notice with links to demo dashboards.

---

## 2. What exists (Phase 1 inventory)

### Routes
| Route | Page | File |
| --- | --- | --- |
| `/` | Landing (hero, stats, features, how-it-works, for-parents, about, pricing, CTA) | `src/pages/LandingPage.tsx` |
| `/login` | Login (split-screen auth layout, social buttons = visual only) | `src/pages/LoginPage.tsx` |
| `/register` | Registration (role picker parent/learner, password strength meter) | `src/pages/RegisterPage.tsx` |
| `/parent` | Parent dashboard placeholder (sample data) | `src/pages/ParentDashboard.tsx` |
| `/child` | Child dashboard placeholder (gamified, sample data) | `src/pages/ChildDashboard.tsx` |
| `*` | 404 | `src/pages/NotFoundPage.tsx` |

Routing lives in `src/App.tsx` (React Router 6, `<BrowserRouter>`, includes a `ScrollManager`
for `/​#section` anchors and top-of-page resets).

### Component library (all in `src/components/`)
- **Design system:** `ui/Button.tsx` (variants: primary, gold, secondary, outline, ghost, danger, white, glass — sizes sm/md/lg, renders `<Link>`/`<a>`/`<button>`), `ui/Card.tsx`, `ui/Badge.tsx` (tones), `ui/Input.tsx` (Input/TextField/PasswordField w/ show-toggle), `ui/Section.tsx` (+SectionHeading), `ui/ProgressBar.tsx`, `ui/Reveal.tsx` (IntersectionObserver), `ui/Notice.tsx`, `ui/Avatar.tsx`, `Logo.tsx`
- **Layouts:** `layout/MarketingLayout.tsx` (navbar+footer), `layout/AuthLayout.tsx` (split-screen), `layout/Navbar.tsx` (sticky glass + mobile menu), `layout/Footer.tsx`
- **Dashboard:** `dashboard/DashboardShell.tsx` — sidebar + topbar + mobile drawer, takes `items`, `title`, `subtitle`, `user`, `children`
- **Landing sections:** `home/Hero.tsx`, `StatsStrip`, `Features`, `HowItWorks`, `ForParents`, `About`, `Pricing`, `CTA`

### Design tokens
- **Config:** `tailwind.config.cjs` — semantic colors (`bg`, `surface`, `raised`, `line`, `fg`, `muted`, `subtle`) map to CSS variables; brand scales `brand` (violet `#7C5CFF`), `gold` (`#FFB522`), `mint` (`#2CE59B`), `danger`
- **Theme flip:** `src/index.css` defines `:root` (light) and `.dark` (dark, default on `<html>`)
- **Fonts:** Fredoka (display) + Plus Jakarta Sans (UI), Google Fonts link in `index.html`
- **Utilities:** `.glass`, `.surface-card`, `.text-gradient`, `.bg-grid`, `.glow-brand/gold`, `.reveal` scroll animation
- **A11y:** skip link, `:focus-visible` outline, `prefers-reduced-motion` kills animations

---

## 3. Conventions to keep following

- TypeScript **strict** + `noUnusedLocals` — build fails on unused imports
- Path alias `@/*` → `src/*` (configured in both `tsconfig.app.json` and `vite.config.ts`)
- Join classes with `cn()` from `src/lib/utils.ts` (no clsx dependency)
- No images — all visuals are code-drawn SVG/CSS; icons from `lucide-react`
- Buttons: never raw `<button>` for CTAs — use `ui/Button` with `to`/`href`/`onClick`
- Placeholder/disabled features get `title="Arrives in Phase X"` + a "Soon" badge
- Tailwind arbitrary values use underscores for spaces: `animate-[drawer-in_0.3s_...]`
- Prefer semantic tokens (`bg-surface`, `text-muted`, `border-line`) over raw slate colors

---

## 4. Phase 2 plan (backend)

Suggested scope (adjust with user):

1. **Auth** — real registration/login (session or JWT), role model: `parent` owns `learner` profiles;
   child accounts always under a parent. Wire into existing `LoginPage`/`RegisterPage` (validation
   logic already exists — replace the demo `Notice` with a real submit).
2. **API** — REST or tRPC endpoints: `/auth/*`, `/family/*`, `/learners/*`, `/quests/*`,
   `/progress/*`. Keep `src/pages` unchanged where possible; add a `src/api/` or `src/lib/api.ts`
   client layer.
3. **Database** — Postgres (Vercel Postgres/Neon/Supabase) or Mongo; schema: users, families,
   learners, quests, questions, attempts, badges, rewards.
4. **Dashboards** — replace sample-data constants in `ParentDashboard.tsx` / `ChildDashboard.tsx`
   with API hooks; structure of the data is already defined by the local constants at the top of
   each file (keep those shapes).
5. **Vercel serverless functions** — `api/*.ts` (Vercel picks these up automatically) or a
   separate service. `vercel.json` already has SPA rewrites that don't shadow `/api/*` (note:
   verify rewrite regex if adding API routes — currently `/(.*) → /index.html` may need
   excluding `/api/(.*)`).

### Known Phase-1 technical notes
- `vercel.json` catch-all rewrite serves `index.html` — **when adding `/api` routes, exclude them**
  (e.g. two rewrites: `/api/(.*)` → function, `/(.*)` → index.html).
- Pricing plan buttons are `disabled` by design (Phase 3 = payments).
- Social login buttons (Google/Apple/GitHub) just set the demo notice state.
- `npm warn install-scripts esbuild` — benign; esbuild works (build verified green).
- CI workflow runs on push to `main`; add tests later as a new job.

---

## 5. Commands

```bash
npm install          # deps (Node >= 20, .nvmrc = 24)
npm run dev          # dev server http://localhost:5173
npm run build        # tsc -b + vite build → dist/
npm run preview      # serve dist/ locally
git add . && git commit -m "type: message" && git push   # gh credentials configured
gh run list --repo anooptv/quizquest                     # CI status
```

---

## 6. 📌 Prompt to continue (paste into a fresh session)

```
Continue building QuizQuest Kids from the handoff file: read HANDOFF.md in the repo root
(git: https://github.com/anooptv/quizquest, local path C:\Projects\QuizQuest).

Phase 1 (UI prototype) is complete and deployed at https://quizquest.vercel.app — do NOT
rebuild the UI. Start Phase 2: the backend.

Phase 2 scope:
1. Authentication: real register/login/logout with sessions (or JWT). Roles: parent owns
   learner profiles; learners never authenticate independently. Replace the demo "Phase 1
   notice" submits in LoginPage/RegisterPage with real API calls, keeping the existing
   client-side validation and UI.
2. API routes: use Vercel serverless functions in /api. Endpoints for auth, family,
   learners, quests, progress. IMPORTANT: update vercel.json so /api/* is excluded from
   the SPA rewrite.
3. Database: recommend Postgres (Vercel Postgres / Neon) — propose schema for users,
   families, learners, quests, questions, attempts, badges. Ask me before choosing a
   provider if it needs an account/secret.
4. Wire ParentDashboard and ChildDashboard to real data, replacing the local sample-data
   constants (keep the same data shapes so the UI stays unchanged).

Follow the conventions in HANDOFF.md section 3 (strict TS, cn(), @/ alias, ui/ components,
semantic Tailwind tokens). Run npm run build before each commit. Commit and push to main,
and tell me what Vercel environment variables are needed.

If anything in HANDOFF.md conflicts with what you find in the code, trust the code and
tell me.
```

---
*End of handoff. Delete this file once Phase 2 is underway if it's no longer needed.*
