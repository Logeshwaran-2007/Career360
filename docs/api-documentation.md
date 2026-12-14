# CAREER360 — Edge Functions & Server RPC Documentation

All sensitive business logic, file permission checks, server-side scoring, and isolated sandboxes execute inside Supabase Edge Functions (`supabase/functions/`) or PostgreSQL `SECURITY DEFINER` RPCs.

---

## 1. Edge Functions (`supabase/functions/`)

All Edge Functions require an authenticated Supabase JWT in the `Authorization: Bearer <token>` header.

### `POST /functions/v1/signed-download`
Generates a 120-second signed Storage URL after verifying role and scope permissions.
- **Request Body:**
  ```json
  {
    "entityType": "note | assignment_ref | submission | avatar",
    "entityId": "<uuid>"
  }
  ```
- **Authorization Rules:**
  - `note`: Allowed for `admin`, owning `faculty`, or active `student` whose `student_profiles` matches `(department_id, course_id, semester_id)` and `(all_sections = true OR section_id = sp.section_id)` on a published note.
  - `assignment_ref`: Allowed for `admin`, owning `faculty`, or eligible `student`.
  - `submission`: Allowed for `admin`, owning `student`, or approved `faculty` owning the assignment.
  - `avatar`: Allowed for authenticated users.
- **Response (`200`):** `{ "signedUrl": "https://..." }` (or `403 Forbidden`).

### `POST /functions/v1/execute-code`
Executes coding submissions and DBMS SQL practice queries.
- **Request Body:**
  ```json
  {
    "problemId": "<uuid>",
    "language": "python | javascript | cpp | java | c | sql",
    "sourceCode": "...",
    "mode": "run | submit"
  }
  ```
- **Execution Modes:**
  - `sql_sandbox`: For `is_sql = true` problems; invokes `run_sql_sandbox_query` against isolated `sql_sandbox` schema.
  - `judge0`: When `JUDGE0_API_URL` is set, executes against Judge0 test cases.
  - `demo`: When `JUDGE0_API_URL` is absent, runs simulated checks and includes `"demoBanner"` so the UI explicitly marks results as **DEMO MODE**.
- **Side Effects (`mode === "submit"`):** Inserts into `coding_submissions`, awards first-solve points into `leaderboards`, and unlocks `achievements` badges.

### `POST /functions/v1/execute-sql`
Executes read-only DBMS SQL queries strictly inside `sql_sandbox` (`departments`, `employees`, `customers`, `orders`).
- **Request Body:** `{ "query": "SELECT ..." }`
- **Response (`200`):** `{ "ok": true, "schema": "sql_sandbox", "rows": [...] }` or `{ "ok": false, "error": "..." }`.

### `POST /functions/v1/resume-ai-suggest`
Provides optional resume coaching suggestions via server-side `AI_API_KEY` (`openai` or `gemini`).
- **Request Body:** `{ "resume": { ... } }`
- **Response (`200`):**
  - If unconfigured: `{ "configured": false, "reason": "...", "suggestions": [] }`
  - If configured: `{ "configured": true, "suggestions": ["...", "..."] }`

---

## 2. PostgreSQL `SECURITY DEFINER` RPCs

| Function | Caller Scope | Purpose |
|----------|--------------|---------|
| `get_my_role()` | Authenticated | Returns authoritative `role` from `profiles` |
| `approve_faculty_account(p_faculty_user_id, p_approve, p_note)` | Admin only | Approves/revokes faculty access, logs to `audit_logs`, notifies faculty |
| `admin_set_user_status(p_user_id, p_is_active)` | Admin only | Activates/deactivates user account and logs to `audit_logs` |
| `admin_set_user_role(p_user_id, p_role)` | Admin only | Updates user role and logs to `audit_logs` |
| `write_audit_log(p_action, p_entity_type, p_entity_id, p_old_values, p_new_values)` | Authenticated server helpers | Writes tamper-resistant audit entries |
| `toggle_note_bookmark(p_note_id)` | Student | Atomically toggles note UUID in `student_profiles.bookmarked_note_ids` |
| `get_puzzles_for_user()` | Authenticated | Lists published puzzles, hiding `correct_answer` & `explanation` until attempted |
| `submit_puzzle_attempt(p_puzzle_id, p_answer, p_time_taken_seconds)` | Authenticated | Scores puzzle server-side once (0 points on repeat), updates streak/leaderboard/badges |
| `get_leaderboard_entries()` | Authenticated | Returns rankings joined with display names (no email exposure) |
| `get_exam_questions_for_student(p_exam_id)` | Eligible Student / Faculty / Admin | Returns exam questions; hides `correct_option` until `results_published` |
| `submit_exam_attempt(p_attempt_id, p_is_auto)` | Owning Student | Finalizes attempt (`submitted` / `auto_submitted`) and computes score server-side |
| `generate_due_reminders()` | Student | Generates idempotent notifications for 48h assignment deadlines, 48h interviews, and daily puzzle streak reminders |
| `run_sql_sandbox_query(p_query)` | Authenticated | Validates single read-only `SELECT` and delegates to `sql_sandbox.exec_inner` (`sql_sandbox_reader` role) |
