-- ============================================================================
-- Migration 000013: All 9 Unified Notification Triggers & Due-Reminder RPC
-- ============================================================================

-- 1. Faculty uploads / publishes notes
CREATE OR REPLACE FUNCTION public.notify_on_note_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_published = true AND (TG_OP = 'INSERT' OR OLD.is_published = false) THEN
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    SELECT
      sp.user_id,
      'notes',
      'New Course Notes Uploaded',
      'New notes published: ' || NEW.topic,
      '/student/notes',
      jsonb_build_object('note_id', NEW.id, 'subject_id', NEW.subject_id)
    FROM public.student_profiles sp
    JOIN public.profiles p ON p.id = sp.user_id
    WHERE p.is_active = true
      AND sp.department_id = NEW.department_id
      AND sp.course_id = NEW.course_id
      AND sp.semester_id = NEW.semester_id
      AND (NEW.all_sections = true OR sp.section_id = NEW.section_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_notes
AFTER INSERT OR UPDATE OF is_published ON public.notes
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_note_publish();

-- 2. New assignments are published
CREATE OR REPLACE FUNCTION public.notify_on_assignment_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sem_id uuid;
BEGIN
  IF NEW.is_published = true AND (TG_OP = 'INSERT' OR OLD.is_published = false) THEN
    SELECT semester_id INTO v_sem_id FROM public.subjects WHERE id = NEW.subject_id;
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    SELECT
      sp.user_id,
      'assignment',
      'New Assignment Published',
      NEW.title || ' — Due ' || to_char(NEW.due_at, 'YYYY-MM-DD HH24:MI'),
      '/student/assignments',
      jsonb_build_object('assignment_id', NEW.id)
    FROM public.student_profiles sp
    JOIN public.profiles p ON p.id = sp.user_id
    WHERE p.is_active = true
      AND sp.semester_id = v_sem_id
      AND (NEW.all_sections = true OR sp.section_id = NEW.section_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_assignments
AFTER INSERT OR UPDATE OF is_published ON public.assignments
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_assignment_publish();

-- 4. Timetable changes occur
CREATE OR REPLACE FUNCTION public.notify_on_timetable_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rec public.timetables%ROWTYPE;
  v_action text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_rec := OLD;
    v_action := 'removed';
  ELSIF TG_OP = 'UPDATE' THEN
    v_rec := NEW;
    v_action := 'updated';
  ELSE
    v_rec := NEW;
    v_action := 'scheduled';
  END IF;

  INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
  SELECT
    sp.user_id,
    'timetable',
    'Timetable ' || initcap(v_action),
    'A class slot in Room ' || v_rec.classroom || ' (' || to_char(v_rec.start_time, 'HH24:MI') || '–' || to_char(v_rec.end_time, 'HH24:MI') || ') was ' || v_action || '.',
    '/student/timetable',
    jsonb_build_object('timetable_id', v_rec.id)
  FROM public.student_profiles sp
  JOIN public.profiles p ON p.id = sp.user_id
  WHERE p.is_active = true AND sp.section_id = v_rec.section_id;

  INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
  VALUES (
    v_rec.faculty_id,
    'timetable',
    'Faculty Schedule ' || initcap(v_action),
    'Your lecture slot in Room ' || v_rec.classroom || ' (' || to_char(v_rec.start_time, 'HH24:MI') || ') was ' || v_action || '.',
    '/faculty/timetable',
    jsonb_build_object('timetable_id', v_rec.id)
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_notify_timetables
AFTER INSERT OR UPDATE OR DELETE ON public.timetables
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_timetable_change();

-- 5. New tests/exams are published
CREATE OR REPLACE FUNCTION public.notify_on_exam_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sem_id uuid;
BEGIN
  IF NEW.is_published = true AND (TG_OP = 'INSERT' OR OLD.is_published = false) THEN
    SELECT semester_id INTO v_sem_id FROM public.subjects WHERE id = NEW.subject_id;
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    SELECT
      sp.user_id,
      'exam',
      'New Exam Scheduled: ' || NEW.title,
      'Duration: ' || NEW.duration_minutes || ' mins • Window opens ' || to_char(NEW.starts_at, 'YYYY-MM-DD HH24:MI'),
      '/student/exams',
      jsonb_build_object('exam_id', NEW.id)
    FROM public.student_profiles sp
    JOIN public.profiles p ON p.id = sp.user_id
    WHERE p.is_active = true
      AND sp.semester_id = v_sem_id
      AND (NEW.all_sections = true OR sp.section_id = NEW.section_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_exams
AFTER INSERT OR UPDATE OF is_published ON public.exams
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_exam_publish();

-- 6. New job opportunities are added
CREATE OR REPLACE FUNCTION public.notify_on_job_publish()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_active = true AND (TG_OP = 'INSERT' OR OLD.is_active = false) THEN
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    SELECT
      p.id,
      'job',
      'New Job Opportunity: ' || NEW.company_name,
      NEW.role_title || ' (' || NEW.package_ctc || ') — ' || NEW.location,
      '/student/jobs',
      jsonb_build_object('job_id', NEW.id)
    FROM public.profiles p
    WHERE p.role = 'student' AND p.is_active = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_jobs
AFTER INSERT OR UPDATE OF is_active ON public.jobs
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_job_publish();

-- 8. Faculty provides assignment feedback / grades
CREATE OR REPLACE FUNCTION public.notify_on_assignment_feedback()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_title text;
BEGIN
  IF (NEW.status = 'graded' AND OLD.status IS DISTINCT FROM 'graded')
     OR (NEW.feedback IS DISTINCT FROM OLD.feedback AND NEW.feedback IS NOT NULL) THEN
    SELECT title INTO v_title FROM public.assignments WHERE id = NEW.assignment_id;
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    VALUES (
      NEW.student_id,
      'feedback',
      'Assignment Graded: ' || COALESCE(v_title, 'Assignment'),
      'Score: ' || COALESCE(NEW.marks_obtained::text, '—') || COALESCE(' • Feedback: ' || left(NEW.feedback, 80), ''),
      '/student/assignments',
      jsonb_build_object('assignment_id', NEW.assignment_id, 'submission_id', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_assignment_feedback
AFTER UPDATE ON public.assignment_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_assignment_feedback();

-- 3, 7, 9: Idempotent Due-Reminder Generator for Approaching Assignment Deadlines,
-- Approaching Interview Dates, and Daily Puzzle Streak Reminders
CREATE OR REPLACE FUNCTION public.generate_due_reminders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text;
  v_created integer := 0;
  v_rows integer;
BEGIN
  IF v_uid IS NULL THEN
    RETURN 0;
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid AND is_active = true;
  IF v_role <> 'student' THEN
    RETURN 0;
  END IF;

  -- (3) Assignment deadlines within 48 hours with no submission
  INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
  SELECT
    v_uid,
    'deadline',
    'Assignment Deadline Approaching',
    a.title || ' is due ' || to_char(a.due_at, 'YYYY-MM-DD HH24:MI'),
    '/student/assignments',
    jsonb_build_object('assignment_id', a.id, 'reminder_day', CURRENT_DATE)
  FROM public.assignments a
  JOIN public.subjects sub ON sub.id = a.subject_id
  JOIN public.student_profiles sp ON sp.user_id = v_uid
  WHERE a.is_published = true
    AND sp.semester_id = sub.semester_id
    AND (a.all_sections = true OR sp.section_id = a.section_id)
    AND a.due_at > now()
    AND a.due_at <= now() + interval '48 hours'
    AND NOT EXISTS (
      SELECT 1 FROM public.assignment_submissions s
      WHERE s.assignment_id = a.id AND s.student_id = v_uid
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_uid
        AND n.category = 'deadline'
        AND n.metadata->>'assignment_id' = a.id::text
        AND n.created_at > now() - interval '24 hours'
    );
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_created := v_created + v_rows;

  -- (7) Approaching interview dates within 48 hours
  INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
  SELECT
    v_uid,
    'interview',
    'Upcoming Interview Reminder',
    ja.company_name || ' (' || ja.role_title || ') interview at ' || to_char(ja.interview_date, 'YYYY-MM-DD HH24:MI'),
    '/student/tracker',
    jsonb_build_object('application_id', ja.id, 'reminder_day', CURRENT_DATE)
  FROM public.job_applications ja
  WHERE ja.student_id = v_uid
    AND ja.interview_date IS NOT NULL
    AND ja.interview_date > now()
    AND ja.interview_date <= now() + interval '48 hours'
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = v_uid
        AND n.category = 'interview'
        AND n.metadata->>'application_id' = ja.id::text
        AND n.created_at > now() - interval '24 hours'
    );
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_created := v_created + v_rows;

  -- (9) Daily puzzle streak reminder if student has not attempted today's puzzle yet
  IF NOT EXISTS (
    SELECT 1 FROM public.puzzle_attempts pa
    WHERE pa.user_id = v_uid AND pa.created_at::date = CURRENT_DATE
  ) AND NOT EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.user_id = v_uid
      AND n.category = 'puzzle'
      AND n.metadata->>'reminder_day' = CURRENT_DATE::text
  ) THEN
    INSERT INTO public.notifications (user_id, category, title, message, link, metadata)
    VALUES (
      v_uid,
      'puzzle',
      'Daily Puzzle Streak Reminder',
      'Solve today''s Daily Brain Challenge to keep your streak alive!',
      '/student/puzzles',
      jsonb_build_object('reminder_day', CURRENT_DATE)
    );
    v_created := v_created + 1;
  END IF;

  RETURN v_created;
END;
$$;
