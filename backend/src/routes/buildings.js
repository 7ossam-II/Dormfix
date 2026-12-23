// Dormitory buildings. Everyone logged in can read them; only admins can change them.
const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', (req, res) => {
  res.json(db.prepare(`SELECT b.*, COUNT(r.id) AS room_count
                       FROM buildings b LEFT JOIN rooms r ON r.building_id = b.id
                       GROUP BY b.id ORDER BY b.name`).all());
});

router.post('/', requireAdmin, (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'Building name is required' });
  const { lastInsertRowid } = db.prepare('INSERT INTO buildings (name) VALUES (?)').run(name);
  res.status(201).json(db.prepare('SELECT * FROM buildings WHERE id = ?').get(lastInsertRowid));
});

router.put('/:id', requireAdmin, (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'Building name is required' });
  const result = db.prepare('UPDATE buildings SET name = ? WHERE id = ?').run(name, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Building not found' });
  res.json(db.prepare('SELECT * FROM buildings WHERE id = ?').get(req.params.id));
});

// Fails with 409 while the building still has rooms (foreign key ON DELETE RESTRICT).
router.delete('/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM buildings WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Building not found' });
  res.status(204).end();
});

module.exports = router;
