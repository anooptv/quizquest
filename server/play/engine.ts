/**
 * Quiz-game engine (Phase 2d) — shared session logic for
 * start / answer / finish / attempt.
 *
 * Security model (DESIGN §2.4):
 *  - correct answers NEVER leave the server before a pick is submitted;
 *  - shuffling (questions + choices) happens server-side at start and the
 *    play order is persisted in the attempt's `answers` JSON, so the client
 *    only ever sees its own shuffled view;
 *  - scoring, XP/coins/streak and badges are computed server-side on finish;
 *  - timing is validated against the SERVER clock (started_at + limits).
 *
 * `quiz_attempts.answers` JSON shape:
 * {
 *   "order":        [questionId, ...],            // play order
 *   "choiceOrders": { "<qid>": [origIdx, ...] },  // play order of original choices
 *   "picks":        { "<qid>": { pick, ms, correct } }
 * }
 */
import { getDb } from '../_lib/db.js'
import type { ChildRow } from '../_lib/childAuth.js'
import { WRITING_THEME_KEYS } from '../_lib/quizSeed.js'

/** Small grace so a kid tapping exactly at 0 isn't punished for network lag. */
export const GRACE_MS = 5000

export interface AttemptPick {
  /** Original (unshuffled) choice index the kid picked. */
  pick: number
  /** Time spent on the question, ms (client-reported, clamped server-side). */
  ms: number
  correct: boolean
}

export interface AttemptSession {
  order: number[]
  choiceOrders: Record<string, number[]>
  picks: Record<string, AttemptPick>
}

export interface AttemptRow {
  id: number
  quiz_id: number
  child_id: number
  started_at: string
  submitted_at: string | null
  duration_sec: number | null
  correct: number
  total: number
  score_percent: number
  xp_earned: number
  timed_out: number
  answers: string
}

export interface QuizRow {
  id: number
  parent_id: number
  theme_id: number | null
  title: string
  description: string
  time_limit_sec: number
  shuffle_questions: number
  shuffle_choices: number
  pass_percent: number
  allow_retake: number
  status: string
}

export interface QuestionRow {
  id: number
  quiz_id: number
  position: number
  question: string
  choices: string
  answer_index: number
  points: number
  time_sec: number | null
}

