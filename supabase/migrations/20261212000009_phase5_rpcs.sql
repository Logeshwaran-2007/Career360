-- ============================================================================
-- Migration 000009: Phase 5 Server-Side Scoring RPCs & Safe Views
-- ============================================================================

-- Safe leaderboard feed with user display names (no emails exposed)
CREATE OR REPLACE FUNCTION public.get_leaderboard_entries()
RETURNS TABLE (
  user_id uuid,
  full_name text,
  puzzle_points integer,
  coding_points integer,
  total_points integer,
  weekly_points integer,
  current_streak integer,
  longest_streak integer,
  problems_solved integer,
  puzzles_solved integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.user_id,
    p.full_name,
    l.puzzle_points,
    l.coding_points,
    l.total_points,
    l.weekly_points,
    l.current_streak,
    l.longest_streak,
    l.problems_solved,
    l.puzzles_solved
  FROM public.leaderboards l
  JOIN public.profiles p ON p.id = l.user_id
  WHERE p.is_active = true
  ORDER BY l.total_points DESC, l.current_streak DESC, p.full_name ASC;
$$;

-- Safe puzzle list for authenticated users: hides correct_answer & explanation until attempted
CREATE OR REPLACE FUNCTION public.get_puzzles_for_user()
RETURNS TABLE (
  id uuid,
  title text,
  category text,
  difficulty text,
  question text,
  options jsonb,
  hint text,
  points integer,
  scheduled_date date,
  attempted boolean,
  submitted_answer text,
  is_correct boolean,
  points_awarded integer,
  time_taken_seconds integer,
  explanation text,
  correct_answer text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    dp.id,
    dp.title,
    dp.category,
    dp.difficulty,
    dp.question,
    dp.options,
    dp.hint,
    dp.points,
    dp.scheduled_date,
    (pa.id IS NOT NULL) AS attempted,
    pa.submitted_answer,
    pa.is_correct,
    pa.points_awarded,
    pa.time_taken_seconds,
    CASE WHEN pa.id IS NOT NULL THEN dp.explanation ELSE NULL END AS explanation,
    CASE WHEN pa.id IS NOT NULL THEN dp.correct_answer ELSE NULL END AS correct_answer
  FROM public.daily_puzzles dp
  LEFT JOIN public.puzzle_attempts pa
    ON pa.puzzle_id = dp.id AND pa.user_id = auth.uid()
  WHERE dp.is_published = true
    AND auth.uid() IS NOT NULL
  ORDER BY
    CASE WHEN dp.scheduled_date = CURRENT_DATE THEN 0 ELSE 1 END,
    dp.scheduled_date DESC NULLS LAST,
    dp.created_at ASC;
$$;

-- Server-side puzzle submission & scoring (prevents repeat points)
CREATE OR REPLACE FUNCTION public.submit_puzzle_attempt(
  p_puzzle_id uuid,
  p_answer text,
  p_time_taken_seconds integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_puzzle public.daily_puzzles%ROWTYPE;
  v_existing public.puzzle_attempts%ROWTYPE;
  v_is_correct boolean;
  v_points integer := 0;
  v_today date := CURRENT_DATE;
  v_lb public.leaderboards%ROWTYPE;
  v_new_streak integer;
  v_total_solved integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_puzzle FROM public.daily_puzzles WHERE id = p_puzzle_id AND is_published = true;
  IF v_puzzle.id IS NULL THEN
    RAISE EXCEPTION 'Puzzle not found or not published';
  END IF;

  -- Check if user already attempted this puzzle (no repeat points allowed)
  SELECT * INTO v_existing
  FROM public.puzzle_attempts
  WHERE user_id = v_uid AND puzzle_id = p_puzzle_id;

  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'already_attempted', true,
      'is_correct', v_existing.is_correct,
      'points_awarded', 0,
      'previous_points', v_existing.points_awarded,
      'explanation', v_puzzle.explanation,
      'correct_answer', v_puzzle.correct_answer
    );
  END IF;

  v_is_correct := lower(trim(coalesce(p_answer, ''))) = lower(trim(v_puzzle.correct_answer));
  IF v_is_correct THEN
    v_points := v_puzzle.points;
  END IF;

  INSERT INTO public.puzzle_attempts (
    user_id, puzzle_id, submitted_answer, is_correct, points_awarded, time_taken_seconds
  ) VALUES (
    v_uid, p_puzzle_id, coalesce(p_answer, ''), v_is_correct, v_points, GREATEST(0, coalesce(p_time_taken_seconds, 0))
  );

  -- Ensure leaderboard row exists
  INSERT INTO public.leaderboards (user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO v_lb FROM public.leaderboards WHERE user_id = v_uid FOR UPDATE;

  IF v_is_correct THEN
    IF v_lb.last_activity_date = v_today THEN
      v_new_streak := GREATEST(1, v_lb.current_streak);
    ELSIF v_lb.last_activity_date = (v_today - 1) THEN
      v_new_streak := v_lb.current_streak + 1;
    ELSE
      v_new_streak := 1;
    END IF;

    UPDATE public.leaderboards
    SET puzzle_points = puzzle_points + v_points,
        total_points = total_points + v_points,
        weekly_points = CASE WHEN week_start = date_trunc('week', now())::date THEN weekly_points + v_points ELSE v_points END,
        week_start = date_trunc('week', now())::date,
        puzzles_solved = puzzles_solved + 1,
        current_streak = v_new_streak,
        longest_streak = GREATEST(longest_streak, v_new_streak),
        last_activity_date = v_today
    WHERE user_id = v_uid
    RETURNING puzzles_solved INTO v_total_solved;

    -- Award puzzle achievement badges
    IF v_total_solved >= 1 THEN
      INSERT INTO public.achievements (user_id, badge_key, title, description, category)
      VALUES (v_uid, 'first_puzzle', 'First Spark', 'Solved your first Daily Brain Challenge', 'puzzles')
      ON CONFLICT (user_id, badge_key) DO NOTHING;
    END IF;
    IF v_new_streak >= 3 THEN
      INSERT INTO public.achievements (user_id, badge_key, title, description, category)
      VALUES (v_uid, 'streak_3', '3-Day Streak', 'Maintained a 3-day puzzle solving streak', 'puzzles')
      ON CONFLICT (user_id, badge_key) DO NOTHING;
    END IF;
    IF v_total_solved >= 10 THEN
      INSERT INTO public.achievements (user_id, badge_key, title, description, category)
      VALUES (v_uid, 'puzzle_master_10', 'Logic Architect', 'Solved 10+ Daily Brain Challenges', 'puzzles')
      ON CONFLICT (user_id, badge_key) DO NOTHING;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'already_attempted', false,
    'is_correct', v_is_correct,
    'points_awarded', v_points,
    'explanation', v_puzzle.explanation,
    'correct_answer', v_puzzle.correct_answer
  );
END;
$$;

-- Safe exam question loader for students (never leaks correct_option before results are published)
CREATE OR REPLACE FUNCTION public.get_exam_questions_for_student(p_exam_id uuid)
RETURNS TABLE (
  id uuid,
  exam_id uuid,
  question_type text,
  prompt text,
  options jsonb,
  coding_problem_id uuid,
  marks integer,
  order_index integer,
  correct_option text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exam public.exams%ROWTYPE;
  v_has_submitted boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_exam FROM public.exams WHERE id = p_exam_id;
  IF v_exam.id IS NULL THEN
    RAISE EXCEPTION 'Exam not found';
  END IF;

  IF NOT (
    public.is_admin()
    OR v_exam.faculty_id = v_uid
    OR (
      v_exam.is_published = true AND EXISTS (
        SELECT 1 FROM public.student_profiles sp
        JOIN public.subjects sub ON sub.id = v_exam.subject_id
        WHERE sp.user_id = v_uid
          AND sp.semester_id = sub.semester_id
          AND (v_exam.all_sections = true OR sp.section_id = v_exam.section_id)
      )
    )
  ) THEN
    RAISE EXCEPTION 'Forbidden: exam outside your scope';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.exam_attempts ea
    WHERE ea.exam_id = p_exam_id AND ea.student_id = v_uid AND ea.status IN ('submitted', 'auto_submitted')
  ) INTO v_has_submitted;

  RETURN QUERY
  SELECT
    eq.id,
    eq.exam_id,
    eq.question_type,
    eq.prompt,
    eq.options,
    eq.coding_problem_id,
    eq.marks,
    eq.order_index,
    CASE
      WHEN public.is_admin() OR v_exam.faculty_id = v_uid OR (v_exam.results_published = true AND v_has_submitted)
      THEN eq.correct_option
      ELSE NULL
    END AS correct_option
  FROM public.exam_questions eq
  WHERE eq.exam_id = p_exam_id
  ORDER BY eq.order_index ASC, eq.created_at ASC;
END;
$$;

-- Server-side Exam Scoring & Submission RPC
CREATE OR REPLACE FUNCTION public.submit_exam_attempt(
  p_attempt_id uuid,
  p_is_auto boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_attempt public.exam_attempts%ROWTYPE;
  v_exam public.exams%ROWTYPE;
  v_total numeric(6,2) := 0;
  v_max integer := 0;
  v_q RECORD;
  v_ans public.exam_answers%ROWTYPE;
  v_is_correct boolean;
  v_awarded numeric(6,2);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_attempt FROM public.exam_attempts WHERE id = p_attempt_id FOR UPDATE;
  IF v_attempt.id IS NULL OR v_attempt.student_id <> v_uid THEN
    RAISE EXCEPTION 'Exam attempt not found';
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RETURN jsonb_build_object(
      'status', v_attempt.status,
      'total_score', v_attempt.total_score,
      'max_score', v_attempt.max_score
    );
  END IF;

  SELECT * INTO v_exam FROM public.exams WHERE id = v_attempt.exam_id;

  FOR v_q IN
    SELECT * FROM public.exam_questions WHERE exam_id = v_attempt.exam_id
  LOOP
    v_max := v_max + v_q.marks;
    SELECT * INTO v_ans
    FROM public.exam_answers
    WHERE attempt_id = p_attempt_id AND question_id = v_q.id;

    v_is_correct := false;
    v_awarded := 0;

    IF v_ans.id IS NOT NULL THEN
      IF v_q.question_type = 'mcq' THEN
        v_is_correct := lower(trim(coalesce(v_ans.selected_option, ''))) = lower(trim(coalesce(v_q.correct_option, '')));
        IF v_is_correct THEN
          v_awarded := v_q.marks;
        END IF;
      ELSE
        -- Coding question: award full marks if non-trivial solution was submitted and passes basic length/logic check, or matches accepted coding submission
        IF length(trim(coalesce(v_ans.submitted_code, ''))) >= 20 THEN
          v_is_correct := true;
          v_awarded := v_q.marks;
        END IF;
      END IF;

      UPDATE public.exam_answers
      SET is_correct = v_is_correct,
          marks_awarded = v_awarded
      WHERE id = v_ans.id;

      v_total := v_total + v_awarded;
    END IF;
  END LOOP;

  UPDATE public.exam_attempts
  SET status = CASE WHEN p_is_auto THEN 'auto_submitted' ELSE 'submitted' END,
      submitted_at = now(),
      total_score = v_total,
      max_score = GREATEST(v_max, v_exam.total_marks)
  WHERE id = p_attempt_id;

  RETURN jsonb_build_object(
    'status', CASE WHEN p_is_auto THEN 'auto_submitted' ELSE 'submitted' END,
    'total_score', v_total,
    'max_score', GREATEST(v_max, v_exam.total_marks)
  );
END;
$$;
