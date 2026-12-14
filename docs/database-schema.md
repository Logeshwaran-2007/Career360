# CAREER360 — Database Schema & Relationships

CAREER360 uses PostgreSQL 15 via Supabase with **36 normalized tables** in `public` plus an isolated **`sql_sandbox`** schema (4 practice tables) for DBMS SQL queries. Every table in `public` uses UUID primary keys, foreign key constraints, indexes, `created_at`/`updated_at` timestamps with `set_updated_at()` triggers, `CHECK` constraints, and Row-Level Security (RLS).

---

## Entity-Relationship Diagram (All 36 Tables)

```mermaid
erDiagram
  profiles ||--o| student_profiles : "has student profile"
  profiles ||--o| faculty_profiles : "has faculty profile"
  profiles ||--o{ student_enrollments : "enrolls"
  profiles ||--o{ faculty_assignments : "assigned"
  profiles ||--o{ education : "owns"
  profiles ||--o{ projects : "owns"
  profiles ||--o{ resumes : "creates"
  profiles ||--o{ notes : "uploads"
  profiles ||--o{ assignments : "creates"
  profiles ||--o{ assignment_submissions : "submits"
  profiles ||--o{ attendance : "student/faculty"
  profiles ||--o{ timetables : "teaches"
  profiles ||--o{ exams : "creates"
  profiles ||--o{ exam_attempts : "attempts"
  profiles ||--o{ jobs : "posts"
  profiles ||--o{ job_applications : "tracks"
  profiles ||--o{ saved_jobs : "bookmarks"
  profiles ||--o{ coding_problems : "authors"
  profiles ||--o{ coding_submissions : "submits"
  profiles ||--o{ daily_puzzles : "authors"
  profiles ||--o{ puzzle_attempts : "attempts"
  profiles ||--o| leaderboards : "ranks"
  profiles ||--o{ notifications : "receives"
  profiles ||--o{ announcements : "authors"
  profiles ||--o{ achievements : "earns"
  profiles ||--o{ audit_logs : "actors"

  departments ||--o{ courses : "contains"
  departments ||--o{ subjects : "owns"
  departments ||--o{ student_profiles : "belongs"
  departments ||--o{ faculty_profiles : "belongs"
  departments ||--o{ notes : "scoped"
  departments ||--o{ timetables : "scoped"
  departments ||--o{ announcements : "scoped"

  courses ||--o{ semesters : "has"
  courses ||--o{ subjects : "includes"
  courses ||--o{ student_enrollments : "in"
  courses ||--o{ timetables : "scoped"

  semesters ||--o{ sections : "splits into"
  semesters ||--o{ subjects : "schedules"
  semesters ||--o{ student_enrollments : "term"
  semesters ||--o{ notes : "scoped"
  semesters ||--o{ timetables : "scoped"

  sections ||--o{ student_enrollments : "assigns"
  sections ||--o{ faculty_assignments : "assigns"
  sections ||--o{ notes : "targets"
  sections ||--o{ assignments : "targets"
  sections ||--o{ attendance : "records"
  sections ||--o{ timetables : "books"
  sections ||--o{ exams : "targets"
  sections ||--o{ announcements : "targets"

  subjects ||--o{ faculty_assignments : "taught via"
  subjects ||--o{ notes : "topic of"
  subjects ||--o{ assignments : "for"
  subjects ||--o{ attendance : "for"
  subjects ||--o{ timetables : "slot for"
  subjects ||--o{ exams : "assesses"

  assignments ||--o{ assignment_submissions : "receives"
  exams ||--o{ exam_questions : "contains"
  exams ||--o{ exam_attempts : "has"
  exam_attempts ||--o{ exam_answers : "stores"
  exam_questions ||--o{ exam_answers : "answered in"
  coding_problems ||--o{ exam_questions : "referenced by"
  coding_problems ||--o{ coding_submissions : "tested by"
  daily_puzzles ||--o{ puzzle_attempts : "solved in"

  jobs ||--o{ job_applications : "applied to"
  jobs ||--o{ saved_jobs : "saved in"
  resumes ||--o{ job_applications : "attached to"
  skills ||--o{ skill_requirements : "required by"
```

---

## Table Groups & Responsibilities

### 1. Identity & Academic Structure (Tables 1–10)
| # | Table | Key Columns & Purpose | RLS Summary |
|---|-------|-----------------------|-------------|
| 1 | `profiles` | `id`, `email`, `full_name`, `role`, `is_approved`, `is_active`, `avatar_url` | Self, Admin, or active faculty/staff read; anti-escalation trigger blocks client role/approval edits |
| 2 | `departments` | `id`, `name`, `code` | Public read for registration; Admin write |
| 3 | `courses` | `department_id`, `name`, `code`, `duration_years`, `total_semesters` | Public read; Admin write |
| 4 | `semesters` | `course_id`, `semester_number`, `label`, `is_current` | Public read; Admin write |
| 5 | `sections` | `semester_id`, `name`, `capacity` | Public read; Admin write |
| 6 | `subjects` | `department_id`, `course_id`, `semester_id`, `code`, `name`, `credits`, `subject_type` | Public read; Admin write |
| 7 | `student_enrollments` | `student_id`, `department_id`, `course_id`, `semester_id`, `section_id`, `academic_year` | Student self, assigned faculty, Admin |
| 8 | `faculty_assignments` | `faculty_id`, `subject_id`, `section_id`, `academic_year`, `is_active` | Authenticated read; Admin write |
| 9 | `student_profiles` | `user_id`, `student_code`, `cgpa`, `technical_skills`, `certifications`, `internships`, `bookmarked_note_ids`, `internal_marks`, `interview_prep` | Student self, assigned faculty, Placement/Admin |
| 10 | `faculty_profiles` | `user_id`, `faculty_code`, `designation`, `requested_subjects`, `approved_by`, `approved_at` | Self, authenticated read, Admin manage |

