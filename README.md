# CampusFix – Campus Complaint and Maintenance Management System

CampusFix is a web application for reporting problems with university facilities and tracking their repair. Students report problems such as a broken projector, a sparking socket or no Wi-Fi, and follow each complaint until it is resolved. The admin reviews every complaint, updates its status with a remark, and produces a summary report.

The whole application runs **offline on localhost**. It needs no internet connection, cloud service or external API.

---

## Features

| Module | What it does |
|---|---|
| **1. User Authentication** | Students register and log in; the admin logs in. Sessions use an httpOnly cookie, passwords are stored as bcrypt hashes, and each role can only reach its own pages and API routes. |
| **2. Complaint Management** | Students submit complaints (category, title, location, description) and see their own complaints with the current status. The admin sees all complaints and moves them **Pending → In Progress → Resolved**, with an optional remark. |
| **3. Reports / Summary** | Totals by status and by category, shown as summary cards, CSS bar charts and a table, with a **Print report** button and a print-friendly layout. |

**The 2 additional features:**

- **(a) Search and filter complaints** (admin): free-text search plus category and status filters.
- **(b) Complaint status history** (timeline): every status change with its date, who made it and the remark. Both students and the admin can see it.

**Categories:** Classroom, Laboratory, Furniture, Electricity, Internet.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, React Router, plain CSS with CSS variables |
| Fonts | Space Grotesk, Inter and JetBrains Mono, bundled locally with `@fontsource` |
| Backend | Node.js + Express 5 (REST API) |
| Database | SQLite through `better-sqlite3` (one file: `server/campusfix.db`) |
| Auth | `express-session` (httpOnly cookie) + `bcrypt` |
| Tests | Vitest + Supertest (API), Vitest + React Testing Library + jsdom (forms) |
| Dev tooling | `concurrently` (runs the API and the React app together) |

---

## Requirements

- **Node.js 22.22.2 or newer, or Node.js 24.15 or newer.** Tested on Node.js 24.18.0 with npm 11.16.0 on Windows 11.
- A current browser (Chrome, Edge, Firefox or Safari).
- Internet is needed **only once**, for `npm install`. After that everything runs offline.

---

## Setup and running

Run every command from the project folder (the one that contains this README).

### 1. Install (once)

```bash
npm install
```

npm may print `allow-scripts` warnings for `bcrypt` and `better-sqlite3`. You can ignore them: both packages include ready-made binaries for Windows, macOS and Linux.

### 2. Create the database with demo data

```bash
npm run seed
```

This creates `server/campusfix.db` with:

- 1 admin account
- 2 student accounts
- the 5 categories
- 10 sample complaints in mixed statuses (4 Pending, 3 In Progress, 3 Resolved), each with its status history

Run it again at any time to **reset** the data.

### 3a. Development mode (two servers, live reload)

```bash
npm run dev
```

- Open **http://localhost:5173**
- The React app (Vite) runs on port 5173 and forwards every `/api` request to the Express API on port 3000.

### 3b. Production / demo mode (one port)

```bash
npm run build
npm start
```

- Open **http://localhost:3000**
- Express serves both the API and the built React app on **one port**.
- To use another port:
  - Bash or macOS: `PORT=3100 npm start`
  - Windows PowerShell: `$env:PORT=3100; npm start`

### 4. Run the tests

```bash
npm test
```

This runs 16 API tests and 6 React form tests (22 in total, 14 of them negative tests). The results are in [TESTS.md](TESTS.md).

### Optional settings (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port of the Express server |
| `SESSION_SECRET` | built-in development value | Secret used to sign the session cookie; set your own outside a local demo |
| `DB_PATH` | `server/campusfix.db` | Location of the SQLite file |

---

## Default login credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campusfix.local` | `Admin@123` |
| Student | `sara@campusfix.local` | `Student@123` |
| Student | `ali@campusfix.local` | `Student@123` |

New student accounts can be created on the **Register** page. Admin accounts come only from the seed script.

---

## Folder structure

