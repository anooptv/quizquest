import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { env } from './env.js';
import { SEED_QUESTIONS, SEED_THEMES } from './quizSeed.js';
/** Thrown when the database is unavailable (e.g. Vercel without Turso config). */
export class DbUnavailableError extends Error {
    status = 503;
    code = 'db_unavailable';
    constructor(message) {
        super(message);
        this.name = 'DbUnavailableError';
    }
}
async function createSqliteDb(filePath) {
    mkdirSync(path.dirname(filePath), { recursive: true });
    // Variable specifier so bundlers never trace this import: better-sqlite3 is
    // the dev-region driver and must never be evaluated on Vercel.
    const driverName = 'better-sqlite3';
    const mod = await import(/* @vite-ignore */ driverName);
    const ctor = typeof mod === 'function'
        ? mod
        : (mod.default);
    const sqlite = new ctor(filePath);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    const toParams = (params = []) => [...params];
    return {
        mode: 'sqlite',
        async all(sql, params) {
            return sqlite.prepare(sql).all(...toParams(params));
        },
        async get(sql, params) {
            return sqlite.prepare(sql).get(...toParams(params));
        },
        async run(sql, params) {
            const info = sqlite.prepare(sql).run(...toParams(params));
            return { changes: Number(info.changes), lastInsertRowid: Number(info.lastInsertRowid) };
        },
        async exec(sql) {
            sqlite.exec(sql);
        },
    };
}
/* --------------------------- Turso/libSQL (prod region) --------------------------- */
function createTursoDb(client) {
    return {
        mode: 'turso',
        async all(sql, params) {
            const res = await client.execute({ sql, args: params ?? [] });
            return res.rows;
        },
        async get(sql, params) {
            const res = await client.execute({ sql, args: params ?? [] });
            return res.rows[0] ?? undefined;
        },
        async run(sql, params) {
            const res = await client.execute({ sql, args: params ?? [] });
            return { changes: res.rowsAffected, lastInsertRowid: Number(res.lastInsertRowid ?? 0) };
        },
        async exec(sql) {
            await client.executeMultiple(sql);
        },
    };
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
CREATE INDEX IF NOT EXISTS idx_quizzes_parent ON quizzes(parent_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_assignments_child ON quiz_assignments(child_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_child ON quiz_attempts(child_id);
`;
/* ---------------------------------- seed ---------------------------------- */
/** Inserts the built-in quiz themes + template questions exactly once. */
async function seedQuizContent(db) {
    const existing = await db.get('SELECT COUNT(*) AS n FROM quiz_themes');
    if (existing && existing.n > 0)
        return;
    for (const theme of SEED_THEMES) {
        await db.run('INSERT OR IGNORE INTO quiz_themes (key, name, tagline, icon, tone, sort) VALUES (?, ?, ?, ?, ?, ?)', [theme.key, theme.name, theme.tagline, theme.icon, theme.tone, theme.sort]);
    }
    const ids = new Map();
    for (const theme of SEED_THEMES) {
        const row = await db.get('SELECT id FROM quiz_themes WHERE key = ?', [theme.key]);
        if (row)
            ids.set(theme.key, row.id);
    }
    const positions = new Map();
    for (const q of SEED_QUESTIONS) {
        const themeId = ids.get(q.themeKey);
        if (!themeId)
            continue;
        const pos = (positions.get(q.themeKey) ?? 0) + 1;
        positions.set(q.themeKey, pos);
        await db.run('INSERT OR IGNORE INTO template_questions (theme_id, position, question, choices, answer_index, points) VALUES (?, ?, ?, ?, ?, ?)', [themeId, pos, q.question, JSON.stringify(q.choices), q.answerIndex, q.points]);
    }
}
/* --------------------------------- bootstrap --------------------------------- */
let dbPromise = null;
async function createDb() {
    if (env.tursoUrl) {
        const client = createClient({ url: env.tursoUrl, authToken: env.tursoToken });
        const db = createTursoDb(client);
        await db.exec(SCHEMA);
        await seedQuizContent(db);
        return db;
    }
    if (env.isProd) {
        throw new DbUnavailableError('Database not configured for this deployment. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN (see .env.example).');
    }
    const filePath = env.sqlitePath || path.join(process.cwd(), 'data', 'dev.db');
    const db = await createSqliteDb(filePath);
    await db.exec(SCHEMA);
    await seedQuizContent(db);
    return db;
}
/** Returns the process-wide database handle (schema ensured once per process). */
export function getDb() {
    if (!dbPromise) {
        dbPromise = createDb().catch((err) => {
            dbPromise = null;
            throw err;
        });
    }
    return dbPromise;
}
