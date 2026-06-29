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
  seq INTEGER NOT NULL DEFAULT 0,  -- 🟡 DEPRECATED: akan dihapus di versi berikutnya. Gunakan id sebagai sequence.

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

    /* =======================
       ACTIVITY LOG — untuk Recent Activity
    ======================== */
    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tag_qr TEXT NOT NULL,
      whs_code TEXT NOT NULL,
      item_code TEXT NOT NULL,
      description TEXT DEFAULT '',
      activity_type TEXT NOT NULL,
      pcs INTEGER NOT NULL,
      m3 REAL NOT NULL,
      batch TEXT DEFAULT '',
      kualitas TEXT DEFAULT '',
      remark TEXT DEFAULT '',
      location_name TEXT DEFAULT '',
      verificator_name TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now','+7 hours'))
    );

    CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON activity_log(created_at DESC);

    /* =======================
       ACCESS LOG — untuk log akses tidak sah
    ======================== */
    CREATE TABLE IF NOT EXISTS access_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tag_qr TEXT NOT NULL,
      whs_code TEXT DEFAULT '',
      item_code TEXT DEFAULT '',
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      action TEXT NOT NULL DEFAULT 'UNAUTHORIZED SCAN',
      created_at DATETIME DEFAULT (datetime('now','+7 hours'))
    );

    /* =======================
       GENERATE HISTORY
    ======================== */
    CREATE TABLE IF NOT EXISTS generate_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      generated_by INTEGER NOT NULL,
      total_row INTEGER NOT NULL DEFAULT 0,
      total_tag INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now','+7 hours'))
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
     MIGRASI: normalisasi seq = id untuk record lama
  ======================== */
  const result = await db.run(`
    UPDATE sto_tags SET seq = id WHERE seq != id
  `);
  if (result.changes > 0) {
    console.log(`MIGRASI: ${result.changes} record sto_tags diset seq = id`);
  }

  /* =======================
     MIGRASI: update format tag_qr ke 5 digit
  ======================== */
  const mig2 = await db.run(`
    UPDATE sto_tags
    SET tag_qr = whs_code || '-' || item_code || '-' || SUBSTRING('00000' || id, -5)
    WHERE tag_qr != whs_code || '-' || item_code || '-' || SUBSTRING('00000' || id, -5)
      AND id > 0
  `);
  if (mig2.changes > 0) {
    console.log(`MIGRASI: ${mig2.changes} record tag_qr diupdate ke format 5 digit`);
  }

  /* =======================
     MIGRASI: tambah kolom recount untuk whs_digital
  ======================== */
  const recountColumns = [
    "first_count_pcs INTEGER",
    "first_count_m3 REAL",
    "recount_pcs INTEGER",
    "recount_m3 REAL",
    "recount_by INTEGER REFERENCES verifiers(id)",
    "recount_at DATETIME"
  ];
  for (const colDef of recountColumns) {
    try {
      await db.exec(`ALTER TABLE whs_digital ADD COLUMN ${colDef}`);
      console.log(`MIGRASI: kolom ${colDef.split(" ")[0]} ditambahkan`);
    } catch {
      // kolom sudah ada
    }
  }

  /* =======================
      MIGRASI: tambah kolom approval recount
  ======================== */
  const recountApprovalColumns = [
    "approval_status TEXT DEFAULT NULL",
    "recount_requested_by INTEGER REFERENCES verifiers(id)",
    "recount_requested_at DATETIME",
    "recount_admin_id INTEGER REFERENCES verifiers(id)",
    "recount_approved_by INTEGER REFERENCES verifiers(id)",
    "recount_approved_at DATETIME",
    "recount_rejected_by INTEGER REFERENCES verifiers(id)",
    "recount_rejected_at DATETIME"
  ];
  for (const colDef of recountApprovalColumns) {
    try {
      await db.exec(`ALTER TABLE sto_tags ADD COLUMN ${colDef}`);
      console.log(`MIGRASI: kolom ${colDef.split(" ")[0]} ditambahkan ke sto_tags`);
    } catch {
      // kolom sudah ada
    }
  }

  /* =======================
      MIGRASI: update status CLOSED → COMPLETED
  ======================== */
  const closedMig = await db.run(`
    UPDATE sto_tags SET status = 'COMPLETED' WHERE status = 'CLOSED'
  `);
  if (closedMig.changes > 0) {
    console.log(`MIGRASI: ${closedMig.changes} record sto_tags diupdate dari CLOSED ke COMPLETED`);
  }

  /* =======================
      MIGRASI: update status RECOUNT untuk data lama (jika ada)
  ======================== */
  const recountMig = await db.run(`
    UPDATE sto_tags
    SET status = 'RECOUNT'
    WHERE status = 'CLOSED'
      AND tag_qr IN (
        SELECT tag_qr FROM whs_digital WHERE recount_pcs IS NOT NULL
      )
  `);
  if (recountMig.changes > 0) {
    console.log(`MIGRASI: ${recountMig.changes} record sto_tags diset status = RECOUNT`);
  }

  /* =======================
     MIGRASI: seed default location dari layout SVG
  ======================== */
  const defaultLocations = [
    { code: "SATPAM", name: "SATPAM" },
    { code: "PRM", name: "PRM" },
    { code: "STAFING", name: "STAFING" },
    { code: "MUSHOLA", name: "MUSHOLA" },
    { code: "RISTIRAHAT", name: "R. ISTIRAHAT" },
    { code: "BEACUKAI", name: "BEA CUKAI" },
    { code: "LOGISTIK", name: "LOGISTIK" },
    { code: "PSM", name: "PSM" },
    { code: "KOLAM", name: "KOLAM" },
    { code: "REVISIVENEER", name: "REVISI VENEER" },
    { code: "TEPUNG", name: "TEPUNG" },
    { code: "PROD2", name: "PRODUKSI 2" },
    { code: "PROD3", name: "PRODUKSI 3" },
    { code: "PROD4", name: "PRODUKSI 4" },
    { code: "PROD5", name: "PRODUKSI 5" },
    { code: "GUDANGWHS", name: "GUDANG WHS" },
    { code: "GUDANGP5", name: "GUDANG P5" },
    { code: "FINISHING", name: "FINISHING" },
    { code: "QC", name: "QC" },
    { code: "RMP", name: "RMP" },
    { code: "TEKNIK", name: "TEKNIK" },
    { code: "INCOMING", name: "INCOMING" },
    { code: "P4", name: "P4" },
    { code: "KEDIA", name: "KEDI A" },
    { code: "KEDIB", name: "KEDI B" },
    { code: "BOILER", name: "BOILER" },
    { code: "KM", name: "KM" }
  ];

  let seededCount = 0;
  for (const loc of defaultLocations) {
    const existing = await db.get(`SELECT id FROM located WHERE loc_code = ?`, [loc.code]);
    if (!existing) {
      await db.run(`INSERT INTO located (loc_code, loc_name) VALUES (?, ?)`, [loc.code, loc.name]);
      seededCount++;
    }
  }
  if (seededCount > 0) {
    console.log(`MIGRASI: ${seededCount} default location berhasil ditambahkan`);
  }

  /* =======================
     TEST TIMEZONE
  ======================== */
  const now = await db.get("SELECT datetime('now','+7 hours') AS now");
  console.log("DB TIME (WIB):", now.now);

  return db;
}

module.exports = initDB();
