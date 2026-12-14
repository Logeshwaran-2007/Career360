# CAREER360 — Unified Student, Faculty, Placement & Admin Platform

CAREER360 is a full-stack academic, coding practice, daily puzzle, career management, and campus placement operating system built with **React + TypeScript + Vite + Tailwind CSS** on the frontend and **Supabase (PostgreSQL, Auth, Storage, RLS, Edge Functions)** on the backend.

---

## Key Features

- **Role-Based Portals & Security**
  - **Public Site (6 pages):** Landing, About, Features, Login, Student Registration, Faculty Access Request, Password Reset.
  - **Student Portal (18 pages):** Dashboard, Profile & Portfolio, Academic Records, Notes Library (search, filter, bookmark, PDF/image preview, signed download), Smart Timetable, Assignments & Submissions, Attendance Analytics, Timed Online Exams, 4-Template PDF Resume Builder, Job Discovery, Kanban Job Tracker, Interview Prep, Skill Gap Analyzer, Coding Practice Arena (42+ problems), Daily Brain Challenges (32+ puzzles), Leaderboard, Notifications Center, and Settings.
  - **Faculty Portal (10 pages):** Dashboard, Student Roster, Notes Upload, Assignment Management, Submission Review & Grading, Audited Attendance Management, Teaching Timetable & Free Periods, Exam Creation, Results Management, and Announcements.
  - **Placement Officer & Admin Portals (12+ pages):** Admin Command Center, User & Role Management, Faculty Approval Queue, Departments, Courses/Semesters/Sections, Subjects & Faculty Assignments, Conflict-Checked Timetable Engine, Verified Job Management, Puzzle Management, Coding Question Management, Live Platform Analytics, and Immutable Audit Logs.

- **Security & Honesty Guarantees**
  - Row-Level Security (RLS) enabled across all **36 PostgreSQL tables**.
  - Server-authoritative roles stored in `public.profiles` with anti-escalation triggers (`prevent_profile_privilege_escalation`). Admin and Placement Officer accounts are provisioned exclusively via [bootstrap-admin.mjs](file:///c:/Users/chand/Downloads/career360/supabase/scripts/bootstrap-admin.mjs).
  - Private Storage buckets (`notes`, `submissions`, `avatars`, `resume-assets`) served through the permission-checked `signed-download` Edge Function.
  - **Code Execution:** Integrates Judge0 when `JUDGE0_API_URL` is configured; otherwise runs a clearly labelled **DEMO MODE** with a visible UI banner.
  - **SQL Practice:** Executes strictly inside an isolated `sql_sandbox` schema via a restricted `sql_sandbox_reader` role—never exposing `public` production tables.
  - **AI Resume Suggestions:** Runs strictly in the `resume-ai-suggest` Edge Function; disabled cleanly with an explanation when `AI_API_KEY` is unset.

---

## Project Structure

```text
career360/
  frontend/                # React + TypeScript + Vite + Tailwind + Monaco + Recharts
  supabase/
    migrations/            # 14 numbered SQL migrations (36 tables, RLS, RPCs, triggers, SQL sandbox, seeds)
    functions/             # Edge Functions: signed-download, resume-ai-suggest, execute-code, execute-sql
    scripts/               # bootstrap-admin.mjs, seed-demo.mjs, verify-schema.mjs, test-*.mjs
    seed.sql               # Initial academic catalog seed
  docs/                    # SPEC.md, architecture.md, database-schema.md, setup-guide.md, api-documentation.md
  .env.example
  package.json
```

---

## Quick Start (Local Supabase + Docker)

1. Ensure **Docker Desktop** and **Node.js 20+** are installed and running.
2. Install dependencies:
   ```bash
   npm install
   npm --prefix frontend install
   ```
3. Start the local Supabase stack (applies all 14 migrations + `seed.sql`):
   ```bash
   npx supabase start
   ```
4. Copy `.env.example` to `.env` (repo root) and `frontend/.env` using the `API_URL`, `ANON_KEY`, and `SERVICE_ROLE_KEY` printed by `npx supabase start`.
5. Bootstrap Admin & Placement Officer accounts and seed `[DEMO]` records:
   ```bash
   npm run bootstrap:admin
   npm run seed:demo
   ```
6. Start the frontend dev server:
   ```bash
   npm run dev
   ```

### Local `[DEMO]` & System Credentials
- **Admin:** `admin@career360.edu` / `ChangeMeStrongAdmin!2026`
- **Placement Officer:** `placement@career360.edu` / `ChangeMePlacement!2026`
- **Demo Student (Section A):** `demo.student@career360.edu` / `DemoStudent!2026`
- **Demo Student 2 (Section B):** `demo.student2@career360.edu` / `DemoStudent!2026`
- **Demo Faculty (Approved):** `demo.faculty@career360.edu` / `DemoFaculty!2026`
- **Demo Faculty (Pending Approval):** `demo.pending.faculty@career360.edu` / `DemoFaculty!2026`

---

## Verification & Testing

```bash
npm run verify:schema   # Validates all 36 tables and RLS enable statements across migrations
npm run build           # Runs tsc -b && vite build
npm run test:e2e        # Live RLS isolation, privilege escalation, signed-download & SQL sandbox tests
```

---

## Documentation

- [Architecture Guide](docs/architecture.md)
- [Database Schema & Mermaid ER Diagram](docs/database-schema.md)
- [Setup & Deployment Guide (Local + Cloud + Vercel)](docs/setup-guide.md)
- [API & RPC Documentation](docs/api-documentation.md)
