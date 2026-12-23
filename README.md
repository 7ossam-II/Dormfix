# DormFix

Dormitory Maintenance Request System. Software Project Training, topic T-10.

Students report problems in their dorm rooms. The dorm staff see every request, update its status and reply in the
comments.

## Team

| Member | Work |
| --- | --- |
| Hossam Chatat | Backend, database, unit tests |
| Ibrahim Aboud | Frontend, dashboard, browser testing |

## Built with

- Frontend: Vue 3, Vite, Element Plus, vue-router, axios, ECharts
- Backend: Node.js, Express 5, JWT, bcryptjs
- Database: SQLite

## How to run

You need Node.js 22.13 or newer.

Start the backend:

```bash
cd backend
npm install
npm start
```

Start the frontend in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The first start creates the database with some demo data. To go back to the demo data,
stop the backend and run `npm run reset-db` in `backend`.

## Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@dormfix.com | Admin@123 |
| Student | amina@dormfix.com | Student@123 |
| Student | lucas@dormfix.com | Student@123 |

## Features

Student:

- Register and log in
- Report a problem with a room, category, description and priority
- Search and filter their own requests
- Edit or cancel a request while it is pending
- Comment on their requests

Admin:

- See all requests and change their status
- Reply to students in the comments
- Manage buildings, rooms, categories and users
- Block a user
- See the dashboard with two charts

## API

| Path | Methods | Who |
| --- | --- | --- |
| `/api/auth/register`, `/api/auth/login` | POST | Everyone |
| `/api/auth/me` | GET | Logged in |
| `/api/requests` | GET, POST | Logged in |
| `/api/requests/:id` | GET, PUT, DELETE | Owner or admin |
| `/api/requests/:id/status` | PATCH | Admin |
| `/api/requests/:id/comments` | GET, POST | Owner or admin |
| `/api/comments/:id` | DELETE | Author or admin |
| `/api/buildings`, `/api/rooms` | GET, POST, PUT, DELETE | Read: logged in, change: admin |
| `/api/categories` | GET, POST, DELETE | Read: logged in, change: admin |
| `/api/users` | GET, PATCH, DELETE | Admin |
| `/api/stats` | GET | Admin |

## Tests

```bash
cd backend
npm test
```

## Folders

```
backend/    API and unit tests
database/   schema.sql
frontend/   Vue app
```
