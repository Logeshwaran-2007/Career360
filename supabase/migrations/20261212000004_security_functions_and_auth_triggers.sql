-- ============================================================================
-- Migration 000004: Security Functions, Auth Triggers & Sensitive RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_active FROM public.profiles WHERE id = auth.uid()), false);
$$;

CREATE OR REPLACE FUNCTION public.is_approved_faculty()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT (role = 'faculty' AND is_approved = true AND is_active = true)
     FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT (role = 'admin' AND is_active = true) FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_placement_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT (role IN ('placement_officer', 'admin') AND is_active = true)
     FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- Helper: check if student is eligible for a given dept/course/sem/section
CREATE OR REPLACE FUNCTION public.is_student_in_scope(
  p_dept uuid,
  p_course uuid,
  p_sem uuid,
  p_sec uuid,
  p_all_sections boolean
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_profiles sp
    WHERE sp.user_id = auth.uid()
      AND sp.department_id = p_dept
      AND sp.course_id = p_course
      AND sp.semester_id = p_sem
      AND (p_all_sections = true OR sp.section_id = p_sec)
  );
$$;

-- Central Audit Log Writer (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.write_audit_log(
  p_action text,
  p_entity_type text,
  p_entity_id text DEFAULT NULL,
  p_old_values jsonb DEFAULT NULL,
  p_new_values jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_role text;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_values, new_values)
  VALUES (auth.uid(), COALESCE(v_role, 'system'), p_action, p_entity_type, p_entity_id, p_old_values, p_new_values)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- Prevent clients from escalating role, is_approved, or is_active on profiles
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow postgres/supabase_admin/service_role or internal SECURITY DEFINER admin RPCs
  IF current_setting('role', true) IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('app.bypass_profile_guard', true) = 'true'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_approved IS DISTINCT FROM OLD.is_approved
     OR NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Unauthorized modification of protected profile fields (role/is_approved/is_active)';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_prevent_escalation
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Handle new auth.users signup safely (never trusts admin/placement role from metadata)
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
    INSERT INTO public.student_profiles (
      user_id, student_code, department_id, course_id, year, semester_id, section_id
    ) VALUES (
      NEW.id, v_student_code, v_dept_id, v_course_id, v_year, v_sem_id, v_sec_id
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

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Admin RPC: Approve or reject/revoke faculty account
CREATE OR REPLACE FUNCTION public.approve_faculty_account(
  p_faculty_user_id uuid,
  p_approve boolean,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_approved boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required';
  END IF;

  SELECT is_approved INTO v_old_approved
  FROM public.profiles
  WHERE id = p_faculty_user_id AND role = 'faculty';

  IF v_old_approved IS NULL THEN
    RAISE EXCEPTION 'Faculty profile not found';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'true', true);

  UPDATE public.profiles
  SET is_approved = p_approve,
      is_active = CASE WHEN p_approve THEN true ELSE is_active END
  WHERE id = p_faculty_user_id;

  IF p_approve THEN
    UPDATE public.faculty_profiles
    SET approved_by = auth.uid(),
        approved_at = now()
    WHERE user_id = p_faculty_user_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_values, new_values)
  VALUES (
    auth.uid(),
    'admin',
    CASE WHEN p_approve THEN 'faculty_approved' ELSE 'faculty_approval_revoked' END,
    'profiles',
    p_faculty_user_id::text,
    jsonb_build_object('is_approved', v_old_approved),
    jsonb_build_object('is_approved', p_approve, 'note', p_note)
  );

  INSERT INTO public.notifications (user_id, category, title, message, link)
  VALUES (
    p_faculty_user_id,
    'system',
    CASE WHEN p_approve THEN 'Faculty Access Approved' ELSE 'Faculty Access Updated' END,
    CASE WHEN p_approve
      THEN 'Your faculty account has been approved by an administrator. You now have access to the Faculty Portal.'
      ELSE COALESCE('Your faculty access was paused or not approved. ' || p_note, 'Your faculty access requires administrator review.')
    END,
    '/faculty'
  );
END;
$$;

-- Admin RPC: Activate or deactivate any user
CREATE OR REPLACE FUNCTION public.admin_set_user_status(
  p_user_id uuid,
  p_is_active boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required';
  END IF;

  IF p_user_id = auth.uid() AND p_is_active = false THEN
    RAISE EXCEPTION 'Administrators cannot deactivate their own account';
  END IF;

  SELECT is_active INTO v_old FROM public.profiles WHERE id = p_user_id;
  IF v_old IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'true', true);
  UPDATE public.profiles SET is_active = p_is_active WHERE id = p_user_id;

  PERFORM public.write_audit_log(
    CASE WHEN p_is_active THEN 'user_activated' ELSE 'user_deactivated' END,
    'profiles',
    p_user_id::text,
    jsonb_build_object('is_active', v_old),
    jsonb_build_object('is_active', p_is_active)
  );
END;
$$;

-- Admin RPC: Change user role
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  p_user_id uuid,
  p_role text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_role text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required';
  END IF;

  IF p_role NOT IN ('student', 'faculty', 'placement_officer', 'admin') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;

  SELECT role INTO v_old_role FROM public.profiles WHERE id = p_user_id;
  IF v_old_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'true', true);
  UPDATE public.profiles SET role = p_role WHERE id = p_user_id;

  PERFORM public.write_audit_log(
    'user_role_changed',
    'profiles',
    p_user_id::text,
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', p_role)
  );
