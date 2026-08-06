// SQLite storage using Node's built-in `node:sqlite` module.
// Using the built-in driver means ZERO native compilation — the app runs
// anywhere Node 22.5+ runs, which makes the hackathon demo bulletproof.
//
// Schema:
//   users          — accounts (username + scrypt password hash)
//   sessions       — opaque httpOnly session tokens -> user
//   farm           — one farm per user (user_id UNIQUE)
//   settings       — one settings row per user
//   irrigation_log — daily "did the farmer follow the advice?" per user

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './crypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'aquakisaan.db'));
db.exec('PRAGMA journal_mode = WAL;');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// ---- Migration -----------------------------------------------------------
// The first version of the app had no auth (single demo farm). If the `users`
// table is missing we are upgrading from that version: drop the old single-user
// tables and recreate everything scoped to user_id.
const hasUsersTable = !!db
  .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'`)
  .get();

if (!hasUsersTable) {
  db.exec('DROP TABLE IF EXISTS farm; DROP TABLE IF EXISTS settings; DROP TABLE IF EXISTS irrigation_log;');
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,              -- scrypt: "salt:hash"
    created_at    TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    created_at TEXT,
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS farm (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    name    TEXT NOT NULL,
    city    TEXT NOT NULL,
    lat     REAL NOT NULL,
    lng     REAL NOT NULL,
    crop    TEXT NOT NULL,
    acres   REAL NOT NULL,
    stage   TEXT NOT NULL,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id                INTEGER NOT NULL UNIQUE,
    baseline_interval_days INTEGER NOT NULL DEFAULT 6,
    baseline_depth_mm      REAL    NOT NULL DEFAULT 50,
    water_cost_per_1000l   REAL    NOT NULL DEFAULT 30
  );

  CREATE TABLE IF NOT EXISTS irrigation_log (
    user_id   INTEGER NOT NULL,
    date      TEXT NOT NULL,
    followed  INTEGER NOT NULL,   -- 1 = irrigated, 0 = skipped
    logged_at TEXT,
    PRIMARY KEY (user_id, date)
  );
`);

// ---- Users / sessions ----------------------------------------------------
export const getUserByUsername = (username) =>
  db.prepare('SELECT * FROM users WHERE username = ?').get(username);

export const getUserById = (id) =>
  db.prepare('SELECT * FROM users WHERE id = ?').get(id);

export const createUser = (username, passwordHash) =>
  db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run(username, passwordHash, new Date().toISOString());

export const getSession = (token) =>
  db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);

export const createSession = (token, userId) =>
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, new Date().toISOString(), new Date(Date.now() + SESSION_TTL_MS).toISOString());

export const deleteSession = (token) =>
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);

// ---- Farm ----------------------------------------------------------------
export const getFarm = (userId) =>
  db.prepare('SELECT * FROM farm WHERE user_id = ?').get(userId);

export const saveFarm = (userId, f) =>
  db.prepare(`
    INSERT INTO farm (user_id, name, city, lat, lng, crop, acres, stage, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      name = excluded.name, city = excluded.city, lat = excluded.lat,
      lng = excluded.lng, crop = excluded.crop, acres = excluded.acres,
      stage = excluded.stage
  `).run(userId, f.name, f.city, f.lat, f.lng, f.crop, f.acres, f.stage, new Date().toISOString());

// ---- Settings ------------------------------------------------------------
export const DEFAULT_SETTINGS = {
  baseline_interval_days: 6,
  baseline_depth_mm: 50,
  water_cost_per_1000l: 30
};

export const getSettings = (userId) =>
  db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId) || { ...DEFAULT_SETTINGS };

export const saveSettings = (userId, s) =>
  db.prepare(`
    INSERT INTO settings (user_id, baseline_interval_days, baseline_depth_mm, water_cost_per_1000l)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      baseline_interval_days = excluded.baseline_interval_days,
      baseline_depth_mm      = excluded.baseline_depth_mm,
      water_cost_per_1000l   = excluded.water_cost_per_1000l
  `).run(userId, s.baselineIntervalDays, s.baselineDepthMm, s.waterCostPer1000l);

// ---- Irrigation log ------------------------------------------------------
export const getLogs = (userId) =>
  db.prepare('SELECT * FROM irrigation_log WHERE user_id = ?').all(userId);

export const saveLog = (userId, date, followed) =>
  db.prepare(`
    INSERT INTO irrigation_log (user_id, date, followed, logged_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, date) DO UPDATE SET
      followed = excluded.followed, logged_at = excluded.logged_at
  `).run(userId, date, followed ? 1 : 0, new Date().toISOString());

// ---- Demo data (seeded on first boot so the live demo works instantly) ----
// Demo account: username "demo" / password "demo123", pre-configured farm
// (Wheat, Multan, Vegetative stage). Shown as a hint on the login screen.
export const DEMO_FARM = {
  name: 'Ahmad Khan',
  city: 'Multan',
  lat: 30.1575,
  lng: 71.5249,
  crop: 'Wheat',
  acres: 5,
  stage: 'Vegetative'
};

if (!getUserByUsername('demo')) {
  const info = db
    .prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run('demo', hashPassword('demo123'), new Date().toISOString());
  const demoUserId = Number(info.lastInsertRowid);

  db.prepare(`
    INSERT INTO farm (user_id, name, city, lat, lng, crop, acres, stage, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    demoUserId, DEMO_FARM.name, DEMO_FARM.city, DEMO_FARM.lat, DEMO_FARM.lng,
    DEMO_FARM.crop, DEMO_FARM.acres, DEMO_FARM.stage, new Date().toISOString()
  );

  db.prepare(`
    INSERT INTO settings (user_id, baseline_interval_days, baseline_depth_mm, water_cost_per_1000l)
    VALUES (?, ?, ?, ?)
  `).run(demoUserId, DEFAULT_SETTINGS.baseline_interval_days, DEFAULT_SETTINGS.baseline_depth_mm, DEFAULT_SETTINGS.water_cost_per_1000l);
}
