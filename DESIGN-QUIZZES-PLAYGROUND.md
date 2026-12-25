# Design: Quiz Themes + Kid Playground (Roblox-style)

> **Status:** proposed 2026-12-25 · **Phase:** 2b → 2c → 2d · **Supersedes:** "children never
> authenticate" (Phase 2a) — children now get parent-managed logins per product decision.

## 0. The idea in one paragraph

Parents build quizzes from **ready-made theme templates** (Maths, Geography, Aptitude, Problem
Solving, Puzzles, Sports) or by **uploading their own CSV** — any number of questions, timing
rules, shuffling, pass marks — and assign them to learners. Each learner gets their **own
username/password** (visible to the parent), logs into a **kid-only arcade** (`/play`) with
their custom **avatar**, sees their games as big colorful tiles, plays quiz-games with
**timers, streaks, combos, coins, XP, stars and badge unlocks**, and tracks their marks —
while parents keep full control (credentials, assignments, reset scores, lock avatar) and kids
see **none** of the parent/admin areas.

---

## 1. Feature A — Quiz builder (parent side)

### 1.1 Theme templates (seeded, predefined)
| Key | Theme | Tone | Sample content (seeded, ~8–10 Qs each) |
| --- | --- | --- | --- |
| `maths` | Maths | brand purple | times tables, fractions, order of operations |
| `geography` | Geography | sky blue | capitals, rivers, continents, flags-as-text |
| `aptitude` | Aptitude | gold | number series, analogies, odd-one-out |
| `problemsolving` | Problem Solving | mint | logic riddles, sequencing, direction puzzles |
| `puzzles` | Puzzles | rose | pattern completion, riddles, brain teasers |
| `sports` | Sports | green/orange | soccer, basketball, cricket rules & facts |

- Seeded once into `quiz_themes` + `template_questions` (same pattern as the superadmin seed).
- Parent flow: **New quiz → pick theme → "Use template"** → the questions land in the editor,
  fully editable (edit/add/delete/reorder, change answers, points, per-question time).
- Also: **Blank quiz** (start empty) and **Import CSV** (see 1.3).

### 1.2 Quiz settings (all flexible)
- **Questions:** any count (editor supports add/duplicate/delete/reorder; CSV = bulk).
- **Choices:** 2–6 options per question; one correct answer (v1; short-answer is an extension).
- **Timing:** quiz-level time limit (seconds, 0 = untimed/practice mode) **and** optional
  per-question time (overrides quiz limit). Untimed = kid can start/stop freely between
  questions ("gaming type start/stop"); timed = countdown ring + auto-submit.
- **Shuffle:** questions on/off, choices on/off (per quiz).
- **Pass mark:** percent (shown as stars on results).
- **Retakes:** allowed/blocked; best score kept.
- **Status:** draft → published (published = visible to assigned kids) → archived.
- **Assign to:** any subset of the parent's learners (`quiz_assignments`).

### 1.3 CSV upload (bring your own questions)
- **Format** (first row = header, case-insensitive):
  ```csv
  question,option_a,option_b,option_c,option_d,answer,points,time_sec
  "What is 7 x 8?",54,56,58,60,B,10,
  "Which planet is known as the Red Planet?","Venus","Mars","Jupiter","Saturn",B,10,20
  ```
  - `option_c/d/...` optional (2–8 option columns: `option_a` … `option_h`).
  - `answer` = letter (A–H) or 1-based index; `points`, `time_sec` optional.
- **Flow:** drag-and-drop file → server parses (`server/_lib/csv.ts`, no new dependency) →
  returns preview rows with **per-row validation errors** (bad answer letter, < 2 options,
  empty question…) → parent fixes or drops bad rows → **Import** appends into the quiz.
- **"Download template CSV"** button pre-filled with a few example rows.
- Limits: max 1,000 rows per import; UTF-8; quoted fields/commas/newlines supported.

### 1.4 Parent UI
- **`/parent/quizzes`** — library of quiz cards (theme art, status, question count, assigned-to
  chips) + **New quiz** wizard (theme / blank / CSV).
- **Quiz editor** (`/parent/quizzes/:id`) — settings panel + question list (inline edit,
  reorder, per-question points/time, answer picker with letters).
