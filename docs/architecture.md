# CAREER360 — System Architecture

## 1. High-Level Architecture

CAREER360 separates presentation (React SPA deployed to Vercel) from authorization, persistence, file signing, and sensitive computation (Supabase PostgreSQL, Auth, Storage, and Deno Edge Functions).

```mermaid
flowchart LR
  User["Browser Client (React + TypeScript + Tailwind + Monaco)"]
  Auth["Supabase Auth (JWT Sessions)"]
  PG["PostgreSQL 15 (36 Tables + RLS + Triggers + SECURITY DEFINER RPCs)"]
  Storage["Private Storage Buckets (notes, submissions, avatars, resume-assets)"]
  EF_DL["Edge Function: signed-download"]
  EF_CODE["Edge Function: execute-code"]
  EF_SQL["Edge Function: execute-sql"]
  EF_AI["Edge Function: resume-ai-suggest"]
  Judge0["Judge0 Sandbox (Optional)"]
  AI["OpenAI / Gemini API (Optional)"]
  Sandbox["Isolated sql_sandbox Schema (sql_sandbox_reader)"]

  User -->|HTTPS + JWT| Auth
  User -->|PostgREST + RLS| PG
  User -->|Authorized Uploads| Storage
  User -->|Invoke| EF_DL
  User -->|Invoke| EF_CODE
  User -->|Invoke| EF_SQL
  User -->|Invoke| EF_AI
  EF_DL -->|Permission Check| PG
  EF_DL -->|120s Signed URL| Storage
  EF_CODE -->|Configured| Judge0
  EF_CODE -->|DBMS SQL| Sandbox
  EF_SQL -->|Read-Only SELECT| Sandbox
  EF_AI -->|Configured| AI
```

---

## 2. Frontend Architecture (`frontend/src/`)

- **Design Tokens (`tailwind.config.js`, `styles/index.css`)**: Centralized dark theme (`#050505`, `#0B0B0B`, `#101010`, `#242424`), neon green (`#39FF88`) for success/progress, neon red (`#FF1744`) for deadlines/alerts/critical actions, faint cyber grid background, and glassmorphism cards.
- **Shared UI Library (`components/ui/`)**: `BrandLogo`, `StatCard`, `StatusBadge`, `PageHeader`, `EmptyState`, `SkeletonCard`, `SkeletonTable`, `FilterBar`, `Modal`.
- **Auth & Route Guards (`contexts/AuthContext.tsx`, `components/ProtectedRoute.tsx`)**:
  - Reads authoritative `role`, `is_approved`, and `is_active` from `public.profiles` after Supabase Auth session resolution.
  - Enforces active account check, faculty pending-approval gate (`role === 'faculty' && !is_approved`), and per-role route redirects.
- **Portal Shells (`layouts/`)**: `PublicLayout`, `PortalShell`, `StudentLayout` (18 pages), `FacultyLayout` (10 pages), and `AdminLayout` (12 admin pages / 4 placement officer pages) with collapsible desktop sidebar, mobile slide-over drawer, and live unread notification badge.

---

## 3. Security & Authorization Design

1. **Server-Authoritative Roles**:
   - `handle_new_user()` trigger on `auth.users` forces `student` (approved) or `faculty` (`is_approved = false`) on public signups; `admin` and `placement_officer` accounts can only be promoted via `service_role` in `supabase/scripts/bootstrap-admin.mjs`.
   - `prevent_profile_privilege_escalation()` `BEFORE UPDATE` trigger blocks any client attempt to alter `role`, `is_approved`, or `is_active`.
2. **Row-Level Security (RLS)**:
   - Enabled on all 36 tables in `20261212000005_rls_policies.sql`.
   - Students can read/write only their own private records (`student_profiles`, `education`, `projects`, `resumes`, `attendance`, `assignment_submissions`, `exam_attempts`, `job_applications`, `saved_jobs`, `notifications`) and notes/assignments/exams matching their `department_id`, `course_id`, `semester_id`, and `section_id` (or `all_sections = true`).
   - Faculty actions require `is_approved_faculty()`.
3. **Hidden Answer Protection**:
   - `exam_questions.correct_option` and `daily_puzzles.correct_answer` are hidden from student `SELECT` queries via RLS and served safely through `get_exam_questions_for_student()` and `get_puzzles_for_user()`.
4. **Private Storage & Signed Downloads**:
   - `notes`, `submissions`, `avatars`, and `resume-assets` buckets have `public = false`.
   - Downloads pass through `signed-download` Edge Function, which verifies enrollment/ownership before issuing a 120-second signed URL.
5. **Timetable Conflict Validation & Audit Logging**:
   - `check_timetable_conflicts()` trigger blocks overlapping slots on `faculty_id`, `classroom`, or `section_id`.
   - `log_attendance_change()` trigger and `approve_faculty_account()`, `admin_set_user_status()`, `admin_set_user_role()`, `write_audit_log()` RPCs write immutable entries to `audit_logs`.
6. **Isolated Execution Sandboxes**:
   - `execute-code`: Uses Judge0 if configured, or a clearly labelled **DEMO MODE** banner when unconfigured.
   - `run_sql_sandbox_query()` + `sql_sandbox.exec_inner()`: Executes as restricted `sql_sandbox_reader` role (`NOLOGIN`, `SELECT` on `sql_sandbox` only) with `\y` boundary regex blocking DDL/DML and `public`/`auth`/`storage` schema references.

---

## 4. Main Application Workflows

1. **Academic Workflow:** Admin sets up Departments/Courses/Semesters/Sections/Subjects and conflict-free Timetables → Faculty requests access → Admin approves faculty → Faculty uploads section-scoped Notes, publishes Assignments, marks audited Attendance, and grades submissions → Students receive automatic notifications, preview/download notes via signed URLs, and track private academic records.
2. **Career & Placement Workflow:** Placement Officer/Admin publishes verified Jobs & Skill Requirements → Students build 4-template PDF Resumes, analyze Skill Gaps, prepare interviews, apply & track applications on a 7-stage Kanban board, and monitor weighted Placement Readiness.
3. **Coding, Puzzles & Assessments Workflow:** Students practice 42+ coding/SQL problems in Monaco Editor and solve 32+ Daily Puzzles (server-scored, no repeat points) → Streaks, Badges, and Leaderboards update automatically → Faculty builds timed MCQ/coding Exams with auto-submit and server scoring.
