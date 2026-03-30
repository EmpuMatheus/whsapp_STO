const express = require("express");
const router = express.Router();
const dbPromise = require("../db");

/* =====================================================
   GET ALL LOCATED
   GET /api/located
===================================================== */
router.get("/", async (req, res) => {
  try {
    const db = await dbPromise;

    const rows = await db.all(`
      SELECT
        id,
        loc_code,
        loc_name
      FROM located
      ORDER BY loc_code
    `);

    res.json(rows);
  } catch (e) {
    console.error("GET LOCATED ERROR:", e);
    res.status(500).json({ error: e.message });
  }
});

/* =====================================================
   ADD LOCATED
   POST /api/located
===================================================== */
router.post("/", async (req, res) => {
  const { loc_code, loc_name } = req.body;

  if (!loc_code || !loc_name) {
    return res.status(400).json({
      error: "loc_code & loc_name wajib diisi"
    });
  }

  try {
    const db = await dbPromise;

    await db.run(
      `
      INSERT INTO located (loc_code, loc_name)
      VALUES (?, ?)
      `,
      [loc_code.trim(), loc_name.trim()]
    );

    res.json({ ok: true });
  } catch (e) {
    console.error("ADD LOCATED ERROR:", e);

    if (e.message.includes("UNIQUE")) {
      return res.status(400).json({
        error: "Kode lokasi sudah ada"
      });
    }

    res.status(500).json({ error: e.message });
  }
});

/* =====================================================
   DELETE LOCATED
   DELETE /api/located/:id
===================================================== */
router.delete("/:id", async (req, res) => {
  try {
    const db = await dbPromise;
    await db.run("DELETE FROM located WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error("DELETE LOCATED ERROR:", e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