```
CampusFix/
├── package.json              # root scripts: dev, build, start, seed, test (npm workspaces)
├── README.md
├── TESTS.md                  # test report
├── server/                   # Express REST API
│   ├── package.json
│   ├── vitest.config.js
│   ├── campusfix.db          # created by "npm run seed"
│   ├── src/
│   │   ├── index.js          # starts the server (production mode also serves client/dist)
│   │   ├── app.js            # builds the Express app: sessions, routes, error handling
│   │   ├── db.js             # SQLite connection and table definitions
│   │   ├── seed.js           # demo data script
│   │   ├── validation.js     # server-side input validation
│   │   ├── queries.js        # shared prepared SQL queries
│   │   ├── middleware/
│   │   │   └── auth.js       # requireLogin / requireRole (401 / 403)
│   │   └── routes/
│   │       ├── auth.js       # register, login, logout, me
│   │       ├── categories.js
│   │       ├── complaints.js # student routes
│   │       └── admin.js      # admin routes: list/filter, status update, summary
│   └── tests/                # API tests (Vitest + Supertest)
│       ├── helpers.js
│       ├── auth.test.js
│       ├── complaints.test.js
│       └── admin.test.js
└── client/                   # React app (Vite)
    ├── package.json
    ├── vite.config.js        # dev proxy for /api + test settings
    ├── index.html
    ├── public/favicon.svg
    └── src/
        ├── main.jsx          # entry point: fonts, styles, router, auth provider
        ├── App.jsx           # route table
        ├── api.js            # fetch wrapper for the REST API
        ├── context/AuthContext.jsx
        ├── hooks/            # useApi (data loading), usePageTitle
        ├── utils/            # client-side validation, date formatting
        ├── styles/
        │   ├── global.css    # design tokens (colours, fonts) + all component styles
        │   └── print.css     # print layout for the summary report
        ├── components/       # Navbar, Button, Card, StatCard, StatusBadge, ProtectedRoute,
        │                     # FormField, StatusTimeline, ComplaintTable, BarRow, DataState,
        │                     # Brand, AppLayout, AuthLayout
        ├── pages/
        │   ├── LoginPage.jsx, RegisterPage.jsx, NotFoundPage.jsx
        │   ├── student/      # StudentDashboard, SubmitComplaint, MyComplaints
        │   └── admin/        # AdminDashboard, AdminComplaints, AdminSummary
        └── tests/            # React Testing Library tests
            ├── setup.js, mockFetch.js
            ├── LoginPage.test.jsx
            └── SubmitComplaint.test.jsx
```

---

## Pages (React routes)

| Route | Access | Page |
|---|---|---|
| `/login` | Public | Landing hero ("Report it. / We fix it.") + login form |
| `/register` | Public | Student registration |
| `/student` | Student | Dashboard: my totals and recent complaints |
| `/student/new` | Student | Submit a complaint |
| `/student/complaints` | Student | My complaints with status, admin remark and history timeline |
| `/admin` | Admin | Dashboard: overall totals and latest complaints |
| `/admin/complaints` | Admin | Search and filter, status update with remark, history |
| `/admin/summary` | Admin | Summary report with bars, table and **Print report** |
| `/` | Anyone | Goes to the user's dashboard, or to `/login` |
| anything else | Anyone | 404 page |

A student who types an admin URL (or an admin who types a student URL) is sent back to their own dashboard. The server also refuses those API calls with **403**.

---

## API endpoints

All endpoints start with `/api` and send and receive JSON.

**Error codes:** `400` (invalid input, with a message per field), `401` (not logged in), `403` (wrong role), `404` (not found), `409` (email already registered).

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a student account (and log in) |
| POST | `/api/auth/login` | Public | Log in; starts a new session |
| POST | `/api/auth/logout` | Anyone | End the session |
| GET | `/api/auth/me` | Logged in | The current user |
| GET | `/api/categories` | Logged in | The 5 categories |
| POST | `/api/complaints` | Student | Submit a complaint (starts as Pending) |
| GET | `/api/complaints/mine` | Student | My complaints, newest first, each with its history |
| GET | `/api/complaints/:id/history` | Owner student or admin | Status history of one complaint |
| GET | `/api/admin/complaints?search=&category=&status=` | Admin | All complaints with optional search and filters |
| PATCH | `/api/admin/complaints/:id/status` | Admin | Change the status (forward only) with an optional remark |
| GET | `/api/admin/summary` | Admin | Totals by status and by category |

**Validation rules** (checked in the browser and again on the server):

| Field | Rule |
|---|---|
| Full name | 2–60 characters |
| Email | Valid format, at most 100 characters, unique |
| Password | 8–72 characters; must match the confirmation |
| Title | 5–100 characters |
| Location | 2–100 characters |
| Description | 10–1000 characters |
| Category | Must exist |
| Status | Pending, In Progress or Resolved |
| Remark | Optional, at most 500 characters |

