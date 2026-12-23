// JWT helpers: create a token at login, and check it on every protected route.
const jwt = require('jsonwebtoken');
const db = require('../db');

// In production set JWT_SECRET in the environment. The fallback is only for local development.
const JWT_SECRET = process.env.JWT_SECRET || 'dormfix-local-dev-secret';

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
}

// Reads "Authorization: Bearer <token>", checks it, and puts the logged-in user on req.user.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in first' });

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Your session has expired, please log in again' });
  }

  // Load the user from the database each time, so a blocked or deleted account loses access at once.
  const user = db.prepare('SELECT id, name, email, role, is_blocked FROM users WHERE id = ?').get(payload.id);
  if (!user) return res.status(401).json({ error: 'This account no longer exists' });
  if (user.is_blocked) return res.status(403).json({ error: 'This account is blocked' });

  req.user = user;
  next();
}

// Use after requireAuth on routes only staff may call.
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can do this' });
  next();
}

module.exports = { signToken, requireAuth, requireAdmin };
