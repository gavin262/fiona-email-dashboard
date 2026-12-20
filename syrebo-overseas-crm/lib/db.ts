import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import {
  DEFAULT_DICTIONARIES,
  DEFAULT_GRADES,
  DEFAULT_REMINDERS,
} from "./defaults";
import type { DictCategory } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "syrebo-crm.sqlite");

let dbInstance: Database.Database | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function getDb() {
  if (dbInstance) return dbInstance;
  ensureDir();
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  seedDefaults(db);
  dbInstance = db;
  return db;
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS grades (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      default_days INTEGER NOT NULL,
      won_days INTEGER,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reminder_rules (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      first_reply_hours INTEGER NOT NULL,
      approaching_hours INTEGER NOT NULL,
      second_followup_days INTEGER NOT NULL,
      won_contact_days INTEGER NOT NULL,
      public_sea_counts_overdue INTEGER NOT NULL,
      unknown_owner_default TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dict_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(category, value)
    );

    CREATE TABLE IF NOT EXISTS custom_fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      field_type TEXT NOT NULL,
      options_json TEXT,
      required INTEGER NOT NULL DEFAULT 0,
      show_in_list INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_name TEXT NOT NULL,
      contact_name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      timezone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      customer_type TEXT NOT NULL DEFAULT '',
      grade TEXT NOT NULL DEFAULT 'C',
      source TEXT NOT NULL DEFAULT '',
      products_json TEXT NOT NULL DEFAULT '[]',
      owner TEXT NOT NULL DEFAULT '',
      stage TEXT NOT NULL DEFAULT '',
      inquiry_at TEXT,
      first_reply_at TEXT,
      last_contact_at TEXT,
      next_followup_at TEXT,
      next_followup_manual INTEGER NOT NULL DEFAULT 0,
      next_action TEXT NOT NULL DEFAULT '',
      amount REAL,
      currency TEXT NOT NULL DEFAULT 'USD',
      repurchase_status TEXT NOT NULL DEFAULT '首单未成交',
      repurchase_count INTEGER NOT NULL DEFAULT 0,
      last_repurchase_at TEXT,
      marketing_consent TEXT NOT NULL DEFAULT '仅限业务跟进',
      notes TEXT NOT NULL DEFAULT '',
      a_frequency_days INTEGER,
      a_focus TEXT NOT NULL DEFAULT '',
      is_sample INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      happened_at TEXT NOT NULL,
      method TEXT NOT NULL DEFAULT '',
      direction TEXT NOT NULL DEFAULT 'outbound',
      summary TEXT NOT NULL DEFAULT '',
      next_action TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS customer_custom_values (
      customer_id INTEGER NOT NULL,
      field_id INTEGER NOT NULL,
      value_json TEXT,
      PRIMARY KEY (customer_id, field_id),
      FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY(field_id) REFERENCES custom_fields(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_customers_grade ON customers(grade);
    CREATE INDEX IF NOT EXISTS idx_customers_owner ON customers(owner);
    CREATE INDEX IF NOT EXISTS idx_followups_customer ON followups(customer_id);
  `);
}

function seedDefaults(db: Database.Database) {
  const gradeCount = db.prepare("SELECT COUNT(*) AS n FROM grades").get() as {
    n: number;
  };
  if (gradeCount.n === 0) restoreDefaultGrades(db);

  const reminder = db.prepare("SELECT id FROM reminder_rules WHERE id = 1").get();
  if (!reminder) restoreDefaultReminders(db);

  const dictCount = db.prepare("SELECT COUNT(*) AS n FROM dict_items").get() as {
    n: number;
  };
  if (dictCount.n === 0) restoreDefaultDictionaries(db);

  const fieldCount = db
    .prepare("SELECT COUNT(*) AS n FROM custom_fields")
    .get() as { n: number };
  if (fieldCount.n === 0) {
    db.prepare(
      `INSERT INTO custom_fields (key, label, field_type, options_json, required, show_in_list, active, sort_order)
       VALUES (?, ?, ?, ?, 0, 1, 1, 1)`,
    ).run(
      "registration_region",
      "目标注册区域",
      "select",
      JSON.stringify(["欧盟 CE", "美国 FDA", "其他/待定"]),
    );
  }
}

export function restoreDefaultGrades(db = getDb()) {
  const stmt = db.prepare(`
    INSERT INTO grades (code, name, description, default_days, won_days, color, sort_order)
    VALUES (@code, @name, @description, @defaultDays, @wonDays, @color, @sortOrder)
    ON CONFLICT(code) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      default_days = excluded.default_days,
      won_days = excluded.won_days,
      color = excluded.color,
      sort_order = excluded.sort_order
  `);
  const tx = db.transaction(() => {
    for (const grade of DEFAULT_GRADES) stmt.run(grade);
  });
  tx();
}

export function restoreDefaultReminders(db = getDb()) {
  db.prepare(
    `INSERT INTO reminder_rules (
      id, first_reply_hours, approaching_hours, second_followup_days,
      won_contact_days, public_sea_counts_overdue, unknown_owner_default
    ) VALUES (1, @firstReplyHours, @approachingHours, @secondFollowupDays, @wonContactDays, @publicSea, @unknownOwnerDefault)
    ON CONFLICT(id) DO UPDATE SET
      first_reply_hours = excluded.first_reply_hours,
      approaching_hours = excluded.approaching_hours,
      second_followup_days = excluded.second_followup_days,
      won_contact_days = excluded.won_contact_days,
      public_sea_counts_overdue = excluded.public_sea_counts_overdue,
      unknown_owner_default = excluded.unknown_owner_default`,
  ).run({
    ...DEFAULT_REMINDERS,
    publicSea: DEFAULT_REMINDERS.publicSeaCountsOverdue ? 1 : 0,
  });
}

export function restoreDefaultDictionaries(db = getDb()) {
  const insert = db.prepare(`
    INSERT INTO dict_items (category, value, label, sort_order, active)
    VALUES (?, ?, ?, ?, 1)
    ON CONFLICT(category, value) DO UPDATE SET
      label = excluded.label,
      sort_order = excluded.sort_order,
      active = 1
  `);
  const tx = db.transaction(() => {
    (Object.keys(DEFAULT_DICTIONARIES) as DictCategory[]).forEach((category) => {
      DEFAULT_DICTIONARIES[category].forEach((value, index) => {
        insert.run(category, value, value, index + 1);
      });
    });
  });
  tx();
}

export function getMeta(key: string) {
  const row = getDb()
    .prepare("SELECT value FROM meta WHERE key = ?")
    .get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setMeta(key: string, value: string) {
  getDb()
    .prepare(
      "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}
