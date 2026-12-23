// Opens the SQLite database. On the first start it also creates the tables and the demo data.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const seed = require('./seed');

const DB_FILE = process.env.DB_FILE || path.join(__dirname, '..', 'dormfix.db');
const SCHEMA_FILE = path.join(__dirname, '..', '..', 'database', 'schema.sql');

const isNew = DB_FILE === ':memory:' || !fs.existsSync(DB_FILE);
const db = new DatabaseSync(DB_FILE);

// SQLite ignores foreign keys unless this is switched on for the connection.
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));
if (isNew) seed(db);

module.exports = db;
