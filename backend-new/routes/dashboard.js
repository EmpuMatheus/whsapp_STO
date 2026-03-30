const express = require("express");
const router = express.Router();
const dbPromise = require("../db");
const auth = require("../middleware/authMiddleware");

/**
 * GET /api/dashboard/sto
 * Dashboard STO vs On Hand
 */
router.get("/sto", auth, async (req, res) => {
  try {
    const db = await dbPromise;

    const rows = await db.all(`
      SELECT
        ioh.whs_code,
        ioh.item_code,
        ioh.description,

        SUM(ioh.onhand_qty_pcs) AS onhand_qty_pcs,
        SUM(wd.count_pcs) AS sto_pcs,
        SUM(wd.count_pcs) - SUM(ioh.onhand_qty_pcs) AS selisih
      FROM whs_digital wd
      INNER JOIN item_on_hand ioh
        ON ioh.item_code = wd.item_code
       AND ioh.whs_code = wd.whs_code
      GROUP BY
        ioh.whs_code,
        ioh.item_code,
        ioh.description
      ORDER BY
        ioh.whs_code,
        ioh.item_code
    `);

    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({
      error: "Failed load dashboard STO",
      detail: e.message
    });
  }
});


module.exports = router;
