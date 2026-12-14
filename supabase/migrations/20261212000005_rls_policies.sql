-- ============================================================================
-- Migration 000005: Row Level Security (RLS) Across All 36 Tables
-- ============================================================================

-- Enable RLS on all 36 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_puzzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puzzle_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (
  id = auth.uid()
  OR public.is_admin()
  OR (public.is_approved_faculty() AND role = 'student')
  OR (role IN ('faculty', 'placement_officer', 'admin') AND is_active = true)
);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (
  id = auth.uid() OR public.is_admin()
) WITH CHECK (
  id = auth.uid() OR public.is_admin()
);

-- ---------------------------------------------------------------------------
-- 2-6. Academic Catalog (publicly readable for registration dropdowns; admin writes)
-- ---------------------------------------------------------------------------
CREATE POLICY "departments_select_all" ON public.departments FOR SELECT USING (true);
CREATE POLICY "departments_admin_write" ON public.departments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "courses_select_all" ON public.courses FOR SELECT USING (true);
CREATE POLICY "courses_admin_write" ON public.courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "semesters_select_all" ON public.semesters FOR SELECT USING (true);
CREATE POLICY "semesters_admin_write" ON public.semesters FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "sections_select_all" ON public.sections FOR SELECT USING (true);
CREATE POLICY "sections_admin_write" ON public.sections FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "subjects_select_all" ON public.subjects FOR SELECT USING (true);
CREATE POLICY "subjects_admin_write" ON public.subjects FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7. student_enrollments
-- ---------------------------------------------------------------------------
CREATE POLICY "enrollments_select" ON public.student_enrollments FOR SELECT USING (
  student_id = auth.uid()
  OR public.is_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.faculty_assignments fa
      WHERE fa.faculty_id = auth.uid() AND fa.section_id = student_enrollments.section_id AND fa.is_active = true
    )
  )
);
CREATE POLICY "enrollments_admin_write" ON public.student_enrollments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. faculty_assignments
-- ---------------------------------------------------------------------------
CREATE POLICY "faculty_assignments_select" ON public.faculty_assignments FOR SELECT USING (
  faculty_id = auth.uid() OR public.is_admin() OR auth.uid() IS NOT NULL
);
CREATE POLICY "faculty_assignments_admin_write" ON public.faculty_assignments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 9. student_profiles (private to student, assigned faculty, or admin)
-- ---------------------------------------------------------------------------
CREATE POLICY "student_profiles_select" ON public.student_profiles FOR SELECT USING (
  user_id = auth.uid()
  OR public.is_admin()
  OR public.is_placement_or_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.faculty_assignments fa
      WHERE fa.faculty_id = auth.uid() AND fa.section_id = student_profiles.section_id AND fa.is_active = true
    )
  )
);
CREATE POLICY "student_profiles_update_own" ON public.student_profiles FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "student_profiles_admin_insert_del" ON public.student_profiles FOR INSERT WITH CHECK (public.is_admin() OR user_id = auth.uid());
CREATE POLICY "student_profiles_admin_delete" ON public.student_profiles FOR DELETE USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 10. faculty_profiles
-- ---------------------------------------------------------------------------
CREATE POLICY "faculty_profiles_select" ON public.faculty_profiles FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin() OR auth.uid() IS NOT NULL
);
CREATE POLICY "faculty_profiles_update" ON public.faculty_profiles FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "faculty_profiles_admin_write" ON public.faculty_profiles FOR DELETE USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 11-13. education, projects, resumes (strictly owned by student, or admin)
-- ---------------------------------------------------------------------------
CREATE POLICY "education_owner_or_admin" ON public.education FOR ALL USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "projects_owner_or_admin" ON public.projects FOR ALL USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "resumes_owner_or_admin" ON public.resumes FOR ALL USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

-- ---------------------------------------------------------------------------
-- 14. notes (visibility by department, course, semester, and section/all_sections)
-- ---------------------------------------------------------------------------
CREATE POLICY "notes_select" ON public.notes FOR SELECT USING (
  public.is_admin()
  OR faculty_id = auth.uid()
  OR (
    is_published = true
    AND public.is_active_user()
    AND public.is_student_in_scope(department_id, course_id, semester_id, section_id, all_sections)
  )
);
CREATE POLICY "notes_faculty_insert" ON public.notes FOR INSERT WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);
CREATE POLICY "notes_faculty_update" ON public.notes FOR UPDATE USING (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
) WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);
CREATE POLICY "notes_faculty_delete" ON public.notes FOR DELETE USING (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);

-- ---------------------------------------------------------------------------
-- 15. assignments
-- ---------------------------------------------------------------------------
CREATE POLICY "assignments_select" ON public.assignments FOR SELECT USING (
  public.is_admin()
  OR faculty_id = auth.uid()
  OR (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.student_profiles sp
      JOIN public.subjects sub ON sub.id = assignments.subject_id
      WHERE sp.user_id = auth.uid()
        AND sp.semester_id = sub.semester_id
        AND (assignments.all_sections = true OR sp.section_id = assignments.section_id)
    )
  )
);
CREATE POLICY "assignments_faculty_write" ON public.assignments FOR ALL USING (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
) WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);

