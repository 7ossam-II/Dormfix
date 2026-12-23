// Unit tests for the DormFix API (run with: npm test).
// Each run uses a fresh in-memory database filled with the demo data, so the real database is never touched.
process.env.DB_FILE = ':memory:';

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

let adminToken;
let aminaToken; // student, owns requests 1, 2 and 5
let lucasToken; // student, owns requests 3 and 4

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function login(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
}

before(async () => {
  adminToken = await login('admin@dormfix.com', 'Admin@123');
  aminaToken = await login('amina@dormfix.com', 'Student@123');
  lucasToken = await login('lucas@dormfix.com', 'Student@123');
});

test('UT-01 register saves a bcrypt hash, never the plain password', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test Student', email: 'test@dormfix.com', password: 'secret123' });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, 'student');
  assert.equal(res.body.user.password, undefined);

  const saved = db.prepare('SELECT password FROM users WHERE email = ?').get('test@dormfix.com');
  assert.notEqual(saved.password, 'secret123');
  assert.match(saved.password, /^\$2[aby]\$/); // bcrypt hashes start with $2a$, $2b$ or $2y$
});

test('UT-02 login with a wrong password returns 401', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'amina@dormfix.com', password: 'wrong' });
  assert.equal(res.status, 401);
  assert.equal(res.body.token, undefined);
});

test('UT-03 a protected route without a token returns 401', async () => {
  const res = await request(app).get('/api/requests');
  assert.equal(res.status, 401);
});

test('UT-04 a student cannot call admin routes (403)', async () => {
  const users = await request(app).get('/api/users').set(auth(aminaToken));
  const status = await request(app).patch('/api/requests/2/status').set(auth(aminaToken)).send({ status: 'resolved' });
  assert.equal(users.status, 403);
  assert.equal(status.status, 403);
});

test('UT-05 a student only sees their own requests', async () => {
  const list = await request(app).get('/api/requests').set(auth(aminaToken));
  assert.equal(list.status, 200);
  assert.ok(list.body.length > 0);
  assert.ok(list.body.every((r) => r.student_name === 'Amina Yusuf'));

  const someoneElses = await request(app).get('/api/requests/3').set(auth(aminaToken));
  assert.equal(someoneElses.status, 404);
});

test('UT-06 filtering by status and keyword returns only matching requests', async () => {
  const res = await request(app).get('/api/requests?status=pending&q=wi-fi').set(auth(adminToken));
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((r) => r.title), ['No Wi-Fi in the room']);
});

test('UT-07 creating a request without a title returns 400', async () => {
  const res = await request(app)
    .post('/api/requests')
    .set(auth(aminaToken))
    .send({ title: '', description: 'Broken window', room_id: 6, category_id: 6 });
  assert.equal(res.status, 400);
});

test('UT-08 a student cannot edit a request that staff already started (409)', async () => {
  // Request 1 is "in_progress" in the demo data.
  const res = await request(app)
    .put('/api/requests/1')
    .set(auth(aminaToken))
    .send({ title: 'Changed', description: 'Changed', room_id: 6, category_id: 1 });
  assert.equal(res.status, 409);
});

test('UT-09 an admin can move a request to resolved', async () => {
  const res = await request(app).patch('/api/requests/4/status').set(auth(adminToken)).send({ status: 'resolved' });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'resolved');
});

test('UT-10 a building that still has rooms cannot be deleted (foreign key, 409)', async () => {
  const res = await request(app).delete('/api/buildings/1').set(auth(adminToken));
  assert.equal(res.status, 409);
  assert.ok(db.prepare('SELECT id FROM buildings WHERE id = 1').get());
});

test('UT-11 a blocked student is locked out at once', async () => {
  const block = await request(app).patch('/api/users/3').set(auth(adminToken)).send({ is_blocked: true });
  assert.equal(block.status, 200);

  const oldToken = await request(app).get('/api/requests').set(auth(lucasToken));
  const newLogin = await request(app).post('/api/auth/login').send({ email: 'lucas@dormfix.com', password: 'Student@123' });
  assert.equal(oldToken.status, 403);
  assert.equal(newLogin.status, 403);
});
