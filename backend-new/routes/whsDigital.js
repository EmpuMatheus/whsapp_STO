const express = require("express");
const router = express.Router();
const dbPromise = require("../db");

/* ===============================
   SAVE WHS DIGITAL
================================ */
router.post("/", async (req, res) => {
  const {
    tag_qr,
    qty_pcs,
    remark
  } = req.body;

  if (!tag_qr) {
    return res.status(400).json({ error: "Tag QR wajib diisi" });
  }

  const db = await dbPromise;

  try {
    await db.run("BEGIN");

    // insert WHS Digital
    await db.run(`
      INSERT INTO whsdigital (
        tag_qr,
        qty_pcs,
        remark,
        created_at
      ) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `, [tag_qr, qty_pcs || 0, remark || ""]);

    // update STO TAG → CLOSED
    await db.run(`
      UPDATE sto_tags
      SET status = 'CLOSED'
      WHERE tag_qr = ?
    `, [tag_qr]);

    await db.run("COMMIT");

    res.json({ ok: true });

  } catch (err) {
    await db.run("ROLLBACK");
    res.status(500).json({
      error: "Gagal simpan WHS Digital",
      detail: err.message
    });
  }
});

module.exports = router;