-- ---------------------------------------------------------------------------
-- 16. assignment_submissions (student sees own; faculty sees their assignment's)
-- ---------------------------------------------------------------------------
CREATE POLICY "submissions_select" ON public.assignment_submissions FOR SELECT USING (
  student_id = auth.uid()
  OR public.is_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_submissions.assignment_id AND a.faculty_id = auth.uid()
    )
  )
);
CREATE POLICY "submissions_student_insert" ON public.assignment_submissions FOR INSERT WITH CHECK (
  student_id = auth.uid() AND public.get_my_role() = 'student'
);
CREATE POLICY "submissions_update" ON public.assignment_submissions FOR UPDATE USING (
  public.is_admin()
  OR (student_id = auth.uid() AND status <> 'graded')
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.assignments a
      WHERE a.id = assignment_submissions.assignment_id AND a.faculty_id = auth.uid()
    )
  )
);
CREATE POLICY "submissions_admin_delete" ON public.assignment_submissions FOR DELETE USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 17. attendance (student sees ONLY own; approved faculty manages assigned sections)
-- ---------------------------------------------------------------------------
CREATE POLICY "attendance_select" ON public.attendance FOR SELECT USING (
  student_id = auth.uid()
  OR public.is_admin()
  OR (
    public.is_approved_faculty() AND (
      faculty_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.faculty_assignments fa
        WHERE fa.faculty_id = auth.uid() AND fa.section_id = attendance.section_id AND fa.subject_id = attendance.subject_id
      )
    )
  )
);
CREATE POLICY "attendance_faculty_insert" ON public.attendance FOR INSERT WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);
CREATE POLICY "attendance_faculty_update" ON public.attendance FOR UPDATE USING (
  public.is_admin() OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.faculty_assignments fa
      WHERE fa.faculty_id = auth.uid() AND fa.section_id = attendance.section_id AND fa.subject_id = attendance.subject_id
    )
  )
);
CREATE POLICY "attendance_admin_delete" ON public.attendance FOR DELETE USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- 18. timetables
-- ---------------------------------------------------------------------------
CREATE POLICY "timetables_select" ON public.timetables FOR SELECT USING (
  public.is_admin()
  OR faculty_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.student_profiles sp
    WHERE sp.user_id = auth.uid() AND sp.section_id = timetables.section_id
  )
);
CREATE POLICY "timetables_admin_write" ON public.timetables FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 19-22. exams, exam_questions, exam_attempts, exam_answers
-- ---------------------------------------------------------------------------
CREATE POLICY "exams_select" ON public.exams FOR SELECT USING (
  public.is_admin()
  OR faculty_id = auth.uid()
  OR (
    is_published = true AND EXISTS (
      SELECT 1 FROM public.student_profiles sp
      JOIN public.subjects sub ON sub.id = exams.subject_id
      WHERE sp.user_id = auth.uid()
        AND sp.semester_id = sub.semester_id
        AND (exams.all_sections = true OR sp.section_id = exams.section_id)
    )
  )
);
CREATE POLICY "exams_faculty_write" ON public.exams FOR ALL USING (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
) WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND faculty_id = auth.uid())
);

-- Students NEVER select exam_questions directly (protects correct_option); they use SECURITY DEFINER RPC
CREATE POLICY "exam_questions_faculty_admin" ON public.exam_questions FOR ALL USING (
  public.is_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.exams e WHERE e.id = exam_questions.exam_id AND e.faculty_id = auth.uid()
    )
  )
) WITH CHECK (
  public.is_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.exams e WHERE e.id = exam_questions.exam_id AND e.faculty_id = auth.uid()
    )
  )
);

CREATE POLICY "exam_attempts_select" ON public.exam_attempts FOR SELECT USING (
  student_id = auth.uid()
  OR public.is_admin()
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.exams e WHERE e.id = exam_attempts.exam_id AND e.faculty_id = auth.uid()
    )
  )
);
CREATE POLICY "exam_attempts_student_insert" ON public.exam_attempts FOR INSERT WITH CHECK (
  student_id = auth.uid() AND public.get_my_role() = 'student'
);
CREATE POLICY "exam_attempts_update" ON public.exam_attempts FOR UPDATE USING (
  public.is_admin() OR (student_id = auth.uid() AND status = 'in_progress')
);

