# stu01 — JSU Exam Timetable, Campus & Job Updates API

Decoupled REST API (Modular Monolith) built with **Node.js**, **TypeScript**, **Express.js**, **PostgreSQL (Prisma)**, and **Redis**, designed for the JSU Exam Timetable React frontend (`TimeTable`).

> **Note:** Student Seating & Roll-Number Search endpoints are currently paused pending final seating CSV & privacy specifications.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CORS_ORIGIN`.
3. **Run Prisma migrations & seed (creates initial admin + older `2025-26-even` timetable):**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   ```
4. **Start dev server:**
   ```bash
   npm run dev
   ```
   - Health check: `GET http://localhost:5000/health`
   - Swagger UI: `http://localhost:5000/api-docs`

## Key Endpoints (`/api/v1`)

- **Auth:** `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Academic Sessions:** `GET /sessions`, `GET /sessions/:sessionId`, `POST /sessions`, `PATCH /sessions/:sessionId`, `DELETE /sessions/:sessionId`
- **Timetables:** `GET /timetables/courses`, `GET /timetables`, `GET /timetables/:id`, `POST /timetables`, `PATCH /timetables/:id`, `POST /timetables/:id/publish`, `DELETE /timetables/:id`
- **CSV Imports:** `GET /imports/templates/:type`, `POST /imports/timetable/validate`, `POST /imports/timetable/commit`, `POST /imports/buildings/validate`, `POST /imports/buildings/commit`, `GET /imports/history`
- **Buildings & Rooms:** `GET/POST/PATCH /buildings`, `GET/POST/PATCH /rooms`
- **Job Updates:** `GET /jobs`, `GET /jobs/:id`, `POST /jobs` (instant publish + Redis cache invalidation), `PATCH /jobs/:id`, `DELETE /jobs/:id`
- **Practice Resources:** `GET/POST/PATCH/DELETE /resources`
