// Rooms inside the buildings. Everyone logged in can read them; only admins can change them.
const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const SELECT_ROOM = `SELECT r.*, b.name AS building_name FROM rooms r JOIN buildings b ON b.id = r.building_id`;

router.use(requireAuth);

// Optional ?building_id= to get the rooms of one building.
router.get('/', (req, res) => {
  if (req.query.building_id) {
    return res.json(db.prepare(`${SELECT_ROOM} WHERE r.building_id = ? ORDER BY r.room_number`).all(req.query.building_id));
  }
  res.json(db.prepare(`${SELECT_ROOM} ORDER BY b.name, r.room_number`).all());
});

// Checks the room form. Returns an error message, or null when it is fine.
function checkRoom(body = {}) {
  if (!String(body.room_number ?? '').trim()) return 'Room number is required';
  if (!db.prepare('SELECT id FROM buildings WHERE id = ?').get(body.building_id)) return 'Please choose a valid building';
  return null;
}

router.post('/', requireAdmin, (req, res) => {
  const error = checkRoom(req.body);
  if (error) return res.status(400).json({ error });
  const { lastInsertRowid } = db
    .prepare('INSERT INTO rooms (building_id, room_number) VALUES (?, ?)')
    .run(req.body.building_id, String(req.body.room_number).trim());
  res.status(201).json(db.prepare(`${SELECT_ROOM} WHERE r.id = ?`).get(lastInsertRowid));
});

router.put('/:id', requireAdmin, (req, res) => {
  const error = checkRoom(req.body);
  if (error) return res.status(400).json({ error });
  const result = db
    .prepare('UPDATE rooms SET building_id = ?, room_number = ? WHERE id = ?')
    .run(req.body.building_id, String(req.body.room_number).trim(), req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Room not found' });
  res.json(db.prepare(`${SELECT_ROOM} WHERE r.id = ?`).get(req.params.id));
});

// Fails with 409 while a request still points to this room.
router.delete('/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM rooms WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Room not found' });
  res.status(204).end();
});

module.exports = router;
