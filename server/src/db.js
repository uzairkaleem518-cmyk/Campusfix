// Database connection and schema.
// CampusFix uses ONE SQLite file (campusfix.db) through better-sqlite3 and exactly 4 tables.
import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Default location of the database file: server/campusfix.db
export const DEFAULT_DB_PATH = path.join(__dirname, '..', 'campusfix.db');

// Status values allowed by the CHECK constraints below.
const STATUS_CHECK = "('Pending', 'In Progress', 'Resolved')";

// Table definitions. Primary keys, foreign keys and CHECK constraints keep the data valid
// even if a bug ever slipped past the API validation.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL CHECK (role IN ('student', 'admin')),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT    NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS complaints (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id  INTEGER NOT NULL REFERENCES categories(id),
  title        TEXT    NOT NULL,
  location     TEXT    NOT NULL,
  description  TEXT    NOT NULL,
  status       TEXT    NOT NULL DEFAULT 'Pending' CHECK (status IN ${STATUS_CHECK}),
  admin_remark TEXT,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS complaint_status_history (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  old_status   TEXT    CHECK (old_status IS NULL OR old_status IN ${STATUS_CHECK}),
  new_status   TEXT    NOT NULL CHECK (new_status IN ${STATUS_CHECK}),
  remark       TEXT,
  changed_by   INTEGER NOT NULL REFERENCES users(id),
  changed_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_complaints_user     ON complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status   ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_history_complaint   ON complaint_status_history(complaint_id);
`;

// Creates the tables if they do not exist yet.
export function createSchema(db) {
  db.exec(SCHEMA);
}

// Drops every table (used by the seed script to start from a clean database).
export function dropSchema(db) {
  db.exec(`
    DROP TABLE IF EXISTS complaint_status_history;
    DROP TABLE IF EXISTS complaints;
    DROP TABLE IF EXISTS categories;
    DROP TABLE IF EXISTS users;
  `);
}

// Opens the database (file path from DB_PATH, or the default file; ':memory:' is used in tests),
// switches on foreign key enforcement and makes sure the tables exist.
export function openDatabase(file = process.env.DB_PATH || DEFAULT_DB_PATH) {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  createSchema(db);
  return db;
}
