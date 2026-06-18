const sqlite3 = require("sqlite3");
const { open } = require("sqlite");
const bcrypt = require("bcrypt");

async function initDB() {
  const db = await open({
    filename: "data.db",
    driver: sqlite3.Database,
  });

  await db.exec(`
    PRAGMA foreign_keys = ON;

    /* =======================
       MASTER WAREHOUSE
    ======================== */
    CREATE TABLE IF NOT EXISTS warehouse_master (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      whs_code TEXT UNIQUE NOT NULL,
      whs_name TEXT NOT NULL
    );

    /* =======================
       VERIFICATORS
    ======================== */
    CREATE TABLE IF NOT EXISTS verifiers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user'
    );

    /* =======================
       COUNTERS (↔ VERIFICATOR)
    ======================== */
    CREATE TABLE IF NOT EXISTS counters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      verificator_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now','+7 hours')),
      FOREIGN KEY (verificator_id) REFERENCES verifiers(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
    );

    /* =======================
       ITEM ON HAND
    ======================== */
    CREATE TABLE IF NOT EXISTS item_on_hand (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_code TEXT NOT NULL,
      description TEXT,
      item_group TEXT,
      whs_code TEXT NOT NULL,
      uom TEXT,
      bvolume REAL,
      onhand_qty_pcs INTEGER,
      onhand_qty_m3 REAL,
      created_at DATETIME DEFAULT (datetime('now','+7 hours'))
    );

    /* =======================
       WHS DIGITAL (STO)
    ======================== */
    CREATE TABLE IF NOT EXISTS whs_digital (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tag_qr TEXT NOT NULL UNIQUE,
      whs_code TEXT NOT NULL,
      item_code TEXT NOT NULL,
      description TEXT,

      sto_date DATETIME DEFAULT (datetime('now','+7 hours')),

      count_pcs INTEGER NOT NULL,
      count_m3 REAL NOT NULL,

      batch TEXT,

      counter_id INTEGER NOT NULL,
      verificator_id INTEGER NOT NULL,

      located_id INTEGER,
      kualitas TEXT,

      remark TEXT CHECK (length(remark) <= 500),

      created_at DATETIME DEFAULT (datetime('now','+7 hours')),

      FOREIGN KEY (counter_id) REFERENCES counters(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

      FOREIGN KEY (verificator_id) REFERENCES verifiers(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
      FOREIGN KEY (located_id) REFERENCES located(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
    );
/*
    CREATE TABLE IF NOT EXISTS sto_tags (
*/
    CREATE TABLE IF NOT EXISTS sto_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  whs_code TEXT NOT NULL,
  item_code TEXT NOT NULL,
  seq INTEGER NOT NULL,

  tag_qr TEXT UNIQUE NOT NULL,

  verificator_id INTEGER NOT NULL,
  counter_id INTEGER NOT NULL,
  located_id INTEGER,

  status TEXT DEFAULT 'OPEN', -- OPEN | CLOSED
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  scanned_at DATETIME ,

  FOREIGN KEY (verificator_id) REFERENCES verifiers(id),
  FOREIGN KEY (counter_id) REFERENCES counters(id),
  FOREIGN KEY (located_id) REFERENCES located(id)
);



    CREATE TABLE IF NOT EXISTS located (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    loc_code TEXT UNIQUE NOT NULL,
    loc_name TEXT NOT NULL
    );


  `);

  /* =======================
     MIGRASI: tambah kolom role jika belum ada
  ======================== */
  try {
    await db.exec("ALTER TABLE verifiers ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
  } catch {
    // kolom sudah ada — abaikan
  }

  /* =======================
     SEED / UPDATE VERIFICATOR
  ======================== */
  let verificator = await db.get("SELECT * FROM verifiers WHERE username = ?", [
    "theo",
  ]);

  if (!verificator) {
    const hash = bcrypt.hashSync("123456", 10);
    const res = await db.run(
      "INSERT INTO verifiers (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
      ["theo", hash, "Theo Admin", "admin"]
    );
    verificator = { id: res.lastID };
  } else {
    // pastikan theo adalah admin
    await db.run(
      "UPDATE verifiers SET role = ?, name = ? WHERE username = ?",
      ["admin", "Theo Admin", "theo"]
    );
    verificator = await db.get("SELECT * FROM verifiers WHERE username = ?", ["theo"]);
  }

  // seed a default user for testing
  let userTest = await db.get("SELECT * FROM verifiers WHERE username = ?", [
    "user",
  ]);
  if (!userTest) {
    const hash = bcrypt.hashSync("123456", 10);
    await db.run(
      "INSERT INTO verifiers (username, password_hash, name, role) VALUES (?, ?, ?, ?)",
      ["user", hash, "Regular User", "user"]
    );
  }

  /* =======================
     DUMMY COUNTERS (LINKED)
  ======================== */
  await db.run(
    `
    INSERT OR IGNORE INTO counters (id, name, verificator_id)
    VALUES
      (1, 'Counter A', ?),
      (2, 'Counter B', ?)
  `,
    [verificator.id, verificator.id]
  );

  /* =======================
     TEST TIMEZONE
  ======================== */
  const now = await db.get("SELECT datetime('now','+7 hours') AS now");
  console.log("DB TIME (WIB):", now.now);

  return db;
}

module.exports = initDB();
