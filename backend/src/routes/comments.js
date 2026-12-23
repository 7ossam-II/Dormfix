// Deleting a comment. Listing and adding comments live under /api/requests/:id/comments.
const router = require('express').Router();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

// The author can delete their own comment; an admin can delete any comment.
router.delete('/:id', requireAuth, (req, res) => {
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);
  if (!comment) return res.status(404).json({ error: 'Comment not found' });
  if (req.user.role !== 'admin' && comment.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own comments' });
  }
  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.status(204).end();
});

module.exports = router;