- **CSV import modal** — upload → validate → preview → import.
- **Assign panel** — checkboxes per learner, publish/unpublish.
- Extend **`/parent/children`** per learner: credentials box (see Feature B), quiz
  assignments, **marks/attempts table** (score, duration, date, per-question accuracy drill-in),
  reset progress button.

---

## 2. Feature B — Kid accounts + playground (the Roblox part)

### 2.1 Credentials (parent-visible)
- Parent creates login for a learner: **username** (unique, 3–24 chars) + **password**.
- Parent dashboard shows **username + password in readable form** (reveal/copy), can **reset**,
  **enable/disable** login, and delete.
- Storage decision (see open questions): **reversible encryption with `AUTH_SECRET`**
  (recommended — parent can view it, DB dump alone doesn't leak it) vs plain column.
- Login: **`/play`** page — username + password, arcade-cabinet styling. Separate
  `POST /api/auth/child-login` (rate-limited, dummy-verify for unknown usernames).

### 2.2 Session & security model
- Child tokens: JWT `{ sub: <child_id>, role: 'child', kind: 'child' }` — **`kind: 'child'`
  distinguishes them from users**, so a child id can never collide with a user id.
- `refresh_tokens` gains `kind` column ('user' | 'child'); same rotation machinery.
- Guards:
  - `requireChild()` — for `/api/play/*` only.
  - `requireUser()` **rejects** `kind: 'child'` → kids can never call parent/admin APIs.
  - Parent APIs additionally require `role ∈ {parent, superadmin}` (explicit, not implicit).
- Child can see **only their own** profile, assignments, attempts. No parent email, no
  siblings, no admin — enforced server-side (every query filtered by `child_id`).
- All child-relevant actions audited (login, avatar change, attempt submitted).

### 2.3 Playground pages (kid-only, zero parent chrome)
- **`/play` login** → **`/play` home:**
  - Their **avatar, big and animated** (idle bob), username, level ring, XP bar, coins,
    streak flame.
  - **Game library:** assigned quizzes as large gradient **game tiles** (theme icon, title,
    difficulty stars, best score, big **PLAY** button, hover lift + glow).
  - Stats strip: quizzes played, average %, badges won, best streak.
- **`/play/quiz/:id` game screen** (full-screen HUD):
  - Question card (large text), **2×2 answer tiles** (big tap targets, keyboard 1–4),
    countdown **timer ring** (or untimed "practice" badge), **progress worm** (Q 4 / 10),
    **streak flame + combo ×2/×3**, live **XP/coin counters**.
  - Correct → tile pulses green, **coin burst**, floaty `+10 XP`, cheer text ("On fire!").
    Wrong → shake red, correct answer briefly revealed, combo resets.
  - **Start / Stop controls:** big START gate before the quiz; in practice mode a PAUSE
    between questions; timed mode auto-submits at 0.
- **`/play/results/:id`:** stars spin in (1–3 from pass %), count-up score/coins, **badge
  unlock card**, confetti burst, "Play again" / back to library.
- **Avatar editor** (own page/modal): code-drawn **SVG character** — body/outfit color, hat,
  face, accessory picks — saved to `avatar_config` JSON; kid can edit only if parent hasn't
  locked it (`avatar_editable` toggle, parent can always override/lock).
- **`/play/badges`:** badge shelf (earned = colored, locked = dashed).
- Navigation: **no Navbar/sidebar from the parent app**; a kid-specific bottom/nav bar
  (Home, Games, Badges, Me). Exit = logout back to `/play` login.

### 2.4 Scores, marks, badges (data)
- `quiz_attempts` stores server-computed results: correct/total, percent, duration,
  timed_out, answers JSON (per-question picked + ms), xp_earned.
- **Scoring happens server-side** — correct answers never sent to the client before submit;
  timing validated against server clock (start timestamp + limit + small grace).
- Derived running counters on `children`: `xp`, `coins`, `streak` (updated on submit).
- Badge keys (v1): `first_quiz`, `perfect_score`, `streak_3`, `speed_demon`, `theme_master`
  (all themes), `century` (100 questions answered). Awarded server-side, toast on unlock.

### 2.5 Parent control panel (everything stays parental)
- Create/reset/disable kid credentials; see them in plain terms.
- Assign/unassign quizzes; set timing/pass/retake rules; publish.
- View marks: attempts table + per-question accuracy ("Learner missed: 7 × 8").
- **Reset progress** (wipe attempts/XP for a learner), **lock avatar editing**.
- Existing **"View as" impersonation** doubles as a preview: parent can open the playground
  exactly as the kid sees it (gold banner + Exit, already built).

---

## 3. Data model (sketch — `CREATE TABLE IF NOT EXISTS` + guarded `ALTER`s)

```sql
quiz_themes(id, key UNIQUE, name, tagline, icon, tone, sort)
template_questions(id, theme_id, position, question, choices JSON, answer_index, points, time_sec)
quizzes(id, parent_id, theme_id NULL, title, description, time_limit_sec, shuffle_q, shuffle_c,
        pass_percent, allow_retake, status, created_at, updated_at)
quiz_questions(id, quiz_id, position, question, choices JSON, answer_index, points, time_sec)
quiz_assignments(id, quiz_id, child_id, assigned_by, active, created_at, UNIQUE(quiz_id, child_id))
quiz_attempts(id, quiz_id, child_id, started_at, submitted_at, duration_sec, correct, total,
              score_percent, xp_earned, timed_out, answers JSON)
child_badges(id, child_id, badge_key, earned_at, UNIQUE(child_id, badge_key))
-- children: + username UNIQUE, password_enc, avatar_config JSON,
--           login_enabled, avatar_editable, xp, coins, streak
-- refresh_tokens: + kind ('user'|'child')
```

## 4. API surface (all routed via `api/index.ts` — remember `.js` import extensions!)

| Endpoint | Who | Purpose |
| --- | --- | --- |
| `GET /api/themes` | parent+admin | themes with template counts |
| `GET/POST /api/quizzes` | parent+admin | list mine / create (template\|blank) |
| `GET/PATCH/DELETE /api/quizzes/:id` | owner | editor data + settings |
| `POST /api/quizzes/:id/questions` … `/questions/:qid` | owner | add/edit/delete/reorder |
| `POST /api/quizzes/:id/import` | owner | CSV rows (already parsed+validated client-previewed, re-validated server-side) |
| `POST /api/quizzes/:id/assign` | owner | set active learners |
| `GET /api/quizzes/:id/attempts` | owner | marks report |
| `POST /api/auth/child-login`, `/child-logout` | public | kid session |
| `GET /api/play/me` | child | profile + xp/coins/streak/badges |
| `GET /api/play/games` | child | assigned published quizzes |
| `POST /api/play/quizzes/:id/start` | child | attempt id + questions **without** answers |
| `POST /api/play/attempts/:id/answer` | child | one answer (or `finish`) → feedback + score delta |
| `POST /api/play/attempts/:id/finish` | child | final: server scoring, XP/coins/badges |
| `PATCH /api/play/avatar` | child | save avatar_config (if unlocked) |
| `PATCH /api/children/:id/credentials` | owner | set/reset/enable/disable kid login |
| `DELETE /api/children/:id/progress` | owner | reset marks |

## 5. Build phases (each ends green: `tsc` + build + API smoke + push + prod verify)

1. **Phase 2b — Quiz engine:** schema+migrations, theme/question seed, quiz CRUD + editor,
   assignments, CSV parser + import, parent `/parent/quizzes` UI, marks table. *Testable via
   existing parent login (preview path).*
2. **Phase 2c — Kid auth + avatar:** credentials (encryption helper), child-login/refresh/
   logout, token `kind`, guards, `/play` login + home shell, SVG avatar editor, parent
   credentials box. *Testable: create kid login → sign in → see shell.*
3. **Phase 2d — Game time:** start/answer/finish engine (server scoring, timers), game screen
   HUD (timer ring, streaks, combos, coins, confetti), results + badges, kid nav, parent
   marks drill-in. *Testable end-to-end in prod.*

## 6. Open decisions
1. **Password storage:** reversible encryption with `AUTH_SECRET` (parent can re-view; chosen
   default) vs plain column vs hash (parent can set but never re-view).
2. **Build order:** 2b → 2c → 2d as above (default), or kid login first.
