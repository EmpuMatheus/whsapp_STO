const express = require("express");
const router = express.Router();
const dbPromise = require("../db");
const auth = require("../middleware/authMiddleware"); // ✅ tambah ini

/* =====================================================
   GET STO TAG BY QR
===================================================== */
router.get("/by-qr/:tag", async (req, res) => {
  try {
    const db = await dbPromise;
    const tag_qr = req.params.tag;

    const row = await db.get(
      `
      SELECT 
        s.*,
        c.name as counter_name,
        v.name as verificator_name,
        l.loc_name,
        l.loc_code
      FROM sto_tags s
      LEFT JOIN counters c ON s.counter_id = c.id
      LEFT JOIN verifiers v ON s.verificator_id = v.id
      LEFT JOIN located l ON s.located_id = l.id
      WHERE s.tag_qr = ?
      `,
      [tag_qr]
    );

    if (!row) {
      return res.status(404).json({ error: "Tag tidak ditemukan" });
    }

    if (row.status === "CLOSED") {
      return res.status(400).json({ error: "Tag sudah digunakan" });
    }

    res.json(row);

  } catch (err) {
    console.error("GET TAG BY QR ERROR:", err);
    res.status(500).json({ error: "Gagal mengambil data tag" });
  }
});

/* =====================================================
   GET MY STO TAGS (FIXED 🔥)
===================================================== */
router.get("/my", auth, async (req, res) => {
  try {
    const db = await dbPromise;

    const verificator_id = req.user.id; // ✅ dari login

    const rows = await db.all(
      `
      SELECT 
        s.id,
        s.tag_qr,

        COALESCE(ioh.description, '-') AS description,

        c.name as counter_name,
        l.loc_name as location_name,

        s.status,
        s.created_at,
        s.scanned_at

      FROM sto_tags s

      LEFT JOIN item_on_hand ioh
        ON TRIM(ioh.item_code) = TRIM(s.item_code)
       AND TRIM(ioh.whs_code) = TRIM(s.whs_code)

      LEFT JOIN counters c ON s.counter_id = c.id
      LEFT JOIN located l ON s.located_id = l.id

      WHERE s.verificator_id = ?
      ORDER BY s.created_at DESC
      `,
      [verificator_id]
    );

    res.json(rows);

  } catch (err) {
    console.error("GET MY TAGS ERROR:", err);
    res.status(500).json({
      error: "Failed load tags",
      detail: err.message
    });
  }
});

/* =====================================================
   GENERATE STO TAG
===================================================== */
router.post("/generate", async (req, res) => {
  try {
    const db = await dbPromise;

    const {
      whs_code,
      item_code,
      start_seq,
      end_seq,
      verificator_id,
      counter_id,
      located_id
    } = req.body;

    const start = parseInt(start_seq);
    const end = parseInt(end_seq);

    if (!whs_code || !item_code) {
      return res.status(400).json({
        error: "Warehouse & Item wajib"
      });
    }

    if (!verificator_id || !counter_id) {
      return res.status(400).json({
        error: "Verificator & Counter wajib"
      });
    }

    if (isNaN(start) || isNaN(end) || start > end) {
      return res.status(400).json({
        error: "Range seq tidak valid"
      });
    }

    await db.exec("BEGIN TRANSACTION");

    for (let i = start; i <= end; i++) {
      const seqPad = String(i).padStart(3, "0");
      const tagQr = `${whs_code}-${item_code}-${seqPad}`;

      await db.run(
        `
        INSERT OR IGNORE INTO sto_tags (
          whs_code,
          item_code,
          seq,
          tag_qr,
          verificator_id,
          counter_id,
          located_id,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')
        `,
        [
          whs_code,
          item_code,
          i,
          tagQr,
          verificator_id,
          counter_id,
          located_id || null
        ]
      );
    }

    await db.exec("COMMIT");

    res.json({
      success: true,
      total: end - start + 1
    });

  } catch (err) {
    console.error("GENERATE STO TAG ERROR:", err);

    try {
      const db = await dbPromise;
      await db.exec("ROLLBACK");
    } catch {}

    res.status(500).json({
      error: "Failed generate STO tags",
      detail: err.message
    });
  }
});

/* =====================================================
   UPDATE STATUS → SCANNED
===================================================== */
router.put("/scan-by-tag", async (req, res) => {
  try {
    const db = await dbPromise;
    const { tag_qr } = req.body;

    await db.run(
      `
      UPDATE sto_tags
      SET status = 'SCANNED',
          scanned_at = datetime('now','+7 hours')
      WHERE tag_qr = ?
      `,
      [tag_qr]
    );

    res.json({ success: true });

  } catch (err) {
    console.error("SCAN ERROR:", err);
    res.status(500).json({
      error: "Failed update scan"
    });
  }
});

module.exports = router;