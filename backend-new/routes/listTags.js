const express = require("express");
const router = express.Router();
const dbPromise = require("../db")
const auth = require("../middleware/authMiddleware"); 


/* =====================================================
   GET LIST STO TAGS + AUTO UPDATE STATUS
===================================================== */
router.get("/", auth, async (req, res) => {
  try {
    const db = await dbPromise;

    // 🔥 AUTO CLOSE TAG YANG SUDAH DISCAN
    await db.run(`
      UPDATE sto_tags
      SET status = 'CLOSED'
      WHERE tag_qr IN (
        SELECT tag_qr FROM whs_digital
      )
    `);

    const rows = await db.all(`
      SELECT
        s.id,
        s.tag_qr,
        s.status,
        s.created_at,

        v.name AS verificator,
        c.name AS counter,
        l.loc_code AS located_code,
        l.loc_name AS located_name

      FROM sto_tags s
      LEFT JOIN verifiers v ON v.id = s.verificator_id
      LEFT JOIN counters c ON c.id = s.counter_id
      LEFT JOIN located l ON l.id = s.located_id

      ORDER BY s.created_at DESC
    `);

    res.json(rows);

  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: "Failed get STO tags",
      detail: e.message
    });
  }
});

module.exports = router;