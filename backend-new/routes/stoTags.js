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
   GENERATE STO TAG — menggunakan ID database sebagai sequence
===================================================== */
router.post("/generate", async (req, res) => {
  try {
    const db = await dbPromise;

    const {
      whs_code,
      item_code,
      jumlah_tag,
      verificator_id,
      counter_id,
      located_id
    } = req.body;

    const count = parseInt(jumlah_tag);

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

    if (isNaN(count) || count < 1) {
      return res.status(400).json({
        error: "Jumlah tag tidak valid"
      });
    }

    const createdTags = [];
    const prefix = Date.now().toString(36);

    await db.exec("BEGIN TRANSACTION");

    for (let i = 0; i < count; i++) {
      const tempTag = `__TEMP__${prefix}_${i}`;

      const result = await db.run(
        `
        INSERT INTO sto_tags (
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
          0,
          tempTag,
          verificator_id,
          counter_id,
          located_id || null
        ]
      );

      const newId = result.lastID;

      if (!newId) {
        throw new Error(`lastID为空 — insert gagal untuk iterasi ke-${i}`);
      }

      const seqPad = String(newId).padStart(5, "0");
      const tagQr = `${whs_code}-${item_code}-${seqPad}`;

      const updateResult = await db.run(
        `
        UPDATE sto_tags
        SET tag_qr = ?,
            seq    = ?
        WHERE id = ?
        `,
        [tagQr, newId, newId]
      );

      if (updateResult.changes !== 1) {
        console.error(`UPDATE tag_qr warning: id=${newId}, changes=${updateResult.changes}`);
      }

      createdTags.push({
        id: newId,
        tag_qr: tagQr
      });
    }

    await db.exec("COMMIT");

    console.log(`GENERATE OK: ${count} tag for ${whs_code}-${item_code}, IDs ${createdTags[0]?.id}..${createdTags[createdTags.length-1]?.id}`);

    res.json({
      success: true,
      total: count,
      tags: createdTags
    });

  } catch (err) {
    console.error("=== GENERATE STO TAG ERROR ===");
    console.error("Message:", err.message);
    console.error("Stack:", err.stack);

    try {
      const db = await dbPromise;
      await db.exec("ROLLBACK");
      console.log("ROLLBACK sukses setelah error");
    } catch (rbErr) {
      console.error("ROLLBACK gagal:", rbErr.message);
    }

    res.status(500).json({
      success: false,
      error: err.message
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