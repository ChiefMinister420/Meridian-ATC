import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'data');

function resolveDatabasePath(): string {
  const configured = process.env.DB_PATH?.trim();
  if (!configured) {
    return path.join(DEFAULT_DB_DIR, 'atc.db');
  }
  const resolved = path.resolve(process.cwd(), configured);
  const workspaceRoot = path.resolve(process.cwd());
  if (resolved !== workspaceRoot && !resolved.startsWith(workspaceRoot + path.sep)) {
    return path.join(DEFAULT_DB_DIR, 'atc.db');
  }
  return resolved;
}

const dbPath = resolveDatabasePath();
fs.mkdirSync(path.dirname(dbPath), {recursive: true});

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tower_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      runway_count INTEGER NOT NULL DEFAULT 2,
      tick_count INTEGER NOT NULL DEFAULT 0,
      landed_count INTEGER NOT NULL DEFAULT 0,
      taken_off_count INTEGER NOT NULL DEFAULT 0,
      diversion_count INTEGER NOT NULL DEFAULT 0,
      is_running INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS flights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_number TEXT NOT NULL,
      airline TEXT NOT NULL,
      flight_type TEXT NOT NULL CHECK (flight_type IN ('Passenger', 'Cargo')),
      operation TEXT NOT NULL CHECK (operation IN ('LANDING', 'TAKEOFF')),
      initial_fuel INTEGER NOT NULL,
      fuel INTEGER NOT NULL,
      passengers INTEGER,
      cargo_weight INTEGER,
      emergency INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('QUEUED', 'ON_RUNWAY', 'LANDED', 'TAKEN_OFF', 'DIVERTED')),
      runway_id INTEGER,
      queued_at_tick INTEGER NOT NULL DEFAULT 0,
      completed_at_tick INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS runways (
      id INTEGER PRIMARY KEY,
      current_flight_id INTEGER REFERENCES flights(id) ON DELETE SET NULL,
      ticks_left INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS tower_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tick INTEGER NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('INFO', 'CLEARANCE', 'WARNING', 'EMERGENCY', 'COMPLETE')),
      flight_number TEXT,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_flights_status ON flights(status);
    CREATE INDEX IF NOT EXISTS idx_flights_number ON flights(flight_number);
    CREATE INDEX IF NOT EXISTS idx_messages_id ON tower_messages(id DESC);
  `);

  const now = new Date().toISOString();
  const existingConfig = db
    .prepare('SELECT id, runway_count FROM tower_config WHERE id = 1')
    .get() as {id: number; runway_count: number} | undefined;

  if (!existingConfig) {
    db.prepare(
      `INSERT INTO tower_config (
        id, runway_count, tick_count, landed_count, taken_off_count, diversion_count, is_running, updated_at
      ) VALUES (1, 2, 0, 0, 0, 0, 0, ?)`,
    ).run(now);
  }

  const runwayCount = existingConfig ? existingConfig.runway_count : 2;
  const insertRunway = db.prepare(
    'INSERT OR IGNORE INTO runways (id, current_flight_id, ticks_left) VALUES (?, NULL, 0)',
  );
  for (let i = 1; i <= runwayCount; i++) {
    insertRunway.run(i);
  }
}

initializeDatabase();
