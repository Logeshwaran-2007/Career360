-- ============================================================================
-- Migration 000003: Assessments, Career, Coding, Puzzles & System Tables (19-36)
-- ============================================================================

-- 19. exams
CREATE TABLE public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.sections(id) ON DELETE CASCADE,
  all_sections boolean NOT NULL DEFAULT false,
  title text NOT NULL,
  description text,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  total_marks integer NOT NULL CHECK (total_marks > 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  results_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (all_sections = true OR section_id IS NOT NULL)
);

CREATE INDEX idx_exams_subject_section ON public.exams(subject_id, section_id);
CREATE INDEX idx_exams_faculty_id ON public.exams(faculty_id);

-- 28. coding_problems (created before exam_questions so exam_questions can reference it)
CREATE TABLE public.coding_problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  subject_category text NOT NULL CHECK (subject_category IN ('DSA', 'OOPS', 'DBMS', 'OS', 'CN', 'Languages')),
  topic text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  description text NOT NULL,
  input_format text,
  output_format text,
  constraints text,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  hints text[] NOT NULL DEFAULT '{}',
  starter_code jsonb NOT NULL DEFAULT '{}'::jsonb,
  test_cases jsonb NOT NULL DEFAULT '[]'::jsonb,
  supported_languages text[] NOT NULL DEFAULT ARRAY['python', 'javascript', 'cpp', 'java', 'c'],
  is_sql boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coding_problems_cat_diff ON public.coding_problems(subject_category, difficulty);

-- 20. exam_questions
CREATE TABLE public.exam_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  question_type text NOT NULL CHECK (question_type IN ('mcq', 'coding')),
  prompt text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_option text,
  coding_problem_id uuid REFERENCES public.coding_problems(id) ON DELETE SET NULL,
  marks integer NOT NULL DEFAULT 1 CHECK (marks > 0),
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_exam_questions_exam_id ON public.exam_questions(exam_id);

-- 21. exam_attempts
CREATE TABLE public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'auto_submitted')),
  total_score numeric(6,2) NOT NULL DEFAULT 0,
  max_score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (exam_id, student_id)
);

CREATE INDEX idx_exam_attempts_student ON public.exam_attempts(student_id);

-- 22. exam_answers
CREATE TABLE public.exam_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.exam_questions(id) ON DELETE CASCADE,
  selected_option text,
  submitted_code text,
  language text,
  is_correct boolean,
  marks_awarded numeric(6,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_exam_answers_attempt ON public.exam_answers(attempt_id);

-- 23. jobs
CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  role_title text NOT NULL,
  description text NOT NULL,
  required_skills text[] NOT NULL DEFAULT '{}',
  eligibility text,
  location text NOT NULL,
  package_ctc text NOT NULL,
  job_type text NOT NULL DEFAULT 'full_time' CHECK (job_type IN ('full_time', 'internship')),
  deadline timestamptz NOT NULL,
  external_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_jobs_active_deadline ON public.jobs(is_active, deadline);

-- 24. job_applications
CREATE TABLE public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  resume_id uuid REFERENCES public.resumes(id) ON DELETE SET NULL,
  company_name text NOT NULL,
  role_title text NOT NULL,
  location text,
  salary_package text,
  applied_date date NOT NULL DEFAULT CURRENT_DATE,
  job_link text,
  job_description text,
  interview_date timestamptz,
  status text NOT NULL DEFAULT 'Applied' CHECK (
    status IN ('Applied', 'Under Review', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected')
  ),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_job_applications_student_status ON public.job_applications(student_id, status);

-- 25. saved_jobs
CREATE TABLE public.saved_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, job_id)
);

CREATE INDEX idx_saved_jobs_student ON public.saved_jobs(student_id);

-- 26. skills
CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 27. skill_requirements
CREATE TABLE public.skill_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name text NOT NULL,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  required_level integer NOT NULL DEFAULT 3 CHECK (required_level BETWEEN 1 AND 5),
  priority text NOT NULL DEFAULT 'must_have' CHECK (priority IN ('must_have', 'good_to_have')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role_name, skill_id)
);

CREATE INDEX idx_skill_requirements_role ON public.skill_requirements(role_name);

-- 29. coding_submissions
CREATE TABLE public.coding_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  problem_id uuid NOT NULL REFERENCES public.coding_problems(id) ON DELETE CASCADE,
  language text NOT NULL,
  source_code text NOT NULL,
  status text NOT NULL CHECK (status IN ('Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Demo Passed')),
  passed_cases integer NOT NULL DEFAULT 0,
  total_cases integer NOT NULL DEFAULT 0,
  runtime_ms integer,
  execution_mode text NOT NULL DEFAULT 'demo' CHECK (execution_mode IN ('judge0', 'sql_sandbox', 'demo')),
  stdout text,
  stderr text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coding_submissions_user_problem ON public.coding_submissions(user_id, problem_id);

-- 30. daily_puzzles
CREATE TABLE public.daily_puzzles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (
    category IN (
      'Logical reasoning',
      'Mathematical aptitude',
      'Programming puzzles',
      'Pattern recognition',
      'Database puzzles',
      'Output prediction',
      'Debugging challenges',
      'General technical knowledge'
    )
  ),
  difficulty text NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_answer text NOT NULL,
  hint text,
  explanation text NOT NULL,
  points integer NOT NULL DEFAULT 10 CHECK (points > 0),
  scheduled_date date,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_daily_puzzles_scheduled ON public.daily_puzzles(scheduled_date, is_published);

-- 31. puzzle_attempts
CREATE TABLE public.puzzle_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  puzzle_id uuid NOT NULL REFERENCES public.daily_puzzles(id) ON DELETE CASCADE,
  submitted_answer text NOT NULL,
  is_correct boolean NOT NULL,
  points_awarded integer NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  time_taken_seconds integer NOT NULL DEFAULT 0 CHECK (time_taken_seconds >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, puzzle_id)
);

CREATE INDEX idx_puzzle_attempts_user ON public.puzzle_attempts(user_id);

-- 32. leaderboards
CREATE TABLE public.leaderboards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  puzzle_points integer NOT NULL DEFAULT 0,
  coding_points integer NOT NULL DEFAULT 0,
  total_points integer NOT NULL DEFAULT 0,
  weekly_points integer NOT NULL DEFAULT 0,
  week_start date NOT NULL DEFAULT date_trunc('week', now())::date,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_activity_date date,
  problems_solved integer NOT NULL DEFAULT 0,
  puzzles_solved integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_leaderboards_total_points ON public.leaderboards(total_points DESC);

-- 33. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN ('notes', 'assignment', 'deadline', 'timetable', 'exam', 'job', 'interview', 'feedback', 'puzzle', 'system')
  ),
  title text NOT NULL,
  message text NOT NULL,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);

-- 34. announcements
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  department_id uuid REFERENCES public.departments(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.sections(id) ON DELETE CASCADE,
  target_role text NOT NULL DEFAULT 'all' CHECK (target_role IN ('all', 'student', 'faculty')),
  title text NOT NULL,
  content text NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_announcements_created ON public.announcements(created_at DESC);

-- 35. achievements
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_key text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  earned_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_key)
);

CREATE INDEX idx_achievements_user ON public.achievements(user_id);

-- 36. audit_logs
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- Attach updated_at triggers to tables 19-36
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'exams','coding_problems','exam_questions','exam_attempts','exam_answers',
    'jobs','job_applications','saved_jobs','skills','skill_requirements',
    'coding_submissions','daily_puzzles','puzzle_attempts','leaderboards',
    'notifications','announcements','achievements','audit_logs'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl, tbl
    );
  END LOOP;
END;
$$;
