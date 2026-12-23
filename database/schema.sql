-- DormFix: Dormitory Maintenance Request System
-- Database schema (SQLite). 6 tables, 3rd Normal Form, foreign keys enforced.
-- SQLite only enforces foreign keys when this pragma is on (the backend turns it on for every connection).
PRAGMA foreign_keys = ON;

-- Everyone who can log in. role decides what they can see (RBAC).
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        VARCHAR(50)  NOT NULL,
  email       VARCHAR(100) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,                -- bcrypt hash, never plain text
  role        VARCHAR(20)  NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  is_blocked  INTEGER      NOT NULL DEFAULT 0 CHECK (is_blocked IN (0, 1)),
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Dormitory buildings.
CREATE TABLE IF NOT EXISTS buildings (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  VARCHAR(50) NOT NULL UNIQUE
);

-- Rooms belong to one building. A building cannot be deleted while it still has rooms.
CREATE TABLE IF NOT EXISTS rooms (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  building_id  INTEGER     NOT NULL REFERENCES buildings(id) ON DELETE RESTRICT,
  room_number  VARCHAR(10) NOT NULL,
  UNIQUE (building_id, room_number)
);

-- Type of problem: Plumbing, Electrical, ...
CREATE TABLE IF NOT EXISTS categories (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  name  VARCHAR(50) NOT NULL UNIQUE
);

-- A repair request filed by a student for one room.
CREATE TABLE IF NOT EXISTS requests (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id      INTEGER      NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
  category_id  INTEGER      NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title        VARCHAR(100) NOT NULL,
  description  TEXT         NOT NULL,
  priority     VARCHAR(10)  NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status       VARCHAR(20)  NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'in_progress', 'resolved', 'rejected')),
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Messages between the student and the staff on one request.
CREATE TABLE IF NOT EXISTS comments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  INTEGER  NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  user_id     INTEGER  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT     NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
