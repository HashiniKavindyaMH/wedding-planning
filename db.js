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
    CREATE TABLE IF NOT EXISTS password_resets (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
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
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY,
      order_id TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount TEXT NOT NULL, currency TEXT NOT NULL,
      provider TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed')),
      provider_ref TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, paid_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS payments_user ON payments(user_id);
    CREATE TABLE IF NOT EXISTS offer_claims (
      id INTEGER PRIMARY KEY,
      vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, redeemed INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS claims_once ON offer_claims(vendor_id, user_id);
  `);
  // migrations for databases created by an earlier version
  const addCol = (table, col, def) => {
    if (!db.prepare('PRAGMA table_info(' + table + ')').all().some((c) => c.name === col)) db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + col + ' ' + def);
  };
  addCol('users', 'paid_until', 'INTEGER');
  addCol('vendors', 'offer_title', "TEXT NOT NULL DEFAULT ''");
  addCol('vendors', 'offer_text', "TEXT NOT NULL DEFAULT ''");
  addCol('vendors', 'offer_until', "TEXT NOT NULL DEFAULT ''");
  return db;
}
module.exports = { openDb };