### 2. Portfolio, Coursework & Scheduling (Tables 11–18)
| # | Table | Key Columns & Purpose | RLS Summary |
|---|-------|-----------------------|-------------|
| 11 | `education` | `user_id`, `institution`, `degree`, `field_of_study`, `grade` | Owner student or Admin |
| 12 | `projects` | `user_id`, `title`, `description`, `tech_stack`, `repo_url`, `live_url` | Owner student or Admin |
| 13 | `resumes` | `user_id`, `title`, `template_key`, `data`, `completeness_score`, `is_default` | Owner student or Admin |
| 14 | `notes` | `faculty_id`, `department_id`, `course_id`, `semester_id`, `subject_id`, `section_id`, `all_sections`, `file_path`, `is_published` | Approved faculty write own; students read matching dept/course/sem + section/`all_sections` |
| 15 | `assignments` | `faculty_id`, `subject_id`, `section_id`, `all_sections`, `title`, `max_marks`, `due_at` | Approved faculty write own; eligible students read |
| 16 | `assignment_submissions` | `assignment_id`, `student_id`, `file_path`, `marks_obtained`, `feedback`, `status` | Student own; assignment faculty; Admin |
| 17 | `attendance` | `student_id`, `subject_id`, `section_id`, `faculty_id`, `attendance_date`, `status` | Student own only; assigned faculty mark/edit (`trg_attendance_audit` logs edits) |
| 18 | `timetables` | `section_id`, `subject_id`, `faculty_id`, `day_of_week`, `start_time`, `end_time`, `classroom` | Admin write (`trg_timetables_conflict_check` rejects overlaps); scoped student/faculty read |

### 3. Assessments, Career, Coding, Puzzles & Governance (Tables 19–36)
| # | Table | Key Columns & Purpose | RLS Summary |
|---|-------|-----------------------|-------------|
| 19 | `exams` | `faculty_id`, `subject_id`, `section_id`, `all_sections`, `duration_minutes`, `starts_at`, `ends_at`, `is_published`, `results_published` | Faculty own; eligible students read published |
| 20 | `exam_questions` | `exam_id`, `question_type`, `prompt`, `options`, `correct_option`, `marks` | Faculty/Admin only; students use `get_exam_questions_for_student()` RPC |
| 21 | `exam_attempts` | `exam_id`, `student_id`, `started_at`, `submitted_at`, `status`, `total_score` | Student own; exam faculty; Admin |
| 22 | `exam_answers` | `attempt_id`, `question_id`, `selected_option`, `submitted_code`, `marks_awarded` | Student own while `in_progress`; faculty/Admin |
| 23 | `jobs` | `posted_by`, `company_name`, `role_title`, `required_skills`, `package_ctc`, `deadline`, `is_active` | Placement Officer/Admin write; active read |
| 24 | `job_applications` | `student_id`, `job_id`, `resume_id`, `status`, `interview_date` | Student owner or Placement/Admin |
| 25 | `saved_jobs` | `student_id`, `job_id` | Student owner or Admin |
| 26 | `skills` | `name`, `category`, `description` | Authenticated read; Placement/Admin write |
| 27 | `skill_requirements` | `role_name`, `skill_id`, `required_level`, `priority` | Authenticated read; Placement/Admin write |
| 28 | `coding_problems` | `slug`, `title`, `subject_category`, `topic`, `difficulty`, `test_cases`, `is_sql` | Published read; Admin/approved faculty write |
| 29 | `coding_submissions` | `user_id`, `problem_id`, `language`, `status`, `execution_mode`, `runtime_ms` | Owner or Admin |
| 30 | `daily_puzzles` | `title`, `category`, `difficulty`, `correct_answer`, `explanation`, `points`, `scheduled_date` | Admin only; users query via `get_puzzles_for_user()` RPC |
| 31 | `puzzle_attempts` | `user_id`, `puzzle_id`, `is_correct`, `points_awarded` (UNIQUE user+puzzle) | Scored via `submit_puzzle_attempt()` RPC |
| 32 | `leaderboards` | `user_id`, `puzzle_points`, `coding_points`, `total_points`, `weekly_points`, `current_streak` | Authenticated read; updated server-side |
| 33 | `notifications` | `user_id`, `category`, `title`, `message`, `is_read` | Owner read/update/delete; triggers/Admin insert |
| 34 | `announcements` | `author_id`, `department_id`, `section_id`, `target_role`, `priority`, `is_pinned` | Role-scoped read; approved faculty/Admin write |
| 35 | `achievements` | `user_id`, `badge_key`, `title`, `category` | Authenticated read; server-side award |
| 36 | `audit_logs` | `actor_id`, `actor_role`, `action`, `entity_type`, `old_values`, `new_values` | Admin read-only; written via `SECURITY DEFINER` triggers/RPCs |

### 4. Isolated SQL Practice Schema (`sql_sandbox`)
- Tables: `sql_sandbox.departments`, `sql_sandbox.employees`, `sql_sandbox.customers`, `sql_sandbox.orders`.
- Queried exclusively through `public.run_sql_sandbox_query(p_query)` → `sql_sandbox.exec_inner(v_clean)` owned by restricted `sql_sandbox_reader` role.
