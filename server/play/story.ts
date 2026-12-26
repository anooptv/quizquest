/**
 * GET/POST /api/play/story — Story Studio (free writing, Phase 2 content drop).
 *
 * GET  `?skip=<prompt>` → a random prompt from the `story` theme bank (the
 *      skip value powers the kid's "Shuffle" button), plus their recent
 *      submissions and lifetime word count.
 * POST `{ prompt, body, timeSpentSec }` → stores the story, awards XP/coins
 *      and the day streak, and unlocks the `story_starter` badge on the first
 *      submission. The parent reads everything from GET /api/stories.
 *
 * The prompt MUST come from the seeded bank (no arbitrary text as prompt),
 * and a minimum length keeps "aa bb cc" from farming XP.
 */
import { audit } from '../_lib/audit.js'
import { requireChild, type ChildRow } from '../_lib/childAuth.js'
import { getDb } from '../_lib/db.js'
import { getJson, sendError, sendJson, type Handler, withErrors } from '../_lib/http.js'
import { WRITING_THEME_KEYS } from '../_lib/quizSeed.js'

const MIN_WORDS = 15
const MAX_CHARS = 8000
const MAX_TIME_SEC = 6 * 60 * 60

function queryParam(req: { query: Record<string, unknown> }, name: string): string | null {
  const raw = req.query[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' && value.length > 0 ? value : null
}

async function storyThemeId(): Promise<number | null> {
  const db = await getDb()
  const row = await db.get<{ id: number }>('SELECT id FROM quiz_themes WHERE key = ?', [
    WRITING_THEME_KEYS[0],
  ])
  return row?.id ?? null
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

interface RecentRow {
  id: number
  prompt: string
  word_count: number
  time_spent_sec: number
  submitted_at: string
}

const handler: Handler = async (req, res) => {
  const auth = await requireChild(req, res)
  if (!auth) return
  const db = await getDb()

  /* --------------------------------- GET --------------------------------- */
  if (req.method === 'GET') {
    const themeId = await storyThemeId()
    if (themeId === null) {
      return sendError(res, 404, 'no_prompts', 'Story Studio isn’t set up yet.')
    }

    const skip = queryParam(req, 'skip')
    const promptRow = skip
      ? await db.get<{ question: string }>(
          'SELECT question FROM template_questions WHERE theme_id = ? AND question <> ? ORDER BY RANDOM() LIMIT 1',
          [themeId, skip],
        )
      : await db.get<{ question: string }>(
          'SELECT question FROM template_questions WHERE theme_id = ? ORDER BY RANDOM() LIMIT 1',
          [themeId],
        )
    if (!promptRow) {
      return sendError(res, 404, 'no_prompts', 'Story Studio isn’t set up yet.')
    }

    const total = await db.get<{ n: number }>(
      'SELECT COUNT(*) AS n FROM template_questions WHERE theme_id = ?',
      [themeId],
    )
    const recent = await db.all<RecentRow>(
      `SELECT id, prompt, word_count, time_spent_sec, submitted_at
       FROM story_submissions WHERE child_id = ? ORDER BY id DESC LIMIT 5`,
      [auth.child.id],
    )
    const stats = await db.get<{ stories: number; words: number }>(
      'SELECT COUNT(*) AS stories, COALESCE(SUM(word_count), 0) AS words FROM story_submissions WHERE child_id = ?',
      [auth.child.id],
    )

    return sendJson(res, 200, {
      prompt: promptRow.question,
      totalPrompts: total?.n ?? 0,
      recent: recent.map((r) => ({
        id: r.id,
        prompt: r.prompt,
        wordCount: r.word_count,
        timeSpentSec: r.time_spent_sec,
        submittedAt: r.submitted_at,
      })),
      stats: { stories: stats?.stories ?? 0, words: stats?.words ?? 0 },
    })
  }

  /* --------------------------------- POST -------------------------------- */
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Allowed: GET, POST')
  }

  const themeId = await storyThemeId()
  if (themeId === null) {
    return sendError(res, 404, 'no_prompts', 'Story Studio isn’t set up yet.')
  }

  const payload = getJson<Record<string, unknown>>(req)
  const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : ''
  const story = typeof payload.body === 'string' ? payload.body.trim() : ''
  const timeSpentSec = Math.max(
    0,
    Math.min(MAX_TIME_SEC, Number.isFinite(Number(payload.timeSpentSec)) ? Math.round(Number(payload.timeSpentSec)) : 0),
  )

  if (!prompt || !story) {
    return sendError(res, 400, 'missing_fields', 'Write your story before submitting.')
  }

  // Prompt must come from the seeded bank — never accept an arbitrary one.
  const known = await db.get<{ id: number }>(
    'SELECT id FROM template_questions WHERE theme_id = ? AND question = ?',
    [themeId, prompt],
  )
  if (!known) {
    return sendError(res, 400, 'unknown_prompt', 'That prompt isn’t part of Story Studio.')
  }

  if (story.length > MAX_CHARS) {
    return sendError(res, 400, 'too_long', 'That story is a little too long — trim it a bit.')
  }
  const words = countWords(story)
  if (words < MIN_WORDS) {
    return sendError(res, 400, 'too_short', `Write at least ${MIN_WORDS} words — keep going!`)
  }

  /* --------------------------- persist submission --------------------------- */
  const child: ChildRow = auth.child
  const prior = await db.get<{ n: number }>(
    'SELECT COUNT(*) AS n FROM story_submissions WHERE child_id = ?',
    [child.id],
  )

  const inserted = await db.run(
    'INSERT INTO story_submissions (child_id, question_id, prompt, body, word_count, time_spent_sec) VALUES (?, ?, ?, ?, ?, ?)',
    [child.id, known.id, prompt, story, words, timeSpentSec],
  )
  const submissionId = inserted.lastInsertRowid as number

  /* ------------------------- rewards + streak ------------------------- */
  const xpEarned = Math.min(50, 15 + words)
  const coinsEarned = Math.min(20, 5 + Math.floor(words / 10))

  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)
  const yesterday = new Date(now - 86_400_000).toISOString().slice(0, 10)
  let streak = child.streak
  if (!child.streak_at) streak = 1
  else if (child.streak_at !== today) streak = child.streak_at === yesterday ? child.streak + 1 : 1

  await db.run(
    `UPDATE children
     SET xp = xp + ?, coins = coins + ?, streak = ?, streak_at = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [xpEarned, coinsEarned, streak, today, child.id],
  )
  const fresh = await db.get<ChildRow>('SELECT * FROM children WHERE id = ?', [child.id])

  /* ------------------------------- badges -------------------------------- */
  const newBadges: string[] = []
  if ((prior?.n ?? 0) === 0) {
    const result = await db.run(
      'INSERT OR IGNORE INTO child_badges (child_id, badge_key) VALUES (?, ?)',
      [child.id, 'story_starter'],
    )
    if (result.changes > 0) newBadges.push('story_starter')
  }

  await audit(
    child.parent_id,
    'child.story',
    'story',
    submissionId,
    `${child.name}: ${words} words on "${prompt.slice(0, 60)}"`,
  )

  sendJson(res, 201, {
    submission: {
      id: submissionId,
      prompt,
      wordCount: words,
      timeSpentSec,
      submittedAt: new Date(now).toISOString(),
    },
    xpEarned,
    coinsEarned,
    newBadges,
    child: {
      xp: fresh?.xp ?? child.xp + xpEarned,
      coins: fresh?.coins ?? child.coins + coinsEarned,
      streak: fresh?.streak ?? streak,
    },
  })
}

export default withErrors(handler)
