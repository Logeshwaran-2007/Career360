-- ============================================================================
-- Migration 000012: Qualify column references in get_exam_questions_for_student
-- ============================================================================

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
#variable_conflict use_column
DECLARE
  v_uid uuid := auth.uid();
  v_exam public.exams%ROWTYPE;
  v_has_submitted boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT e.* INTO v_exam FROM public.exams e WHERE e.id = p_exam_id;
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
