import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { env } from './env.js'
import { SEED_QUESTIONS, SEED_THEMES } from './quizSeed.js'

export type SqlParam = string | number | null

export type DbMode = 'sqlite' | 'turso' | 'unconfigured'

export interface DbRunResult {
  changes: number
  lastInsertRowid: number
}

export interface Db {
  mode: DbMode
  all<T>(sql: string, params?: SqlParam[]): Promise<T[]>
  get<T>(sql: string, params?: SqlParam[]): Promise<T | undefined>
  run(sql: string, params?: SqlParam[]): Promise<DbRunResult>
  /** Runs a (possibly multi-statement) script — used for schema setup. */
  exec(sql: string): Promise<void>
}

/** Thrown when the database is unavailable (e.g. Vercel without Turso config). */
export class DbUnavailableError extends Error {
  readonly status = 503
  readonly code = 'db_unavailable'
  constructor(message: string) {
    super(message)
    this.name = 'DbUnavailableError'
  }
}

/* --------------------------- local SQLite (dev region) --------------------------- */

/** Structural types so no third-party type packages are needed at compile time. */
interface SqliteStatement {
  all(...params: unknown[]): unknown[]
  get(...params: unknown[]): unknown
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint }
}
interface SqliteDatabase {
  prepare(sql: string): SqliteStatement
  pragma(statement: string): unknown
  exec(sql: string): void
}

async function createSqliteDb(filePath: string): Promise<Db> {
  mkdirSync(path.dirname(filePath), { recursive: true })
  // Variable specifier so bundlers never trace this import: better-sqlite3 is
  // the dev-region driver and must never be evaluated on Vercel.
  const driverName = 'better-sqlite3'
  const mod: unknown = await import(/* @vite-ignore */ driverName)
  const ctor =
    typeof mod === 'function'
      ? (mod as new (p: string) => SqliteDatabase)
      : ((mod as { default: new (p: string) => SqliteDatabase }).default)
  const sqlite = new ctor(filePath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const toParams = (params: SqlParam[] = []): unknown[] => [...params]

  return {
    mode: 'sqlite',
    async all<T>(sql: string, params?: SqlParam[]): Promise<T[]> {
      return sqlite.prepare(sql).all(...toParams(params)) as T[]
    },
    async get<T>(sql: string, params?: SqlParam[]): Promise<T | undefined> {
      return sqlite.prepare(sql).get(...toParams(params)) as T | undefined
    },
    async run(sql: string, params?: SqlParam[]): Promise<DbRunResult> {
      const info = sqlite.prepare(sql).run(...toParams(params))
      return { changes: Number(info.changes), lastInsertRowid: Number(info.lastInsertRowid) }
    },
    async exec(sql: string): Promise<void> {
      sqlite.exec(sql)
    },
  }
}

/* --------------------------- Turso/libSQL (prod region) --------------------------- */

function createTursoDb(client: Client): Db {
  return {
    mode: 'turso',
    async all<T>(sql: string, params?: SqlParam[]): Promise<T[]> {
      const res = await client.execute({ sql, args: params ?? [] })
      return res.rows as unknown as T[]
    },
    async get<T>(sql: string, params?: SqlParam[]): Promise<T | undefined> {
      const res = await client.execute({ sql, args: params ?? [] })
      return (res.rows[0] as T | undefined) ?? undefined
    },
    async run(sql: string, params?: SqlParam[]): Promise<DbRunResult> {
      const res = await client.execute({ sql, args: params ?? [] })
      return { changes: res.rowsAffected, lastInsertRowid: Number(res.lastInsertRowid ?? 0) }
    },
    async exec(sql: string): Promise<void> {
      await client.executeMultiple(sql)
    },
  }
}

/* ---------------------------------- schema ---------------------------------- */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'parent' CHECK (role IN ('parent', 'superadmin')),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  rotated_at TEXT,
  impersonator_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS children (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '🦊',
  color TEXT NOT NULL DEFAULT 'brand',
  grade TEXT,
  username TEXT,
  password_enc TEXT,
  login_enabled INTEGER NOT NULL DEFAULT 0,
  avatar_editable INTEGER NOT NULL DEFAULT 1,
  avatar_config TEXT NOT NULL DEFAULT '{}',
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  streak_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Kid-side refresh tokens live in their own table (same rotation machinery as
-- refresh_tokens, but a child id can never collide with — or cascade-delete —
-- a user session).
CREATE TABLE IF NOT EXISTS child_refresh_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  rotated_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS child_badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (child_id, badge_key)
);

-- Story Studio (free writing): one row per submitted story. quiz_id stays
-- NULL - stories aren't quiz attempts - while question_id points back at
-- the seeded prompt so the bank can evolve without orphaning submissions.
CREATE TABLE IF NOT EXISTS story_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER REFERENCES quizzes(id) ON DELETE SET NULL,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  question_id INTEGER REFERENCES template_questions(id) ON DELETE SET NULL,
  prompt TEXT NOT NULL,
  body TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_story_submissions_child ON story_submissions(child_id);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quiz_themes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  icon TEXT NOT NULL,
  tone TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS template_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  theme_id INTEGER NOT NULL REFERENCES quiz_themes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  question TEXT NOT NULL,
  choices TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  UNIQUE (theme_id, position)
);

CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theme_id INTEGER REFERENCES quiz_themes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  time_limit_sec INTEGER NOT NULL DEFAULT 0,
  shuffle_questions INTEGER NOT NULL DEFAULT 0,
  shuffle_choices INTEGER NOT NULL DEFAULT 0,
  pass_percent INTEGER NOT NULL DEFAULT 60,
  allow_retake INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  question TEXT NOT NULL,
  choices TEXT NOT NULL,
  answer_index INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  time_sec INTEGER
);

CREATE TABLE IF NOT EXISTS quiz_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  assigned_by INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (quiz_id, child_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  child_id INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at TEXT,
  duration_sec INTEGER,
  correct INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  score_percent INTEGER NOT NULL DEFAULT 0,
  xp_earned INTEGER NOT NULL DEFAULT 0,
  timed_out INTEGER NOT NULL DEFAULT 0,
  answers TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_children_parent ON children(parent_id);
CREATE INDEX IF NOT EXISTS idx_child_refresh_tokens_child ON child_refresh_tokens(child_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_parent ON quizzes(parent_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_assignments_child ON quiz_assignments(child_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_child ON quiz_attempts(child_id);
`

/* ---------------------------------- seed ---------------------------------- */

/**
 * Inserts the built-in quiz themes + template questions.
 *
 * Fully idempotent and backfill-safe: themes use INSERT OR IGNORE on the
 * UNIQUE `key`, questions on the UNIQUE `(theme_id, position)`. A database
 * seeded in an earlier phase therefore keeps rows 1..8 untouched and gains
 * the positions added later (9..25, new themes) the next time it boots —
 * this is how content updates reach both the local dev DB and prod Turso.
 */
async function seedQuizContent(db: Db): Promise<void> {
  for (const theme of SEED_THEMES) {
    await db.run(
      'INSERT OR IGNORE INTO quiz_themes (key, name, tagline, icon, tone, sort) VALUES (?, ?, ?, ?, ?, ?)',
      [theme.key, theme.name, theme.tagline, theme.icon, theme.tone, theme.sort],
    )
  }

  const ids = new Map<string, number>()
  for (const theme of SEED_THEMES) {
    const row = await db.get<{ id: number }>('SELECT id FROM quiz_themes WHERE key = ?', [theme.key])
    if (row) ids.set(theme.key, row.id)
  }

  const positions = new Map<string, number>()
  for (const q of SEED_QUESTIONS) {
    const themeId = ids.get(q.themeKey)
    if (!themeId) continue
    const pos = (positions.get(q.themeKey) ?? 0) + 1
    positions.set(q.themeKey, pos)
    await db.run(
      'INSERT OR IGNORE INTO template_questions (theme_id, position, question, choices, answer_index, points) VALUES (?, ?, ?, ?, ?, ?)',
      [themeId, pos, q.question, JSON.stringify(q.choices), q.answerIndex, q.points],
    )
  }
}

/* --------------------------------- bootstrap --------------------------------- */

/**
 * Guarded ALTERs for databases created before Phase 2c: SQLite's
 * `CREATE TABLE IF NOT EXISTS` never adds columns to an existing table, so
 * each new `children` column is added here only when missing. Fresh databases
 * get the full CREATE TABLE above and skip every branch.
 */
const CHILD_MIGRATIONS: { name: string; ddl: string }[] = [
  { name: 'username', ddl: 'TEXT' },
  { name: 'password_enc', ddl: 'TEXT' },
  { name: 'login_enabled', ddl: "INTEGER NOT NULL DEFAULT 0" },
  { name: 'avatar_editable', ddl: "INTEGER NOT NULL DEFAULT 1" },
  { name: 'avatar_config', ddl: "TEXT NOT NULL DEFAULT '{}'" },
  { name: 'xp', ddl: "INTEGER NOT NULL DEFAULT 0" },
  { name: 'coins', ddl: "INTEGER NOT NULL DEFAULT 0" },
  { name: 'streak', ddl: "INTEGER NOT NULL DEFAULT 0" },
  { name: 'streak_at', ddl: 'TEXT' },
]

async function migrateChildColumns(db: Db): Promise<void> {
  const cols = await db.all<{ name: string }>('PRAGMA table_info(children)')
  if (cols.length === 0) return
  const have = new Set(cols.map((c) => c.name))
  for (const col of CHILD_MIGRATIONS) {
    if (!have.has(col.name)) {
      await db.run(`ALTER TABLE children ADD COLUMN ${col.name} ${col.ddl}`)
    }
  }

  // Created here (not in SCHEMA) because on pre-2c databases the column only
  // exists after the ALTERs above. NULL-safe: SQLite allows many NULLs.
  await db.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_children_username ON children(username)')
}

let dbPromise: Promise<Db> | null = null

async function createDb(): Promise<Db> {
  if (env.tursoUrl) {
    const client = createClient({ url: env.tursoUrl, authToken: env.tursoToken })
    const db = createTursoDb(client)
    await db.exec(SCHEMA)
    await migrateChildColumns(db)
    await seedQuizContent(db)
    return db
  }
  if (env.isProd) {
    throw new DbUnavailableError(
      'Database not configured for this deployment. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN (see .env.example).',
    )
  }
  const filePath = env.sqlitePath || path.join(process.cwd(), 'data', 'dev.db')
  const db = await createSqliteDb(filePath)
  await db.exec(SCHEMA)
  await migrateChildColumns(db)
  await seedQuizContent(db)
  return db
}

/** Returns the process-wide database handle (schema ensured once per process). */
export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = createDb().catch((err) => {
      dbPromise = null
      throw err
    })
  }
  return dbPromise
}
