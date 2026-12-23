// Repair requests, and the comments that belong to a request.
const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['pending', 'in_progress', 'resolved', 'rejected'];

// A request together with the readable names the pages show (student, room, building, category).
const SELECT_REQUEST = `
  SELECT r.*, u.name AS student_name, rm.room_number, b.id AS building_id, b.name AS building_name,
         c.name AS category_name
  FROM requests r
  JOIN users u       ON u.id = r.user_id
  JOIN rooms rm      ON rm.id = r.room_id
  JOIN buildings b   ON b.id = rm.building_id
  JOIN categories c  ON c.id = r.category_id`;

const SELECT_COMMENT = `
  SELECT c.*, u.name AS author_name, u.role AS author_role
  FROM comments c JOIN users u ON u.id = c.user_id`;

router.use(requireAuth);

// Checks the request form. Returns { error } or { data } with clean values.
function readForm(body = {}) {
  const data = {
    title: String(body.title ?? '').trim(),
    description: String(body.description ?? '').trim(),
    priority: body.priority || 'medium',
    room_id: Number(body.room_id),
    category_id: Number(body.category_id),
  };
  if (!data.title || !data.description) return { error: 'Title and description are required' };
  if (data.title.length > 100) return { error: 'Title must be at most 100 characters' };
  if (!PRIORITIES.includes(data.priority)) return { error: 'Priority must be low, medium or high' };
  if (!db.prepare('SELECT id FROM rooms WHERE id = ?').get(data.room_id)) return { error: 'Please choose a valid room' };
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(data.category_id)) {
    return { error: 'Please choose a valid category' };
  }
  return { data };
}

// Returns the request if the current user may see it. Otherwise sends 404 and returns null.
// Students get 404 (not 403) for other people's requests, so they cannot tell the request exists.
function findVisible(req, res) {
  const request = db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(req.params.id);
  if (!request || (req.user.role !== 'admin' && request.user_id !== req.user.id)) {
    res.status(404).json({ error: 'Request not found' });
    return null;
  }
  return request;
}

// List with optional filters: ?status= &category_id= &building_id= &q= (keyword in title or description).
// Students only get their own requests; admins get everyone's.
router.get('/', (req, res) => {
  const where = [];
  const params = [];
  if (req.user.role !== 'admin') {
    where.push('r.user_id = ?');
    params.push(req.user.id);
  }
  if (req.query.status) {
    where.push('r.status = ?');
    params.push(req.query.status);
  }
  if (req.query.category_id) {
    where.push('r.category_id = ?');
    params.push(req.query.category_id);
  }
  if (req.query.building_id) {
    where.push('b.id = ?');
    params.push(req.query.building_id);
  }
  if (req.query.q) {
    where.push('(r.title LIKE ? OR r.description LIKE ?)');
    params.push(`%${req.query.q}%`, `%${req.query.q}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  res.json(db.prepare(`${SELECT_REQUEST} ${whereSql} ORDER BY r.created_at DESC, r.id DESC`).all(...params));
});

router.get('/:id', (req, res) => {
  const request = findVisible(req, res);
  if (request) res.json(request);
});

router.post('/', (req, res) => {
  const { error, data } = readForm(req.body);
  if (error) return res.status(400).json({ error });
  const { lastInsertRowid } = db
    .prepare('INSERT INTO requests (user_id, room_id, category_id, title, description, priority) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, data.room_id, data.category_id, data.title, data.description, data.priority);
  res.status(201).json(db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(lastInsertRowid));
});

// The student who filed it can edit it, but only while staff have not started on it.
router.put('/:id', (req, res) => {
  const request = findVisible(req, res);
  if (!request) return;
  if (request.user_id !== req.user.id) return res.status(403).json({ error: 'Only the student who filed it can edit it' });
  if (request.status !== 'pending') return res.status(409).json({ error: 'Only pending requests can be edited' });

  const { error, data } = readForm(req.body);
  if (error) return res.status(400).json({ error });
  db.prepare(`UPDATE requests SET room_id = ?, category_id = ?, title = ?, description = ?, priority = ?,
              updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(data.room_id, data.category_id, data.title, data.description, data.priority, request.id);
  res.json(db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(request.id));
});

// Staff move a request through Pending -> In progress -> Resolved / Rejected.
router.patch('/:id/status', requireAdmin, (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(', ')}` });
  const result = db.prepare('UPDATE requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Request not found' });
  res.json(db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(req.params.id));
});

// A student can cancel their own request while it is pending. An admin can delete any request.
router.delete('/:id', (req, res) => {
  const request = findVisible(req, res);
  if (!request) return;
  if (req.user.role !== 'admin' && request.status !== 'pending') {
    return res.status(409).json({ error: 'Only pending requests can be cancelled' });
  }
  db.prepare('DELETE FROM requests WHERE id = ?').run(request.id); // its comments go too (ON DELETE CASCADE)
  res.status(204).end();
});

router.get('/:id/comments', (req, res) => {
  if (!findVisible(req, res)) return;
  res.json(db.prepare(`${SELECT_COMMENT} WHERE c.request_id = ? ORDER BY c.created_at, c.id`).all(req.params.id));
});

router.post('/:id/comments', (req, res) => {
  const request = findVisible(req, res);
  if (!request) return;
  const content = String(req.body?.content ?? '').trim();
  if (!content) return res.status(400).json({ error: 'Comment cannot be empty' });
  const { lastInsertRowid } = db
    .prepare('INSERT INTO comments (request_id, user_id, content) VALUES (?, ?, ?)')
    .run(request.id, req.user.id, content);
  res.status(201).json(db.prepare(`${SELECT_COMMENT} WHERE c.id = ?`).get(lastInsertRowid));
});

module.exports = router;