CREATE POLICY "exam_answers_select" ON public.exam_answers FOR SELECT USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.exam_attempts ea WHERE ea.id = exam_answers.attempt_id AND ea.student_id = auth.uid()
  )
  OR (
    public.is_approved_faculty() AND EXISTS (
      SELECT 1 FROM public.exam_attempts ea
      JOIN public.exams e ON e.id = ea.exam_id
      WHERE ea.id = exam_answers.attempt_id AND e.faculty_id = auth.uid()
    )
  )
);
CREATE POLICY "exam_answers_student_write" ON public.exam_answers FOR ALL USING (
  public.is_admin() OR EXISTS (
    SELECT 1 FROM public.exam_attempts ea
    WHERE ea.id = exam_answers.attempt_id AND ea.student_id = auth.uid() AND ea.status = 'in_progress'
  )
) WITH CHECK (
  public.is_admin() OR EXISTS (
    SELECT 1 FROM public.exam_attempts ea
    WHERE ea.id = exam_answers.attempt_id AND ea.student_id = auth.uid() AND ea.status = 'in_progress'
  )
);

-- ---------------------------------------------------------------------------
-- 23-27. jobs, job_applications, saved_jobs, skills, skill_requirements
-- ---------------------------------------------------------------------------
CREATE POLICY "jobs_select" ON public.jobs FOR SELECT USING (
  is_active = true OR public.is_placement_or_admin()
);
CREATE POLICY "jobs_placement_admin_write" ON public.jobs FOR ALL USING (
  public.is_placement_or_admin()
) WITH CHECK (
  public.is_placement_or_admin()
);

CREATE POLICY "job_applications_owner" ON public.job_applications FOR ALL USING (
  student_id = auth.uid() OR public.is_placement_or_admin()
) WITH CHECK (
  student_id = auth.uid() OR public.is_placement_or_admin()
);

CREATE POLICY "saved_jobs_owner" ON public.saved_jobs FOR ALL USING (
  student_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  student_id = auth.uid() OR public.is_admin()
);

CREATE POLICY "skills_select_all" ON public.skills FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "skills_admin_write" ON public.skills FOR ALL USING (public.is_placement_or_admin()) WITH CHECK (public.is_placement_or_admin());

CREATE POLICY "skill_requirements_select_all" ON public.skill_requirements FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "skill_requirements_admin_write" ON public.skill_requirements FOR ALL USING (public.is_placement_or_admin()) WITH CHECK (public.is_placement_or_admin());

-- ---------------------------------------------------------------------------
-- 28-32. coding_problems, coding_submissions, daily_puzzles, puzzle_attempts, leaderboards
-- ---------------------------------------------------------------------------
CREATE POLICY "coding_problems_select" ON public.coding_problems FOR SELECT USING (
  is_published = true OR public.is_admin() OR public.is_approved_faculty()
);
CREATE POLICY "coding_problems_admin_write" ON public.coding_problems FOR ALL USING (
  public.is_admin() OR public.is_approved_faculty()
) WITH CHECK (
  public.is_admin() OR public.is_approved_faculty()
);

CREATE POLICY "coding_submissions_select" ON public.coding_submissions FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "coding_submissions_insert" ON public.coding_submissions FOR INSERT WITH CHECK (
  user_id = auth.uid() AND public.is_active_user()
);

-- daily_puzzles direct SELECT restricted to admin; students/faculty use get_puzzles_for_user() RPC (hides correct_answer)
CREATE POLICY "daily_puzzles_admin_all" ON public.daily_puzzles FOR ALL USING (
  public.is_admin()
) WITH CHECK (
  public.is_admin()
);

CREATE POLICY "puzzle_attempts_select" ON public.puzzle_attempts FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
-- Inserts handled via submit_puzzle_attempt RPC (SECURITY DEFINER), or admin
CREATE POLICY "puzzle_attempts_admin_write" ON public.puzzle_attempts FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "leaderboards_select_authed" ON public.leaderboards FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "leaderboards_admin_write" ON public.leaderboards FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 33-36. notifications, announcements, achievements, audit_logs
-- ---------------------------------------------------------------------------
CREATE POLICY "notifications_owner" ON public.notifications FOR SELECT USING (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "notifications_owner_update" ON public.notifications FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
) WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);
CREATE POLICY "notifications_admin_insert" ON public.notifications FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "notifications_owner_delete" ON public.notifications FOR DELETE USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "announcements_select" ON public.announcements FOR SELECT USING (
  public.is_admin()
  OR author_id = auth.uid()
  OR (
    auth.uid() IS NOT NULL AND (
      target_role = 'all'
      OR target_role = public.get_my_role()
    )
  )
);
CREATE POLICY "announcements_faculty_admin_write" ON public.announcements FOR ALL USING (
  public.is_admin() OR (public.is_approved_faculty() AND author_id = auth.uid())
) WITH CHECK (
  public.is_admin() OR (public.is_approved_faculty() AND author_id = auth.uid())
);

CREATE POLICY "achievements_select" ON public.achievements FOR SELECT USING (
  user_id = auth.uid() OR auth.uid() IS NOT NULL
);
CREATE POLICY "achievements_admin_write" ON public.achievements FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Audit logs: read-only for admins; writes only via SECURITY DEFINER triggers/RPCs
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs FOR SELECT USING (public.is_admin());