END;
$$;

-- Attendance edit automatic audit trigger
CREATE OR REPLACE FUNCTION public.log_attendance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.remarks IS DISTINCT FROM NEW.remarks) THEN
    INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_values, new_values)
    VALUES (
      auth.uid(),
      COALESCE(public.get_my_role(), 'faculty'),
      'attendance_updated',
      'attendance',
      NEW.id::text,
      jsonb_build_object('status', OLD.status, 'remarks', OLD.remarks, 'student_id', OLD.student_id, 'date', OLD.attendance_date),
      jsonb_build_object('status', NEW.status, 'remarks', NEW.remarks, 'student_id', NEW.student_id, 'date', NEW.attendance_date)
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_attendance_audit
AFTER UPDATE ON public.attendance
FOR EACH ROW
EXECUTE FUNCTION public.log_attendance_change();

-- Timetable Conflict Validation Trigger (runs on INSERT or UPDATE)
CREATE OR REPLACE FUNCTION public.check_timetable_conflicts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conflict text;
BEGIN
  IF NEW.is_active = false THEN
    RETURN NEW;
  END IF;

  -- Faculty conflict
  SELECT 'Faculty already assigned to another class at this time' INTO v_conflict
  FROM public.timetables t
  WHERE t.id IS DISTINCT FROM NEW.id
    AND t.is_active = true
    AND t.academic_year = NEW.academic_year
    AND t.day_of_week = NEW.day_of_week
    AND t.faculty_id = NEW.faculty_id
    AND (NEW.start_time < t.end_time AND NEW.end_time > t.start_time)
  LIMIT 1;
  IF v_conflict IS NOT NULL THEN RAISE EXCEPTION '%', v_conflict; END IF;

  -- Classroom conflict
  SELECT 'Classroom is already booked at this time' INTO v_conflict
  FROM public.timetables t
  WHERE t.id IS DISTINCT FROM NEW.id
    AND t.is_active = true
    AND t.academic_year = NEW.academic_year
    AND t.day_of_week = NEW.day_of_week
    AND lower(trim(t.classroom)) = lower(trim(NEW.classroom))
    AND (NEW.start_time < t.end_time AND NEW.end_time > t.start_time)
  LIMIT 1;
  IF v_conflict IS NOT NULL THEN RAISE EXCEPTION '%', v_conflict; END IF;

  -- Student section conflict / duplicate class slot
  SELECT 'Section already has a class scheduled in this time slot' INTO v_conflict
  FROM public.timetables t
  WHERE t.id IS DISTINCT FROM NEW.id
    AND t.is_active = true
    AND t.academic_year = NEW.academic_year
    AND t.day_of_week = NEW.day_of_week
    AND t.section_id = NEW.section_id
    AND (NEW.start_time < t.end_time AND NEW.end_time > t.start_time)
  LIMIT 1;
  IF v_conflict IS NOT NULL THEN RAISE EXCEPTION '%', v_conflict; END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_timetables_conflict_check
BEFORE INSERT OR UPDATE ON public.timetables
FOR EACH ROW
EXECUTE FUNCTION public.check_timetable_conflicts();

-- Student atomic bookmark toggle for notes
CREATE OR REPLACE FUNCTION public.toggle_note_bookmark(p_note_id uuid)
RETURNS uuid[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bookmarks uuid[];
BEGIN
  SELECT bookmarked_note_ids INTO v_bookmarks
  FROM public.student_profiles
  WHERE user_id = auth.uid();

  IF v_bookmarks IS NULL THEN
    v_bookmarks := '{}';
  END IF;

  IF p_note_id = ANY(v_bookmarks) THEN
    v_bookmarks := array_remove(v_bookmarks, p_note_id);
  ELSE
    v_bookmarks := array_append(v_bookmarks, p_note_id);
  END IF;

  UPDATE public.student_profiles
  SET bookmarked_note_ids = v_bookmarks
  WHERE user_id = auth.uid();

  RETURN v_bookmarks;
END;
$$;
