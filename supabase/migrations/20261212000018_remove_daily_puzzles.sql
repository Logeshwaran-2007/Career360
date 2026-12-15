-- ============================================================================
-- Migration 000018: Remove Daily Puzzles Feature Completely
-- ============================================================================

-- 1. Remove puzzle streak reminder logic from generate_due_reminders()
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

  RETURN v_created;
END;
$$;

-- 2. Clean up puzzle notifications & recalculate leaderboard totals from coding points only
DELETE FROM public.notifications WHERE category = 'puzzle';

UPDATE public.leaderboards
SET puzzle_points = 0,
    puzzles_solved = 0,
    total_points = coding_points;

-- 3. Drop puzzle RPCs and tables
DROP FUNCTION IF EXISTS public.get_puzzles_for_user();
DROP FUNCTION IF EXISTS public.submit_puzzle_attempt(uuid, text, integer);
DROP TABLE IF EXISTS public.puzzle_attempts CASCADE;
DROP TABLE IF EXISTS public.daily_puzzles CASCADE;

-- 4. Update login hint in portal_settings
UPDATE public.portal_settings
SET value = jsonb_set(
  value,
  '{login_hint}',
  to_jsonb(replace(coalesce(value->>'login_hint', ''), 'daily puzzles, ', ''))
)
WHERE key = 'student_registration_format';
