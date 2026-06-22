const express = require("express");
const router = express.Router();
const dbPromise = require("../db");
const auth = require("../middleware/authMiddleware");

/**
 * GET /api/dashboard/sto — STO vs On Hand comparison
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
      GROUP BY ioh.whs_code, ioh.item_code, ioh.description
      ORDER BY ioh.whs_code, ioh.item_code
    `);

    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed load dashboard STO", detail: e.message });
  }
});

/**
 * GET /api/dashboard/summary — Dashboard utama STO BBP
 * Mengembalikan data statistik dalam satu request.
 */
router.get("/summary", auth, async (req, res) => {
  try {
    const db = await dbPromise;

    const [
      tagStats,
      userStats,
      warehouseStats,
      recentActivity,
      users,
      warehouses
    ] = await Promise.all([

      /* ── Tag Stats ── */
      db.get(`
        SELECT
          COUNT(*) AS total_tags,
          SUM(CASE WHEN s.status = 'CLOSED' THEN 1 ELSE 0 END) AS completed_tags,
          SUM(CASE WHEN s.status = 'OPEN' THEN 1 ELSE 0 END) AS open_tags
        FROM sto_tags s
      `),

      /* ── Progress Per User ── */
      db.all(`
        SELECT
          v.id AS user_id,
          v.name AS user_name,
          COUNT(s.id) AS total,
          SUM(CASE WHEN s.status = 'CLOSED' THEN 1 ELSE 0 END) AS completed
        FROM verifiers v
        LEFT JOIN sto_tags s ON s.verificator_id = v.id
        GROUP BY v.id, v.name
        HAVING total > 0
        ORDER BY completed DESC
      `),

      /* ── Progress Per Warehouse ── */
      db.all(`
        SELECT
          s.whs_code,
          COUNT(s.id) AS total,
          SUM(CASE WHEN s.status = 'CLOSED' THEN 1 ELSE 0 END) AS completed
        FROM sto_tags s
        GROUP BY s.whs_code
        ORDER BY completed DESC
      `),

      /* ── Recent Activity (20 latest) ── */
      db.all(`
        SELECT
          w.id,
          w.tag_qr,
          w.whs_code,
          w.item_code,
          w.description,
          w.count_pcs,
          w.batch,
          w.kualitas,
          w.remark,
          c.name AS counter_name,
          v.name AS verificator_name,
          l.loc_name AS location_name,
          w.created_at
        FROM whs_digital w
        LEFT JOIN counters c ON c.id = w.counter_id
        LEFT JOIN verifiers v ON v.id = w.verificator_id
        LEFT JOIN located l ON l.id = w.located_id
        ORDER BY w.created_at DESC
        LIMIT 20
      `),

      /* ── Total Users ── */
      db.get(`SELECT COUNT(*) AS count FROM verifiers`),

      /* ── Total Warehouses ── */
      db.get(`SELECT COUNT(*) AS count FROM warehouse_master`)
    ]);

    const stats = {
      total_tags: tagStats?.total_tags || 0,
      completed_tags: tagStats?.completed_tags || 0,
      open_tags: tagStats?.open_tags || 0,
      progress_pct: tagStats?.total_tags > 0
        ? Math.round(((tagStats?.completed_tags || 0) / tagStats.total_tags) * 100)
        : 0,
      total_users: users?.count || 0,
      total_warehouses: warehouses?.count || 0
    };

    const perUser = (userStats || []).map(u => ({
      user_id: u.user_id,
      user_name: u.user_name,
      total: u.total,
      completed: u.completed,
      progress_pct: u.total > 0 ? Math.round((u.completed / u.total) * 100) : 0
    }));

    const perWarehouse = (warehouseStats || []).map(w => ({
      whs_code: w.whs_code,
      total: w.total,
      completed: w.completed,
      progress_pct: w.total > 0 ? Math.round((w.completed / w.total) * 100) : 0
    }));

    res.json({
      stats,
      per_user: perUser,
      per_warehouse: perWarehouse,
      recent: recentActivity || []
    });

  } catch (e) {
    console.error("DASHBOARD SUMMARY ERROR:", e);
    res.status(500).json({ error: "Failed load dashboard summary", detail: e.message });
  }
});

module.exports = router;
