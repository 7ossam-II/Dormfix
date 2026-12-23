// User management. Every route here is for admins only.
const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const SELECT_USER = `SELECT u.id, u.name, u.email, u.role, u.is_blocked, u.created_at, COUNT(r.id) AS request_count
                     FROM users u LEFT JOIN requests r ON r.user_id = u.id`;

router.use(requireAuth, requireAdmin);

// Optional ?q= searches name and email.
router.get('/', (req, res) => {
  const q = `%${req.query.q ?? ''}%`;
  res.json(db.prepare(`${SELECT_USER} WHERE u.name LIKE ? OR u.email LIKE ? GROUP BY u.id ORDER BY u.id`).all(q, q));
});

// Change the role and/or block or unblock an account.
router.patch('/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'You cannot change your own account here' });

  const role = req.body?.role ?? user.role;
  const isBlocked = req.body?.is_blocked ?? user.is_blocked;
  if (!['student', 'admin'].includes(role)) return res.status(400).json({ error: 'Role must be student or admin' });

  db.prepare('UPDATE users SET role = ?, is_blocked = ? WHERE id = ?').run(role, isBlocked ? 1 : 0, user.id);
  res.json(db.prepare(`${SELECT_USER} WHERE u.id = ? GROUP BY u.id`).get(user.id));
});

// Deleting a user also deletes their requests and comments (ON DELETE CASCADE).
router.delete('/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.status(204).end();
});

module.exports = router;
