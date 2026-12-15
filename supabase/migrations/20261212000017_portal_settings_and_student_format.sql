-- ============================================================================
-- Migration 000017: Admin-Editable Student Registration/Login Format & Enrollment RPC
-- ============================================================================

-- 1. Extend student_profiles with optional subject selection & custom attributes
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS selected_subject_ids uuid[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS custom_attributes jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 2. Portal settings table (Admin writes, public reads registration format)
CREATE TABLE IF NOT EXISTS public.portal_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_portal_settings_updated_at
BEFORE UPDATE ON public.portal_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "portal_settings_select_all" ON public.portal_settings;
CREATE POLICY "portal_settings_select_all" ON public.portal_settings
FOR SELECT USING (true);

DROP POLICY IF EXISTS "portal_settings_admin_write" ON public.portal_settings;
CREATE POLICY "portal_settings_admin_write" ON public.portal_settings
FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO public.portal_settings (key, value)
VALUES (
  'student_registration_format',
  '{
    "portal_title": "Student Portal Registration",
    "portal_subtitle": "Enroll with your institutional profile and section",
    "login_hint": "Access coursework, notes, coding arena, daily puzzles, resume builder, and job tracker.",
    "student_id_label": "Student ID",
    "student_id_placeholder": "CSE2026-001",
    "email_placeholder": "student@career360.edu",
    "allowed_email_domain": "",
    "show_student_id": true,
    "require_student_id": true,
    "show_year": true,
    "show_semester": true,
    "show_section": true,
    "show_subjects": true,
    "require_subjects": false,
    "allowed_semester_numbers": [],
    "custom_fields": []
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- 3. Update handle_new_user() to persist selected_subject_ids & custom_attributes on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_reg_type text := COALESCE(v_meta->>'registration_type', 'student');
  v_full_name text := COALESCE(NULLIF(trim(v_meta->>'full_name'), ''), split_part(NEW.email, '@', 1));
  v_role text;
  v_is_approved boolean;
  v_dept_id uuid := NULLIF(v_meta->>'department_id', '')::uuid;
  v_course_id uuid := NULLIF(v_meta->>'course_id', '')::uuid;
  v_sem_id uuid := NULLIF(v_meta->>'semester_id', '')::uuid;
  v_sec_id uuid := NULLIF(v_meta->>'section_id', '')::uuid;
  v_year int := COALESCE(NULLIF(v_meta->>'year', '')::int, 1);
  v_student_code text;
  v_faculty_code text;
  v_req_subjects text[];
  v_selected_subjects uuid[] := '{}';
  v_custom_attrs jsonb := COALESCE(v_meta->'custom_attributes', '{}'::jsonb);
BEGIN
  IF v_reg_type = 'faculty' THEN
    v_role := 'faculty';
    v_is_approved := false;
  ELSE
    v_role := 'student';
    v_is_approved := true;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role, is_approved, is_active)
  VALUES (NEW.id, NEW.email, v_full_name, v_role, v_is_approved, true);

  IF v_role = 'student' THEN
    v_student_code := COALESCE(NULLIF(trim(v_meta->>'student_code'), ''), 'STU-' || upper(substr(NEW.id::text, 1, 8)));

    BEGIN
      SELECT COALESCE(array_agg(elem::uuid), '{}')
        INTO v_selected_subjects
        FROM jsonb_array_elements_text(COALESCE(v_meta->'selected_subject_ids', '[]'::jsonb)) AS elem
        WHERE elem ~* '^[0-9a-f-]{36}$';
    EXCEPTION WHEN OTHERS THEN
      v_selected_subjects := '{}';
    END;

    INSERT INTO public.student_profiles (
      user_id, student_code, department_id, course_id, year, semester_id, section_id,
      selected_subject_ids, custom_attributes
    ) VALUES (
      NEW.id, v_student_code, v_dept_id, v_course_id, v_year, v_sem_id, v_sec_id,
      COALESCE(v_selected_subjects, '{}'),
      CASE WHEN jsonb_typeof(v_custom_attrs) = 'object' THEN v_custom_attrs ELSE '{}'::jsonb END
    );

    IF v_dept_id IS NOT NULL AND v_course_id IS NOT NULL AND v_sem_id IS NOT NULL AND v_sec_id IS NOT NULL THEN
      INSERT INTO public.student_enrollments (
        student_id, department_id, course_id, semester_id, section_id
      ) VALUES (
        NEW.id, v_dept_id, v_course_id, v_sem_id, v_sec_id
      ) ON CONFLICT DO NOTHING;
    END IF;

    INSERT INTO public.leaderboards (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  ELSE
    v_faculty_code := COALESCE(NULLIF(trim(v_meta->>'faculty_code'), ''), 'FAC-' || upper(substr(NEW.id::text, 1, 8)));
    SELECT COALESCE(array_agg(elem), '{}')
      INTO v_req_subjects
      FROM jsonb_array_elements_text(COALESCE(v_meta->'requested_subjects', '[]'::jsonb)) AS elem;

    INSERT INTO public.faculty_profiles (
      user_id, faculty_code, department_id, designation, requested_subjects
    ) VALUES (
      NEW.id,
      v_faculty_code,
      v_dept_id,
      COALESCE(NULLIF(trim(v_meta->>'designation'), ''), 'Assistant Professor'),
      v_req_subjects
    );

    INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_values)
    VALUES (
      NEW.id,
      'faculty',
      'faculty_access_requested',
      'faculty_profiles',
      NEW.id::text,
      jsonb_build_object('email', NEW.email, 'faculty_code', v_faculty_code)
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 4. Admin RPC: Update a student's academic enrollment (semester, section, course, subjects, ID)
CREATE OR REPLACE FUNCTION public.admin_update_student_enrollment(
  p_student_user_id uuid,
  p_student_code text,
  p_department_id uuid,
  p_course_id uuid,
  p_year integer,
  p_semester_id uuid,
  p_section_id uuid,
  p_selected_subject_ids uuid[] DEFAULT '{}'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required';
  END IF;

  UPDATE public.student_profiles
  SET student_code = COALESCE(NULLIF(trim(p_student_code), ''), student_code),
      department_id = p_department_id,
      course_id = p_course_id,
      year = COALESCE(p_year, year),
      semester_id = p_semester_id,
      section_id = p_section_id,
      selected_subject_ids = COALESCE(p_selected_subject_ids, '{}')
  WHERE user_id = p_student_user_id;

  IF p_department_id IS NOT NULL AND p_course_id IS NOT NULL AND p_semester_id IS NOT NULL AND p_section_id IS NOT NULL THEN
    INSERT INTO public.student_enrollments (student_id, department_id, course_id, semester_id, section_id)
    VALUES (p_student_user_id, p_department_id, p_course_id, p_semester_id, p_section_id)
    ON CONFLICT DO NOTHING;
  END IF;

  PERFORM public.write_audit_log(
    'student_enrollment_updated',
    'student_profiles',
    p_student_user_id::text,
    NULL,
    jsonb_build_object(
      'student_code', p_student_code,
      'department_id', p_department_id,
      'course_id', p_course_id,
      'year', p_year,
      'semester_id', p_semester_id,
      'section_id', p_section_id
    )
  );
END;
$$;
