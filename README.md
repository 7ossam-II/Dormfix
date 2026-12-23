# DormFix — Dormitory Maintenance Request System

Software Project Training · Topic T-10

DormFix replaces paper slips and phone calls for dormitory repairs with one tracked
record per problem: a student files a request for their room, staff move it through
a visible status lifecycle, and both sides discuss it in a comment thread until it
is resolved or rejected.

## Team

| Member | Responsibility |
| --- | --- |
| Ibrahim Aboud | Frontend (Vue 3 + Element Plus), integration testing, D-3 test report, D-4 defense slides |
| Hossam Chatat | Backend (Express 5 + SQLite), database schema and seed, SRS and design diagrams |

## Tech stack

- **Frontend:** Vue 3, Vite 6, Element Plus, vue-router 4, axios, ECharts 5
- **Backend:** Express 5, `node:sqlite` (built into Node ≥ 22.13), JWT, bcryptjs
- **Database:** SQLite, 6 tables in 3NF, foreign keys enforced (`PRAGMA foreign_keys = ON`)

## Repository layout

```
backend/    Express 5 REST API (src/routes, src/middleware, seed)
database/   schema.sql (6 tables, FK rules)
frontend/   Vue 3 SPA (src/views, src/api, src/stores, router)
docs/       D-3 test report, D-4 slides, screenshots, diagrams, SRS/design report
```

## Setup

Requirements: **Node.js ≥ 22.13** (for the built-in `node:sqlite`) and npm.

### 1. Backend (port 3000)

```bash
cd backend
npm install
npm run reset-db   # optional: drop and reseed the demo database
npm start          # http://localhost:3000
```

The database file is `backend/dormfix.db`. On first start it is created from
`database/schema.sql` and seeded automatically; `npm run reset-db` deletes it so
the next start reseeds. Set `DB_FILE` to use another location.

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:3000`, so browser and API share one
origin and no CORS setup is needed. `npm run build` produces the production
bundle in `frontend/dist`.

## Demo accounts (seeded)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@dormfix.com` | `Admin@123` |
| Student | `amina@dormfix.com` | `Student@123` |
| Student | `lucas@dormfix.com` | `Student@123` |

Registration always creates a **student**; only an admin can promote accounts.

## Features

### Student

- Register and log in; session (JWT + user) survives page refresh via localStorage
- File a request: room (building → room), category, title, description, priority
- List **own** requests with text search and status / building / category filters
- View details; edit or cancel **only while pending**
- Comment on own requests and read staff replies

### Admin (staff)

- Dashboard: KPI cards plus ECharts pie (by status) and bar (by category) from `/api/stats`
- See every request; update status `pending → in_progress → resolved / rejected`
- Comment on any request; delete any comment
- Manage buildings, rooms and categories; deletes that would orphan records are refused (409)
- Manage users: change role, block/unblock, delete — never on their own account

### Security model

- Passwords stored as bcrypt hashes; JWT bearer token on every `/api` call
- RBAC enforced **server-side**: admin routes answer 403 for students, and other
  students' requests answer 404 so their existence stays hidden
- Frontend route guards and hidden buttons are convenience only, not the boundary
- Blocked accounts lose access immediately (the user is re-read on every request)

## API overview

All errors answer `{ "error": "message" }` with 401 (no/invalid token),
403 (wrong role or blocked), 404 (missing or hidden record), 409 (delete refused
by foreign keys, duplicate email/room).

| Group | Routes | Access |
| --- | --- | --- |
| `/api/auth` | `POST /register`, `POST /login`, `GET /me` | public; `me` needs token |
| `/api/requests` | `GET /` (filters: `status`, `category_id`, `building_id`, `q`), `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | owner or admin |
| `/api/requests/:id/status` | `PATCH /:id/status` | admin only |
| `/api/requests/:id/comments` | `GET /:id/comments`, `POST /:id/comments` | owner or admin |
| `/api/comments` | `DELETE /:id` | author or admin |
| `/api/buildings` | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id` | read: login; write: admin |
| `/api/rooms` | `GET /?building_id=`, `POST /`, `PUT /:id`, `DELETE /:id` | read: login; write: admin |
| `/api/categories` | `GET /`, `POST /`, `DELETE /:id` | read: login; write: admin |
| `/api/users` | `GET /`, `PATCH /:id` (role / is_blocked), `DELETE /:id` | admin only |
| `/api/stats` | `GET /` (totals, byStatus, byCategory) | admin only |

## Documentation

- `docs/D3_Test_Report.docx` — integration test report (43 checks, runs A/B/C, 5 fixed defects)
- `docs/D4_Presentation.pptx` — 13-page defense slides
- `docs/screenshots/` — app screenshots at 1280px used by the reports
- `docs/code_screenshots/` — key frontend source excerpts
- `docs/diagrams/`, SRS and design report — Hossam's design deliverables

## Testing

The frontend was exercised end-to-end against the running backend at 1280×800:
43 automated checks across three runs (student flows, admin flows, and
403/404/409 edge cases), all passing. Five defects found during testing were
fixed and re-verified; see the D-3 report for the check list and defect log.