/** Deterministic-enough Fisher–Yates (seeded by Math.random — fine for play order). */
export function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function parseChoices(json: string): string[] {
  try {
    const parsed: unknown = JSON.parse(json)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function parseSession(json: string): AttemptSession {
  try {
    const parsed: unknown = JSON.parse(json)
    const obj = (parsed ?? {}) as Partial<AttemptSession>
    return {
      order: Array.isArray(obj.order) ? obj.order.map(Number) : [],
      choiceOrders: obj.choiceOrders && typeof obj.choiceOrders === 'object' ? obj.choiceOrders : {},
      picks: obj.picks && typeof obj.picks === 'object' ? obj.picks : {},
    }
  } catch {
    return { order: [], choiceOrders: {}, picks: {} }
  }
}

/** SQLite `CURRENT_TIMESTAMP` is UTC 'YYYY-MM-DD HH:MM:SS' → epoch ms. */
export function utcMs(iso: string): number {
  return new Date(`${iso.replace(' ', 'T')}Z`).getTime()
}

/** Loads an attempt only if it belongs to this child (never anyone else's). */
export async function loadOwnAttempt(id: number, childId: number): Promise<AttemptRow | null> {
  const db = await getDb()
  const row = await db.get<AttemptRow>('SELECT * FROM quiz_attempts WHERE id = ? AND child_id = ?', [
    id,
    childId,
  ])
  return row ?? null
}

/**
 * Server-side deadline for the whole quiz (0 = untimed).
 * Returns epoch ms or null when the quiz has no overall limit.
 */
export function deadlineMs(attempt: AttemptRow, quiz: QuizRow): number | null {
  if (quiz.time_limit_sec <= 0) return null
  return utcMs(attempt.started_at) + quiz.time_limit_sec * 1000
}

/** True when the overall deadline (+grace) has passed. */
export function isExpired(attempt: AttemptRow, quiz: QuizRow, now = Date.now()): boolean {
  const deadline = deadlineMs(attempt, quiz)
  return deadline !== null && now > deadline + GRACE_MS
}

/** Per-question time allowance in ms (per-question override beats quiz limit). */
export function questionAllowanceMs(q: QuestionRow, quiz: QuizRow): number | null {
  if (q.time_sec != null && q.time_sec > 0) return q.time_sec * 1000
  if (quiz.time_limit_sec > 0) return null // overall deadline handles it
  return null // untimed / practice
}

/* --------------------------------- results --------------------------------- */

export interface FinalResult {
  correct: number
  total: number
  scorePercent: number
  durationSec: number
  xpEarned: number
  coinsEarned: number
  timedOut: boolean
  passed: boolean
  stars: number
  /** Badge keys earned by THIS attempt (already inserted). */
  newBadges: string[]
}

/** Stars per the results-screen rules (shared with the parent marks table). */
export function starsFor(percent: number, passPercent: number): number {
  if (percent >= 90) return 3
  if (percent >= passPercent) return 2
  if (percent >= Math.max(1, passPercent - 20)) return 1
  return 0
}

/**
 * Awards any due badges for this child AFTER the attempt row is updated.
 * Keys must exist in `src/lib/badges.ts` (client shelf) — keep in sync.
 *
 * `scorePercent` must be the FRESHLY COMPUTED score (the caller's in-memory
 * attempt row predates the UPDATE).
 */
export async function awardBadges(
  child: ChildRow,
  quiz: QuizRow,
  opts: { scorePercent: number; timedOut: boolean; durationSec: number },
): Promise<string[]> {
  const db = await getDb()
  const due: string[] = []

  const earned = await db.all<{ badge_key: string }>(
    'SELECT badge_key FROM child_badges WHERE child_id = ?',
    [child.id],
  )
  const have = new Set(earned.map((b) => b.badge_key))

  // Submitted attempts (this one included — finish writes it first).
  const stats = await db.get<{ submitted: number; answered: number }>(
    `SELECT COUNT(*) AS submitted,
            COALESCE(SUM((SELECT COUNT(*) FROM json_each(json_extract(answers, '$.picks')))), 0) AS answered
     FROM quiz_attempts
     WHERE child_id = ? AND submitted_at IS NOT NULL`,
    [child.id],
  )
  const submitted = stats?.submitted ?? 0
  const answered = stats?.answered ?? 0

  if (submitted >= 1) due.push('first_quiz')
  if (opts.scorePercent >= 100) due.push('perfect_score')
  if (child.streak >= 3) due.push('streak_3')

  // Speed demon: finished a TIMED quiz using under 70% of the limit.
  if (
    !opts.timedOut &&
    quiz.time_limit_sec > 0 &&
    opts.durationSec > 0 &&
    opts.durationSec < quiz.time_limit_sec * 0.7
  ) {
    due.push('speed_demon')
  }

  if (answered >= 100) due.push('century')

  // Theme master: submitted at least one attempt in every PLAYABLE theme
  // (free-writing themes like Story Studio have no MCQ attempts by design).
  const themeRows = await db.all<{ key: string }>('SELECT key FROM quiz_themes')
  const playableThemes = themeRows.filter((t) => !WRITING_THEME_KEYS.includes(t.key)).length
  const themesPlayed = await db.get<{ n: number }>(
    `SELECT COUNT(DISTINCT q.theme_id) AS n
     FROM quiz_attempts a
     JOIN quizzes q ON q.id = a.quiz_id
     WHERE a.child_id = ? AND a.submitted_at IS NOT NULL AND q.theme_id IS NOT NULL`,
    [child.id],
  )
  if (playableThemes > 0 && (themesPlayed?.n ?? 0) >= playableThemes) {
    due.push('theme_master')
  }

  const fresh: string[] = []
  for (const key of due) {
    if (have.has(key)) continue
    const result = await db.run(
      'INSERT OR IGNORE INTO child_badges (child_id, badge_key) VALUES (?, ?)',
      [child.id, key],
    )
    if (result.changes > 0) fresh.push(key)
  }
  return fresh
}
