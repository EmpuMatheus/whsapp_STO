// routes/myStoTags.js
const express = require("express");
const router = express.Router();
const dbPromise = require("../db");
const auth = require("../middleware/authMiddleware");

/* ===============================
   GET MY STO TAGS
================================ */
router.get("/", auth, async (req, res) => {
  try {
    const db = await dbPromise;

    const rows = await db.all(
      `
      SELECT
        w.id,
        w.tag_qr,
        w.whs_code,
        w.item_code,
        w.description,
        w.count_pcs,
        ROUND(w.count_m3, 4) AS count_m3,
        w.batch,
        w.lokasi,
        w.kualitas,
        w.remark,
        w.created_at,

        c.name AS counter_name,
        v.name AS verificator_name

      FROM whs_digital w
      LEFT JOIN counters c ON c.id = w.counter_id
      LEFT JOIN verifiers v ON v.id = w.verificator_id
      WHERE w.verificator_id = ?
      ORDER BY w.created_at DESC
      `,
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    console.error("My STO Tags error:", err);
    res.status(500).json({ error: "Failed load My STO Tags" });
  }
});

/* ===============================
   UPDATE (RECOUNT)
   FORMAT REMARK:
   
================================ */
router.put("/:id", auth, async (req, res) => {
  try {
    const { count_pcs, lokasi, kualitas } = req.body;
    if (!count_pcs) {
      return res.status(400).json({ error: "count_pcs required" });
    }

    const db = await dbPromise;

    /* ===============================
       AMBIL DATA STO LAMA
    ================================ */
    const old = await db.get(
      `
      SELECT
        w.count_pcs,
        w.item_code,
        w.whs_code,
        ioh.onhand_qty_pcs,
        ioh.bvolume
      FROM whs_digital w
      LEFT JOIN item_on_hand ioh
        ON ioh.item_code = w.item_code
       AND ioh.whs_code  = w.whs_code
      WHERE w.id = ?
        AND w.verificator_id = ?
      `,
      [req.params.id, req.user.id]
    );

    if (!old) {
      return res.status(403).json({ error: "Not allowed" });
    }

    /* ===============================
       HITUNG NILAI LAMA
    ================================ */
    const oldPcs = Number(old.count_pcs);
    const onhand = Number(old.onhand_qty_pcs || 0);
    const oldSelisih = oldPcs - onhand;

    /* ===============================
       HITUNG M3 BARU
    ================================ */
    const pcsBaru = Number(count_pcs);
    const bvolume = Number(old.bvolume || 0);
    const count_m3 = pcsBaru * bvolume;

    /* ===============================
       FORMAT REMARK
    ================================ */
    const remark = `before: ${oldPcs} status:RECOUNT `;

    /* ===============================
       UPDATE STO
    ================================ */
    await db.run(
      `
      UPDATE whs_digital
      SET
        count_pcs = ?,
        count_m3  = ?,
        lokasi    = ?,
        kualitas  = ?,
        remark    = ?,
        created_at = datetime('now','+7 hours')
      WHERE id = ?
        AND verificator_id = ?
      `,
      [
        pcsBaru,
        count_m3,
        lokasi || old.lokasi,
        kualitas || old.kualitas,
        remark,
        req.params.id,
        req.user.id
      ]
    );

    res.json({ ok: true });

  } catch (err) {
    console.error("Update recount error:", err);
    res.status(500).json({ error: "Failed update STO" });
  }
});

module.exports = router;
