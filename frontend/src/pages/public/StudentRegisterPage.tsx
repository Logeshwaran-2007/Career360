import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRight, GraduationCap } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { PublicLayout } from '@/layouts/PublicLayout';
import { studentRegisterSchema, type StudentRegisterFormValues } from '@/lib/validation';
import type { Course, Department, Section, Semester } from '@/types/database';

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [deptId, setDeptId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentRegisterFormValues>({
    resolver: zodResolver(studentRegisterSchema),
    defaultValues: {
      year: 3,
      departmentId: '',
      courseId: '',
      semesterId: '',
      sectionId: '',
    },
  });

  const loadCatalog = async () => {
    if (!isSupabaseConfigured) {
      setCatalogError(
        'Supabase is not configured in frontend/.env. Connect local Supabase (Docker + supabase start) or a Supabase Cloud project to load departments, courses, semesters, and sections.'
      );
      setCatalogLoading(false);
      return;
    }

    setCatalogLoading(true);
    setCatalogError(null);
    const [d, c, sem, sec] = await Promise.all([
      supabase.from('departments').select('*').order('name'),
      supabase.from('courses').select('*').order('name'),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('sections').select('*').order('name'),
    ]);

    const firstErr = d.error || c.error || sem.error || sec.error;
    if (firstErr) {
      setCatalogError(
        `Cannot reach Supabase (${firstErr.message}). Make sure Docker Desktop is running and local Supabase is started (npx supabase start).`
      );
    } else {
      const deptRows = (d.data as Department[]) || [];
      setDepartments(deptRows);
      setCourses((c.data as Course[]) || []);
      setSemesters((sem.data as Semester[]) || []);
      setSections((sec.data as Section[]) || []);
      if (deptRows.length === 0) {
        setCatalogError('Academic catalog is empty. Run supabase/seed.sql to populate departments, courses, semesters, and sections.');
      }
    }
    setCatalogLoading(false);
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const handleDepartmentChange = (nextDeptId: string) => {
    setDeptId(nextDeptId);
    setValue('departmentId', nextDeptId, { shouldValidate: true });

    const matchingCourses = courses.filter((c) => !nextDeptId || c.department_id === nextDeptId);
    const nextCourse = matchingCourses.length === 1 ? matchingCourses[0].id : '';
    setCourseId(nextCourse);
    setValue('courseId', nextCourse, { shouldValidate: Boolean(nextCourse) });

    const matchingSems = nextCourse
      ? semesters.filter((s) => s.course_id === nextCourse)
      : [];
    const nextSem = matchingSems.length === 1 ? matchingSems[0].id : '';
    setSemesterId(nextSem);
    setValue('semesterId', nextSem, { shouldValidate: Boolean(nextSem) });

    const matchingSecs = nextSem
      ? sections.filter((sec) => sec.semester_id === nextSem)
      : [];
    const nextSec = matchingSecs.length === 1 ? matchingSecs[0].id : '';
    setSectionId(nextSec);
    setValue('sectionId', nextSec, { shouldValidate: Boolean(nextSec) });
  };

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId);
    setValue('courseId', nextCourseId, { shouldValidate: true });

    const courseObj = courses.find((c) => c.id === nextCourseId);
    if (courseObj && courseObj.department_id !== deptId) {
      setDeptId(courseObj.department_id);
      setValue('departmentId', courseObj.department_id, { shouldValidate: true });
    }

    const matchingSems = nextCourseId
      ? semesters.filter((s) => s.course_id === nextCourseId)
      : [];
    const nextSem = matchingSems.length === 1 ? matchingSems[0].id : '';
    setSemesterId(nextSem);
    setValue('semesterId', nextSem, { shouldValidate: Boolean(nextSem) });

    const matchingSecs = nextSem
      ? sections.filter((sec) => sec.semester_id === nextSem)
      : [];
    const nextSec = matchingSecs.length === 1 ? matchingSecs[0].id : '';
    setSectionId(nextSec);
    setValue('sectionId', nextSec, { shouldValidate: Boolean(nextSec) });
  };

  const handleSemesterChange = (nextSemesterId: string) => {
    setSemesterId(nextSemesterId);
    setValue('semesterId', nextSemesterId, { shouldValidate: true });

    const semObj = semesters.find((s) => s.id === nextSemesterId);
    if (semObj) {
      if (semObj.course_id !== courseId) {
        setCourseId(semObj.course_id);
        setValue('courseId', semObj.course_id, { shouldValidate: true });
      }
      const courseObj = courses.find((c) => c.id === semObj.course_id);
      if (courseObj && courseObj.department_id !== deptId) {
        setDeptId(courseObj.department_id);
        setValue('departmentId', courseObj.department_id, { shouldValidate: true });
      }
    }

    const matchingSecs = nextSemesterId
      ? sections.filter((sec) => sec.semester_id === nextSemesterId)
      : [];
    const nextSec = matchingSecs.length === 1 ? matchingSecs[0].id : '';
    setSectionId(nextSec);
    setValue('sectionId', nextSec, { shouldValidate: Boolean(nextSec) });
  };

  const handleSectionChange = (nextSectionId: string) => {
    setSectionId(nextSectionId);
    setValue('sectionId', nextSectionId, { shouldValidate: true });

    const secObj = sections.find((s) => s.id === nextSectionId);
    if (secObj) {
      const semObj = semesters.find((s) => s.id === secObj.semester_id);
      if (semObj) {
        if (semObj.id !== semesterId) {
          setSemesterId(semObj.id);
          setValue('semesterId', semObj.id, { shouldValidate: true });
        }
        if (semObj.course_id !== courseId) {
          setCourseId(semObj.course_id);
          setValue('courseId', semObj.course_id, { shouldValidate: true });
        }
        const courseObj = courses.find((c) => c.id === semObj.course_id);
        if (courseObj && courseObj.department_id !== deptId) {
          setDeptId(courseObj.department_id);
          setValue('departmentId', courseObj.department_id, { shouldValidate: true });
        }
      }
    }
  };

  const filteredCourses = deptId ? courses.filter((c) => c.department_id === deptId) : courses;
  const filteredSemesters = courseId
    ? semesters.filter((s) => s.course_id === courseId)
    : deptId
    ? semesters.filter((s) => filteredCourses.some((c) => c.id === s.course_id))
    : semesters;
  const filteredSections = semesterId
    ? sections.filter((sec) => sec.semester_id === semesterId)
    : filteredSemesters.length > 0
    ? sections.filter((sec) => filteredSemesters.some((s) => s.id === sec.semester_id))
    : sections;

  const onSubmit = async (values: StudentRegisterFormValues) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          registration_type: 'student',
          full_name: values.fullName,
          student_code: values.studentCode,
          department_id: values.departmentId,
          course_id: values.courseId,
          year: values.year,
          semester_id: values.semesterId,
          section_id: values.sectionId,
        },
      },
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data.session) {
      navigate('/student');
    } else {
      setSuccessMsg('Student account created. Please verify your email or sign in.');
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-2xl glass-card rounded-2xl p-6 sm:p-8 shadow-glass space-y-6 animate-fade-in-up">
          <div className="flex items-center justify-between border-b border-[#242424] pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/40 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-[#39FF88]" />
              </div>
              <div>
                <h1 className="text-xl font-display font-bold">Student Registration</h1>
                <p className="text-xs text-[#A0A0A0]">Create your unified CAREER360 student account</p>
              </div>
            </div>
            <Link to="/login" className="text-xs text-[#A0A0A0] hover:text-white">
              Back to Login
            </Link>
          </div>

          {catalogError && (
            <div className="rounded-xl p-3.5 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-white flex gap-2.5 items-start justify-between">
              <div className="flex gap-2.5 items-start">
                <AlertTriangle className="h-4 w-4 text-[#FF1744] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#FF1744]">Academic Dropdowns Unavailable</p>
                  <p className="text-[#A0A0A0] leading-relaxed">{catalogError}</p>
                </div>
              </div>
              <button type="button" onClick={() => void loadCatalog()} className="btn-secondary py-1 px-2.5 text-xs shrink-0">
                Retry
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg p-3 bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88]">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Full Name</label>
              <input {...register('fullName')} placeholder="Aarav Sharma" className="input-field" />
              {errors.fullName && <p className="text-xs text-[#FF1744]">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Student ID</label>
              <input
                {...register('studentCode')}
                placeholder="CSE2026-001"
                className="input-field font-mono"
              />
              {errors.studentCode && (
                <p className="text-xs text-[#FF1744]">{errors.studentCode.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Email</label>
              <input
                type="email"
                {...register('email')}
                placeholder="student@career360.edu"
                className="input-field"
              />
              {errors.email && <p className="text-xs text-[#FF1744]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Password</label>
              <input
                type="password"
                {...register('password')}
                placeholder="Minimum 8 characters"
                className="input-field"
              />
              {errors.password && <p className="text-xs text-[#FF1744]">{errors.password.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Department</label>
              <select
                value={deptId}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                disabled={catalogLoading || departments.length === 0}
                className="input-field"
              >
                <option value="">
                  {catalogLoading
                    ? 'Loading departments...'
                    : departments.length === 0
                    ? 'No departments loaded'
                    : 'Select department'}
                </option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="text-xs text-[#FF1744]">{errors.departmentId.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Course</label>
              <select
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                disabled={catalogLoading || filteredCourses.length === 0}
                className="input-field"
              >
                <option value="">
                  {catalogLoading ? 'Loading courses...' : 'Select course'}
                </option>
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.courseId && <p className="text-xs text-[#FF1744]">{errors.courseId.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Year</label>
              <select {...register('year')} className="input-field">
                {[1, 2, 3, 4].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Semester</label>
              <select
                value={semesterId}
                onChange={(e) => handleSemesterChange(e.target.value)}
                disabled={catalogLoading || filteredSemesters.length === 0}
                className="input-field"
              >
                <option value="">
                  {catalogLoading ? 'Loading semesters...' : 'Select semester'}
                </option>
                {filteredSemesters.map((s) => {
                  const courseObj = courses.find((c) => c.id === s.course_id);
                  return (
                    <option key={s.id} value={s.id}>
                      {courseId ? s.label : `${courseObj?.code || ''} — ${s.label}`}
                    </option>
                  );
                })}
              </select>
              {errors.semesterId && (
                <p className="text-xs text-[#FF1744]">{errors.semesterId.message}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs text-[#A0A0A0]">Section</label>
              <select
                value={sectionId}
                onChange={(e) => handleSectionChange(e.target.value)}
                disabled={catalogLoading || filteredSections.length === 0}
                className="input-field"
              >
                <option value="">
                  {catalogLoading ? 'Loading sections...' : 'Select section'}
                </option>
                {filteredSections.map((sec) => {
                  const semObj = semesters.find((s) => s.id === sec.semester_id);
                  const courseObj = courses.find((c) => c.id === semObj?.course_id);
                  return (
                    <option key={sec.id} value={sec.id}>
                      {semesterId
                        ? `Section ${sec.name}`
                        : `${courseObj?.code || ''} ${semObj?.label || ''} — Section ${sec.name}`}
                    </option>
                  );
                })}
              </select>
              {errors.sectionId && (
                <p className="text-xs text-[#FF1744]">{errors.sectionId.message}</p>
              )}
            </div>

            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? 'Creating Student Account...' : 'Create Student Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
