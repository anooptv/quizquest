import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { env } from './env.js'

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

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_children_parent ON children(parent_id);
`

/* --------------------------------- bootstrap --------------------------------- */

let dbPromise: Promise<Db> | null = null

async function createDb(): Promise<Db> {
  if (env.tursoUrl) {
    const client = createClient({ url: env.tursoUrl, authToken: env.tursoToken })
    const db = createTursoDb(client)
    await db.exec(SCHEMA)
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
