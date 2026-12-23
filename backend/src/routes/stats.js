// Numbers for the admin dashboard and its charts.
const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/', requireAuth, requireAdmin, (req, res) => {
  res.json({
    totalRequests: db.prepare('SELECT COUNT(*) AS n FROM requests').get().n,
    totalStudents: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").get().n,
    byStatus: db.prepare('SELECT status AS name, COUNT(*) AS value FROM requests GROUP BY status').all(),
    byCategory: db.prepare(`SELECT c.name, COUNT(r.id) AS value
                            FROM categories c LEFT JOIN requests r ON r.category_id = c.id
                            GROUP BY c.id ORDER BY value DESC, c.name`).all(),
  });
});

module.exports = router;
