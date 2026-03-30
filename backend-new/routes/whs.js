/**
 * GET /api/whs
 * Ambil semua data WHS Digital
 */
router.get('/', auth, async (req, res) => {
  try {
    const db = await dbPromise;

    const rows = await db.all(`
      SELECT
        w.id,
        w.tag_qr,
        w.whs_code,
        w.item_code,
        w.description,
        w.count_pcs,
        w.count_m3,
        w.batch,
        c.name AS counter_name,
        v.name AS verificator,
        w.created_at
      FROM whs_digital w
      LEFT JOIN counters c ON c.id = w.counter_id
      LEFT JOIN verificators v ON v.id = w.verificator_id
      ORDER BY w.created_at DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Gagal mengambil data WHS Digital'
    });
  }
  // sebelum insert whs_digital
const tag = await db.get(
  `SELECT * FROM sto_tags WHERE tag_qr = ?`,
  [tag_qr]
);

if (!tag) {
  return res.status(400).json({ error: "Tag tidak terdaftar" });
}

if (tag.verifier_id !== req.user.id) {
  return res.status(403).json({ error: "Tag bukan untuk Anda" });
}

if (tag.status === "SCANNED") {
  return res.status(400).json({ error: "Tag sudah diinput" });
}

await db.run(
  `UPDATE sto_tags
   SET status='SCANNED', scanned_at=CURRENT_TIMESTAMP
   WHERE tag_qr = ?`,
  [tag_qr]
);


});
