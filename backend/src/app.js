// Builds the Express app: JSON body parsing, the API routes, and error handling.
const express = require('express');

const app = express();
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/buildings', require('./routes/buildings'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/users', require('./routes/users'));
app.use('/api/stats', require('./routes/stats'));

// Any other /api path does not exist.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Last stop for errors thrown inside a route.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (/UNIQUE constraint/.test(err.message)) return res.status(409).json({ error: 'This item already exists' });
  if (/FOREIGN KEY constraint/.test(err.message)) {
    return res.status(409).json({ error: 'This item is still used by other records and cannot be removed' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

module.exports = app;
