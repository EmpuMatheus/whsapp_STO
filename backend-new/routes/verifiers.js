// backend/routes/verifiers.js
const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
const bcrypt = require('bcrypt');

// LIST ALL
router.get('/', async (req, res) => {
  try {
    const db = await dbPromise;
    const rows = await db.all('SELECT id, username, name FROM verifiers ORDER BY id');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET ONE
router.get('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const row = await db.get('SELECT id, username, name FROM verifiers WHERE id = ?', req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// CREATE
router.post('/', async (req, res) => {
  try {
    const db = await dbPromise;
    const { username, password, name } = req.body;
    if (!username || !password || !name) return res.status(400).json({ error: 'username, password and name required' });

    const hash = bcrypt.hashSync(password, 10);
    await db.run('INSERT INTO verifiers (username, password_hash, name) VALUES (?,?,?)', [username, hash, name]);
    res.json({ ok: true });
  } catch (e) {
    // unique username violation handling for sqlite
    if (e.message && e.message.includes('UNIQUE')) return res.status(400).json({ error: 'username already exists' });
    res.status(500).json({ error: e.message });
  }
});

// UPDATE
router.put('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const { username, password, name } = req.body;

    // Fetch existing to ensure exists
    const existing = await db.get('SELECT * FROM verifiers WHERE id = ?', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    // Build update parts
    const updates = [];
    const params = [];

    if (username) { updates.push('username = ?'); params.push(username); }
    if (name) { updates.push('name = ?'); params.push(name); }
    if (password && String(password).trim() !== '') {
      const hash = bcrypt.hashSync(password, 10);
      updates.push('password_hash = ?');
      params.push(hash);
    }

    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

    params.push(req.params.id);
    const sql = `UPDATE verifiers SET ${updates.join(', ')} WHERE id = ?`;
    await db.run(sql, params);

    res.json({ ok: true });
  } catch (e) {
    if (e.message && e.message.includes('UNIQUE')) return res.status(400).json({ error: 'username already exists' });
    res.status(500).json({ error: e.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    // confirm exists
    const existing = await db.get('SELECT * FROM verifiers WHERE id = ?', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });

    await db.run('DELETE FROM verifiers WHERE id = ?', req.params.id);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
