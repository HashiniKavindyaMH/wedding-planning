'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function openDb(dataDir) {
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'vivaha.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      pass_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('couple','vendor','admin')),
      created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vendors (
      id TEXT PRIMARY KEY,
      user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      sample INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
      c TEXT NOT NULL, n TEXT NOT NULL, d TEXT NOT NULL, s TEXT NOT NULL DEFAULT '',
      p INTEGER NOT NULL DEFAULT 0,
      about TEXT NOT NULL DEFAULT '', samples TEXT NOT NULL DEFAULT '', how TEXT NOT NULL DEFAULT '',
      phones TEXT NOT NULL DEFAULT '[]', wa TEXT NOT NULL DEFAULT '', social TEXT NOT NULL DEFAULT '{}',
      created INTEGER NOT NULL, updated INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS vendors_status ON vendors(status);
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
      file TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', ord INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS photos_vendor ON photos(vendor_id);
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY,
      vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      sample INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      text TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS reviews_once ON reviews(vendor_id, user_id) WHERE user_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS reviews_vendor ON reviews(vendor_id);
  `);
  return db;
}
module.exports = { openDb };
