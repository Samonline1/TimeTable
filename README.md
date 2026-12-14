# JSU Student Portal (`stu01` + `TimeTable`)

A full-stack campus examination, career intelligence, and student collaboration monorepo built with **React + Vite + Tailwind CSS + TanStack React Query** (`frontend/`) and **Node.js + Express + TypeScript + PostgreSQL (Prisma) + Redis** (`backend/`).

---

## 1. Problem Statement & Features

| Feature | Problem Solved | Key Capabilities |
|---|---|---|
| **Live Exam Timetable** (`/timetable`, `/:course/:branch/:sem`) | Students struggle with static PDFs and unclear exam dates across sessions. | Course → Branch → Semester popup flow, session slider (`< >`), smart month filtering (hides empty months), live countdowns, `Total exams` & `Total months` counters, Share button. |
| **Daily Campus Exam Stats** (`GET /api/v1/timetables/stats/today`) | Counting campus-wide exams on the client requires heavy multi-course fetches. | PostgreSQL `daily_exam_stats` snapshot + midnight auto-refresh job + Redis cache returns today's total/morning/evening exam counts in milliseconds. |
| **Notifications & Circulars** (`/notifications` + Timetable Bell) | Urgent schedule changes and circulars get lost in chat groups. | Branch/semester-scoped alerts in the timetable bell + college-wide feed with category dots (**Red** Emergency, **Green** Exam, **Blue** Update), source, and photo modal. |
| **Job Updates** (`/jobs`) | Students miss campus/off-campus internship and job deadlines. | Admin-published job feed with instant Redis cache invalidation, search, pinned/urgent badges, and direct apply links. |
| **TrustHire AI Analyzer** (`/trust-hire`, `POST /api/v1/analyze`) | Students apply to unverified companies or struggle to gauge skill fit. | Accepts pasted JD text or JD URL (SSRF-safe); analyzes company & reviews via Groq AI, stores search counts for admin review, and computes a fresh normalized skill match % on every run. |
| **Project Partner Finder** (`/projects`, `/projects/create`) | Students have ideas but lack a central place to find teammates without login friction. | No-login project posting (max 3/IP/24h via Redis), role filters (`Frontend`, `Backend`, `Full Stack`, `Designer`, etc.), search, and contact details. |
| **Lost & Found Portal** (`/lost-found`, `/lost-found/report`) | Lost campus belongings lack a structured verification & recovery channel. | No-login `LOST`/`FOUND` reporting (max 3/IP/24h), image preview, location/category filters, and private claim verification instructions. |
| **Room Locator** (`/rooms`) | Students need campus building photos, room info, and roll-number seat lookup. | Building directory, roll-number seat search, and an Admin lock/unlock toggle (`Upcoming` when locked). |
| **Help & Contacts** (`/help`) | Verified campus coordinator contacts for exam and academic support. | Configurable campus contacts managed directly from the Admin Console. |
| **Assignments Generator** (`/assignments`, `/assignments/custom`) | Formatting university assignment cover pages manually is repetitive. | Custom cover page generator with `pdf-lib` PDF download. |
| **Admin Control Panel** (`/admin/login`, `/admin/dashboard`) | Public no-login submissions require moderation and job/notice publishing. | Seeded JWT admin login, dashboard stats, timetable session & CSV management, project/item moderation, Room Locator lock toggle, TrustHire search insights, and instant job/notification publishing. |

---

## 2. Architecture & Technology Decisions

```text
React SPA (frontend/)
  ├── TanStack React Query (server state, caching, optimistic session transitions)
  ├── Redux Toolkit (client state)
  └── Axios HTTP Client (VITE_API_BASE_URL)
          │
          ▼  HTTPS REST (/api/v1)
Express Modular Monolith (backend/)
  ├── Routes -> Middleware (Zod, Helmet, CORS, JWT, Redis IP Rate Limiter) -> Controllers -> Services
  ├── PostgreSQL + Prisma ORM (relational data + JSONB research reports)
  ├── Redis (caching, token revocation, 3/day/IP posting limits; graceful Postgres fallback)
  ├── Groq AI (TrustHire analysis)
  └── Midnight Scheduler (DailyExamStat refresh)
```

### Why These Choices?
- **Modular Monolith:** Independent modules (`auth`, `academic-sessions`, `timetable`, `csv-import`, `buildings`, `rooms`, `contacts`, `jobs`, `notifications`, `trust-hire`, `projects`, `lost-found`, `admin`) deploy as one Node service with zero microservice overhead.
- **Redis with Graceful Fallback:** Caches hot public endpoints and enforces hashed-IP 24h posting limits, while falling back cleanly to PostgreSQL/in-memory if Redis is unavailable locally.
- **React Query (`staleTime`):** Timetable/Session queries are cached for **1 month** (`30 days`) to avoid redundant fetches; **Notifications** and **Job Updates** use `staleTime: 0` for instant freshness on every visit.
- **TrustHire Deduplication:** Exact duplicate JD descriptions reuse the stored company/JD research without re-calling Groq, while always recomputing the skill match against the newly submitted `candidateSkills`.

---

## 3. Environment Variables & `.gitignore`

Both `.env` files are ignored in `.gitignore` (`backend/.gitignore`, `frontend/.gitignore`, and root `.gitignore`). Never commit real secrets.

### Backend (`backend/.env` — see `backend/.env.example`)
```env
NODE_ENV=development
PORT=5000
APP_NAME=stu01
API_PREFIX=/api/v1
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stu01?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-with-a-very-long-random-secret-key-at-least-32-chars
JWT_EXPIRES_IN=1d
ADMIN_EMAIL=admin@jsu.edu
ADMIN_PASSWORD=ChangeMeStrongPassword123!
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
```

### Frontend (`frontend/.env` — see `frontend/.env.example`)
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 4. Setup, Running & Testing

### Backend (`backend/`)
```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev          # Starts API at http://localhost:5000 (Swagger at /api-docs)
```

**Run Backend Automated Tests (`Vitest + Supertest`):**
```powershell
cd backend
npm run lint         # TypeScript strict check
npm run build        # Compile to dist/
npm test             # Runs tests/api.test.ts, tests/trust-hire.test.ts, tests/projects-items.test.ts
```

### Frontend (`frontend/`)
```powershell
cd frontend
npm install
npm run dev          # Starts Vite at http://localhost:5173
npm run build        # Production bundle check
```