**Status rule:** Pending → In Progress or Resolved, and In Progress → Resolved. Resolved is final.

---

## Database tables

One SQLite database (`server/campusfix.db`) with **4 tables**. Foreign keys are enforced (`PRAGMA foreign_keys = ON`).

| Table | Columns | Keys and constraints |
|---|---|---|
| **users** | id, full_name, email, password_hash, role, created_at | PK `id`; `email` UNIQUE (case-insensitive); `role` CHECK in ('student', 'admin') |
| **categories** | id, name | PK `id`; `name` UNIQUE |
| **complaints** | id, user_id, category_id, title, location, description, status, admin_remark, created_at, updated_at | PK `id`; FK `user_id` → users; FK `category_id` → categories; `status` CHECK in ('Pending', 'In Progress', 'Resolved'), default 'Pending' |
| **complaint_status_history** | id, complaint_id, old_status, new_status, remark, changed_by, changed_at | PK `id`; FK `complaint_id` → complaints (ON DELETE CASCADE); FK `changed_by` → users |

- There are indexes on `complaints(user_id)`, `complaints(status)`, `complaints(category_id)` and `complaint_status_history(complaint_id)`.
- When a complaint is created, its first history row (none → Pending) is written in the **same transaction**. The same applies to every status change, so the history always matches the complaint.

---

## Security measures

- **Sessions:** `express-session` with an **httpOnly** cookie (`sameSite=lax`, 8-hour lifetime). The session id is regenerated at login to prevent session fixation.
- **Passwords:** hashed with **bcrypt** and never sent to the client. An unknown email takes as long to reject as a wrong password, so attackers can't use timing to find registered emails.
- **Role checks on the server:** `requireLogin` / `requireRole` run on every protected route. A student gets **403** from admin routes even when the React route guard is bypassed. Students can only read the history of their own complaints.
- **SQL injection:** every query is a **prepared statement** with `?` or `@named` parameters. Search text has `%` and `_` escaped.
- **XSS:** no `dangerouslySetInnerHTML`; React escapes all output.
- **Validation:** every input is checked on the server, with clear messages shown under the matching field. The browser checks the same rules first.
- **Offline:** fonts are bundled from `node_modules`, icons are plain text characters (→ and /), and no CDN or external URL is loaded. Verified in a browser run: every request went to the local server.

> Sessions are kept in memory, so everyone is logged out when the server restarts.

---

## Project limits checklist

| # | Limit | How CampusFix meets it | Status |
|---|---|---|---|
| 1 | Maximum 3 main functional modules | (1) User Authentication, (2) Complaint Management, (3) Reports/Summary | ✅ |
| 2 | Only ONE type of database | SQLite only (`better-sqlite3`, one file `campusfix.db`) | ✅ |
| 3 | Maximum 2 user roles | `student` and `admin` only, enforced by a CHECK constraint | ✅ |
| 4 | Maximum 5 database tables | 4 tables: users, categories, complaints, complaint_status_history | ✅ |
| 5 | No AI / ML / ChatGPT API / third-party automation | None used | ✅ |
| 6 | No payment gateway, external APIs or cloud; fully offline; no CDNs | Runs on localhost only; fonts bundled with @fontsource; no external requests (checked in the browser) | ✅ |
| 7 | At least 3 working functionalities | Submit complaint, update status, generate summary (plus register, login, search/filter, history, print) | ✅ |
| 8 | Maximum 2 additional features: (a) search/filter, (b) status history | Only these two were added | ✅ |
| 9 | At least 3 automated tests incl. one negative | 22 tests, 14 negative, all passing (`npm test`, see [TESTS.md](TESTS.md)) | ✅ |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `The React app has not been built yet` | Run `npm run build` before `npm start`. |
| `The database is empty` warning, or no one can log in | Run `npm run seed`. |
| Port 3000 or 5173 already in use | Stop the other program, or start on another port: Bash `PORT=3100 npm start`, PowerShell `$env:PORT=3100; npm start`. |
| Logged out after restarting the server | Expected: sessions are kept in memory. Log in again. |
| Changes to the React code don't appear at http://localhost:3000 | Production mode serves the last build. Run `npm run build` again, or use `npm run dev`. |
