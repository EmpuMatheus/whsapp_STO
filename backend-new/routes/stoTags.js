const express = require("express");
const router = express.Router();
const db = require("../db");

/* =====================================================
   GENERATE STO TAG
   POST /api/sto-tags/generate
===================================================== */
router.post("/generate", async (req, res) => {
  try {
    const {
      whs_code,
      item_code,
      start_seq,
      end_seq,
      verificator_id,
      counter_id,
      located_id
    } = req.body;

    if (!whs_code || !item_code) {
      return res.status(400).json({ error: "Warehouse & Item wajib" });
    }

    if (!verificator_id || !counter_id) {
      return res.status(400).json({ error: "Verificator & Counter wajib" });
    }

    if (!start_seq || !end_seq || start_seq > end_seq) {
      return res.status(400).json({ error: "Range seq tidak valid" });
    }

    const stmt = db.prepare(`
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
    `);

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");

      for (let i = start_seq; i <= end_seq; i++) {
        const seqPad = String(i).padStart(3, "0");
        const tagQr = `${whs_code}-${item_code}-${seqPad}`;

        stmt.run(
          whs_code,
          item_code,
          i,
          tagQr,
          verificator_id,
          counter_id,
          located_id || null
        );
      }

      stmt.finalize();
      db.run("COMMIT");
    });

    res.json({
      success: true,
      total: end_seq - start_seq + 1
    });

  } catch (err) {
    console.error("GENERATE STO TAG ERROR:", err);
    res.status(500).json({
      error: "Failed generate STO tags",
      detail: err.message
    });
  }
});

module.exports = router;
