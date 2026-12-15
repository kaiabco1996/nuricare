import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Resolve the DB path so it works both when run directly as ESM (import.meta.url)
// and when bundled to CJS by esbuild (where import.meta.url is undefined).
function resolveDbPath() {
  if (process.env.NURI_DB) return process.env.NURI_DB;
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    // src/ -> ../nuricare.db (direct run) ; dist/ -> ../nuricare.db (bundled)
    return join(here, '..', 'nuricare.db');
  } catch {
    return join(process.cwd(), 'apps', 'server', 'nuricare.db');
  }
}
const DB_PATH = resolveDbPath();

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS clinics (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT,
      area TEXT,
      lat REAL,
      lng REAL,
      phone TEXT,
      opening_hours TEXT,
      specialties TEXT,
      insurers TEXT,
      rating REAL,
      review_count INTEGER,
      image TEXT
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY,
      clinic_id TEXT NOT NULL,
      name TEXT NOT NULL,
      specialty TEXT,
      photo TEXT,
      FOREIGN KEY (clinic_id) REFERENCES clinics(id)
    );

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nric_masked TEXT,
      phone TEXT,
      email TEXT,
      dob TEXT,
      gender TEXT,
      is_dependent INTEGER DEFAULT 0,
      guardian_id TEXT,
      relationship TEXT,
      avatar TEXT,
      blood_type TEXT,
      preferred_language TEXT,
      allergies TEXT,
      conditions TEXT,
      current_meds TEXT,
      emergency_contact TEXT
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      clinic_id TEXT NOT NULL,
      doctor_id TEXT,
      patient_id TEXT NOT NULL,
      booked_by_patient_id TEXT,
      type TEXT DEFAULT 'appointment',
      reason TEXT,
      scheduled_at TEXT,
      queue_number INTEGER,
      status TEXT DEFAULT 'booked',
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      checked_in_at TEXT,
      called_at TEXT,
      started_at TEXT,
      completed_at TEXT,
      FOREIGN KEY (clinic_id) REFERENCES clinics(id),
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS encounters (
      id TEXT PRIMARY KEY,
      appointment_id TEXT,
      patient_id TEXT NOT NULL,
      clinic_id TEXT,
      doctor_id TEXT,
      visit_date TEXT,
      subjective TEXT,
      objective TEXT,
      assessment TEXT,
      plan TEXT,
      diagnosis TEXT,
      follow_up_plan TEXT,
      follow_up_date TEXT,
      status TEXT DEFAULT 'final',
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS vitals (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      encounter_id TEXT,
      recorded_by TEXT DEFAULT 'clinic',
      bp_systolic INTEGER,
      bp_diastolic INTEGER,
      heart_rate INTEGER,
      temperature REAL,
      spo2 INTEGER,
      resp_rate INTEGER,
      height_cm REAL,
      weight_kg REAL,
      bmi REAL,
      pain_score INTEGER,
      recorded_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS prescriptions (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      encounter_id TEXT,
      clinic_id TEXT,
      doctor_id TEXT,
      drug_name TEXT,
      dose TEXT,
      frequency TEXT,
      duration TEXT,
      instructions TEXT,
      refills INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active',
      refill_requested INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      encounter_id TEXT,
      clinic_id TEXT,
      type TEXT,
      title TEXT,
      detail TEXT,
      issued_by TEXT,
      issued_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      clinic_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      body TEXT,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      read_by_patient INTEGER DEFAULT 0,
      read_by_clinic INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      kind TEXT,
      title TEXT,
      body TEXT,
      link TEXT,
      read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
  `);

  // Lightweight migrations for existing DBs (add columns if missing).
  const patientCols = db.prepare(`PRAGMA table_info(patients)`).all().map((c) => c.name);
  for (const col of ['blood_type', 'preferred_language', 'allergies', 'conditions', 'current_meds', 'emergency_contact']) {
    if (!patientCols.includes(col)) db.exec(`ALTER TABLE patients ADD COLUMN ${col} TEXT`);
  }
}

export function resetData() {
  db.exec(`
    DELETE FROM notifications;
    DELETE FROM messages;
    DELETE FROM documents;
    DELETE FROM prescriptions;
    DELETE FROM vitals;
    DELETE FROM encounters;
    DELETE FROM appointments;
    DELETE FROM doctors;
    DELETE FROM patients;
    DELETE FROM clinics;
  `);
}
