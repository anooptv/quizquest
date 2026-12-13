# QuizQuest Kids

> **Gamified learning that kids love and parents trust.**
> A production-quality **Phase 1 UI prototype** — React + TypeScript + Vite + TailwindCSS.

[![CI](https://github.com/anooptv/quizquest/actions/workflows/ci.yml/badge.svg)](https://github.com/anooptv/quizquest/actions/workflows/ci.yml)
![Phase](https://img.shields.io/badge/Phase-1%20UI%20prototype-7c5cff)
![Vercel](https://img.shields.io/badge/Deployment-Vercel%20Hobby-000000)

---

## 📌 Phase 1 scope

Phase 1 is **UI/UX only**. This repository contains a fully clickable prototype that looks and feels
like a production SaaS product.

| In scope ✅ | Out of scope 🚫 |
| --- | --- |
| Landing, login, registration pages | Backend APIs |
| Parent & child dashboard placeholders | Database |
| Design system + reusable components | Authentication / real accounts |
| Mobile-responsive navigation | Payments (Pricing = “Coming soon”) |
| Dark mode by default, a11y pass | Email / notifications |

**Nothing you type is stored or sent anywhere.** Forms validate client-side, then show a
“Phase 2” preview notice with links into the demo dashboards.

## 🎯 Live routes (clickable prototype)

| Route | Page |
| --- | --- |
| `/` | Landing page (Home · About · Features · Pricing) |
| `/login` | Login (split-screen auth layout) |
| `/register` | Registration (role picker + password strength) |
| `/parent` | Parent dashboard placeholder (sample data) |
| `/child` | Child dashboard placeholder (gamified, sample data) |
| `*` | 404 page |

## 🛠 Tech stack

- **React 18** + **TypeScript** (strict mode)
- **Vite 6** (dev server & production builds)
- **TailwindCSS 3.4** (class-based dark mode, CSS-variable theming)
- **React Router 6** (client-side routing + hash anchors)
- **lucide-react** (icon system)
- **Google Fonts**: *Fredoka* (display) & *Plus Jakarta Sans* (UI)

## 🎨 Design system

### Branding

- **Logo** — a stylised **Q** (a quest path) with a gold spark, on a violet→cyan gradient tile.
  Source: `src/components/Logo.tsx`, favicon: `public/favicon.svg`.
- **Wordmark** — `QuizQuest` in Fredoka semibold + `Kids` in a gold gradient.

### Brand colors

| Token | Hex | Usage |
| --- | --- | --- |
| Brand 500 | `#7C5CFF` | Primary actions, links, focus rings |
| Brand 400 | `#9578FF` | Hover / accents |
| Gold 400 | `#FFB522` | XP, rewards, “Coming soon” chips |
| Mint 400 | `#2CE59B` | Success, correct answers, safety cues |
| Sky 400 | `#38BDF8` | Secondary data / charts |
| Danger 500 | `#FF4F6D` | Errors, destructive actions |
| BG (dark) | `#070712` | Page background |
| Surface (dark) | `#0E0E1C` | Cards & panels |
| Line (dark) | `#282844` | Hairline borders |
| FG (dark) | `#F4F4FF` | Primary text |
| Muted (dark) | `#9C9CBE` | Secondary text |

Light-mode equivalents live next to them in `src/index.css` — flipping the `.dark` class on `<html>`
re-themes the entire app automatically (dark is the default).

### Typography

| Role | Font | Notes |
| --- | --- | --- |
| Display / headings | **Fredoka** 400–700 | Friendly, rounded, geometric |
| Body / UI | **Plus Jakarta Sans** 400–800 | Modern SaaS feel |
| Fluid scale | `text-display-2xl` … `text-display-md` | `clamp()` based, defined in `tailwind.config.cjs` |

### Shadows & effects

Layered premium shadows (`shadow-card`, `shadow-card-hover`), brand glows (`shadow-glow-brand`,
`shadow-glow-gold`, `shadow-glow-mint`), aurora/grid hero backdrops, glass surfaces (`.glass`),
and scroll-reveal transitions (`<Reveal>` component).

### Accessibility

- Skip-to-content link, semantic landmarks, labelled forms, `aria-invalid` / `aria-describedby` errors
- Visible `:focus-visible` rings on every interactive element
- `prefers-reduced-motion` disables all animation
- Colour pairs checked for WCAG AA contrast in dark mode

## 🚀 Getting started

**Requirements:** Node.js ≥ 20 (see `.nvmrc`), npm ≥ 10.

```bash
# 1. Install dependencies
npm install

# 2. Start dev server (http://localhost:5173)
npm run dev

# 3. Production build (typecheck + bundle → dist/)
npm run build

# 4. Preview the production build locally
npm run preview
```

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | `tsc -b` typecheck + `vite build` |
| `npm run preview` | Serve `dist/` locally |
| `npx tsc -b` | Typecheck only (also runs in CI) |

## 📁 Project structure

```
QuizQuest/
├── .github/
│   └── workflows/
│       └── ci.yml                  # CI: install → typecheck → build
├── public/
│   └── favicon.svg                 # Logo mark (gradient tile + Q + gold spark)
├── src/
│   ├── components/
│   │   ├── dashboard/
│   │   │   └── DashboardShell.tsx  # Sidebar + topbar + mobile drawer (shared)
│   │   ├── home/                   # Landing page sections
│   │   │   ├── Hero.tsx            #   Hero + code-drawn quiz-card mockup
│   │   │   ├── StatsStrip.tsx      #   Trust / stats band
│   │   │   ├── Features.tsx        #   6 feature cards (#features)
│   │   │   ├── HowItWorks.tsx      #   4-step timeline
│   │   │   ├── ForParents.tsx      #   Parent-control split + mock report
│   │   │   ├── About.tsx           #   Mission + values (#about)
│   │   │   ├── Pricing.tsx         #   3 “coming soon” tiers (#pricing)
│   │   │   └── CTA.tsx             #   Gradient conversion panel
│   │   ├── layout/
│   │   │   ├── MarketingLayout.tsx #   Navbar + Outlet + Footer
│   │   │   ├── Navbar.tsx          #   Sticky glass nav + mobile menu
│   │   │   ├── Footer.tsx          #   Link columns + socials
│   │   │   └── AuthLayout.tsx      #   Split-screen login/register shell
│   │   ├── ui/                     # Design-system primitives
│   │   │   ├── Button.tsx          #   8 variants · link/anchor/button
│   │   │   ├── Card.tsx            #   Surface card + hover lift
│   │   │   ├── Badge.tsx           #   Tone-based pills
│   │   │   ├── Input.tsx           #   Input / TextField / PasswordField
│   │   │   ├── Section.tsx         #   Section + SectionHeading
│   │   │   ├── ProgressBar.tsx     #   Accessible progress bars
│   │   │   ├── Reveal.tsx          #   IntersectionObserver scroll reveal
│   │   │   ├── Notice.tsx          #   Inline alerts (form / phase notes)
│   │   │   └── Avatar.tsx          #   Initials avatars (5 gradients)
│   │   └── Logo.tsx                #   LogoMark + Logo wordmark
│   ├── lib/
│   │   └── utils.ts                # cn() class joiner
│   ├── pages/
│   │   ├── LandingPage.tsx         # /
│   │   ├── LoginPage.tsx           # /login
│   │   ├── RegisterPage.tsx        # /register
│   │   ├── ParentDashboard.tsx     # /parent  (placeholder, sample data)
│   │   ├── ChildDashboard.tsx      # /child   (placeholder, sample data)
│   │   └── NotFoundPage.tsx        # * → 404
│   ├── App.tsx                     # Routes + scroll/hash manager
│   ├── main.tsx                    # React root
│   ├── index.css                   # Design tokens (dark/light) + base layer
│   └── vite-env.d.ts
├── index.html                      # Fonts, meta, <html class="dark">
├── tailwind.config.cjs             # Design tokens, fonts, shadows, keyframes
├── postcss.config.cjs
├── vite.config.ts                  # React plugin + @/ alias + manual chunks
├── tsconfig.json / .app.json / .node.json
├── vercel.json                     # SPA rewrites, caching, security headers
├── package.json
└── README.md
```

## ☁ Deployment (Vercel Hobby)

### Option A — Git integration (recommended)

1. Push this repo to GitHub (commands below).
2. Go to [vercel.com/new](https://vercel.com/new) → **Import** the `quizquest` repository.
3. Vercel auto-detects **Vite** (settings already in `vercel.json`):
   - Framework: `Vite`
   - Build command: `npm run build`
   - Output directory: `dist`
4. Click **Deploy**. Every push to `main` now deploys automatically; PRs get preview URLs.
5. (Optional) Add a custom domain under *Project → Settings → Domains*.

> The Hobby plan is free for personal/non-commercial projects, including private repos and
> automatic preview deployments.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel login            # once
vercel                  # deploy a preview (vercel.app URL)
vercel --prod           # deploy to production
```

### How `vercel.json` works

- `rewrites: /(.* → /index.html)` — SPA fallback so deep links (`/login`, `/parent`) work on refresh.
- `headers` — immutable caching for hashed `/assets/*`, plus security headers (`nosniff`, `DENY` framing, referrer policy).
- `framework/buildCommand/outputDirectory` — pins the Vite build so CI and Vercel never disagree.

## 🐍 Git commands

```bash
# First-time setup (already done locally if you received this folder as a repo)
git init
git add .
git commit -m "feat: QuizQuest Kids — Phase 1 UI prototype"

# Connect to GitHub (create the repo on github.com first, or with the GitHub CLI)
git remote add origin https://github.com/anooptv/quizquest.git
git branch -M main
git push -u origin main

# Day-to-day
git add .
git commit -m "feat(auth): registration validation + strength meter"
git push
```

## ⚙️ GitHub Actions

`.github/workflows/ci.yml` runs on every push/PR to `main`:

1. Checkout → setup Node (`.nvmrc`) with npm cache
2. `npm ci`
3. `npx tsc -b` (strict typecheck)
4. `npm run build`
5. Upload `dist/` as an artifact (7-day retention)

Vercel’s Git integration performs the production deploy separately — CI guards the build,
Vercel ships it.

## 🗺 Roadmap

- **Phase 1 (this repo)** — UI/UX, design system, responsive layouts ✅
- **Phase 2** — backend APIs, database, real authentication, parent/child accounts, notifications
- **Phase 3** — payments (pricing goes live), leaderboards, avatar shop, school plans

## 📄 License

MIT — add a `LICENSE` file when you publish.
