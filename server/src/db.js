import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dbPath = process.env.DATABASE_PATH
  ? resolve(process.env.DATABASE_PATH)
  : resolve(here, '..', 'data', 'app.db')

mkdirSync(dirname(dbPath), { recursive: true })

export const db = new DatabaseSync(dbPath)

// WAL keeps reads from blocking writes; foreign keys are off by default in SQLite.
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL,
    password_hash TEXT    NOT NULL,
    -- ISO-8601 with an explicit Z: SQLite's datetime() uses a space separator,
    -- which strict browser parsers (Safari) reject.
    created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  )
`)

// Case-insensitive uniqueness: the DB is the source of truth, so a race between
// two concurrent signups fails at the constraint rather than creating a duplicate.
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
  ON users (lower(email))
`)

const statements = {
  insertUser: db.prepare(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id, name, email, created_at'
  ),
  findByEmail: db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)'),
  findById: db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?'),

  // The empty-search check lives in SQL so one prepared statement covers both
  // the filtered and unfiltered listing.
  listUsers: db.prepare(`
    SELECT id, name, email, created_at
    FROM users
    WHERE ? = '' OR name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\'
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `),
  countUsers: db.prepare(`
    SELECT count(*) AS total
    FROM users
    WHERE ? = '' OR name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\'
  `),
}

// LIKE treats % and _ as wildcards, so a user searching for "a_b" would other-
// wise match more than they typed.
function likePattern(term) {
  return `%${term.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`
}

export function createUser({ name, email, passwordHash }) {
  return statements.insertUser.get(name, email, passwordHash)
}

export function findUserByEmail(email) {
  return statements.findByEmail.get(email)
}

export function findUserById(id) {
  return statements.findById.get(id)
}

export function listUsers({ search = '', limit = 10, offset = 0 } = {}) {
  const term = search.trim()
  const pattern = likePattern(term)
  const rows = statements.listUsers.all(term, pattern, pattern, limit, offset)
  const { total } = statements.countUsers.get(term, pattern, pattern)
  return { rows, total }
}

export { dbPath }
