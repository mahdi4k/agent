import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const BOOKS_DIR = path.join(DATA_DIR, "books");

fs.mkdirSync(BOOKS_DIR, { recursive: true });

const globalForDb = globalThis as unknown as { __hubDb?: DatabaseSync };

function initDb(): DatabaseSync {
  const db = new DatabaseSync(path.join(DATA_DIR, "hub.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo',       -- todo | doing | done
      priority TEXT NOT NULL DEFAULT 'medium',   -- low | medium | high
      due_date TEXT,                             -- YYYY-MM-DD (powers Calendar)
      remind_at TEXT,                            -- ISO timestamp (for Phase 3)
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      filename TEXT NOT NULL,
      total_pages INTEGER NOT NULL DEFAULT 0,
      last_page INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS book_pages_fts USING fts5(
      book_id UNINDEXED,
      page_num UNINDEXED,
      content
    );
  `);
  return db;
}

export const db = globalForDb.__hubDb ?? (globalForDb.__hubDb = initDb());