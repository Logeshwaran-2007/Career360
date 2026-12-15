import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRight, GraduationCap } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  DEFAULT_STUDENT_REGISTRATION_FORMAT,
  fetchStudentRegistrationFormat,
} from '@/services/academics';
import { PublicLayout } from '@/layouts/PublicLayout';
import { PasswordInput } from '@/components/ui';
import { studentRegisterSchema, type StudentRegisterFormValues } from '@/lib/validation';
import type {
  Course,
  Department,
  Section,
  Semester,
  StudentRegistrationFormat,
  Subject,
} from '@/types/database';

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [format, setFormat] = useState<StudentRegistrationFormat>(
    DEFAULT_STUDENT_REGISTRATION_FORMAT
  );
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [deptId, setDeptId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentRegisterFormValues>({
    resolver: zodResolver(studentRegisterSchema),
    defaultValues: {
      year: 3,
      studentCode: '',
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
    const [d, c, sem, sec, sub, regFormat] = await Promise.all([
      supabase.from('departments').select('*').order('name'),
      supabase.from('courses').select('*').order('name'),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('sections').select('*').order('name'),
      supabase.from('subjects').select('*').order('code'),
      fetchStudentRegistrationFormat(),
    ]);

    setFormat(regFormat);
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
      setSubjects((sub.data as Subject[]) || []);
      if (deptRows.length === 0) {
        setCatalogError('Academic catalog is empty. Run supabase/seed.sql to populate departments, courses, semesters, and sections.');
      }
    }
    setCatalogLoading(false);
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const isSemesterAllowed = (s: Semester) =>
    format.allowed_semester_numbers.length === 0 ||
    format.allowed_semester_numbers.includes(s.semester_number);

  const handleDepartmentChange = (nextDeptId: string) => {
    setDeptId(nextDeptId);
    setValue('departmentId', nextDeptId, { shouldValidate: true });

    const matchingCourses = courses.filter((c) => !nextDeptId || c.department_id === nextDeptId);
    const nextCourse = matchingCourses.length === 1 ? matchingCourses[0].id : '';
    setCourseId(nextCourse);
    setValue('courseId', nextCourse, { shouldValidate: Boolean(nextCourse) });

    const matchingSems = nextCourse
      ? semesters.filter((s) => s.course_id === nextCourse && isSemesterAllowed(s))
      : [];
    const nextSem = matchingSems.length === 1 ? matchingSems[0].id : '';
    setSemesterId(nextSem);
    setValue('semesterId', nextSem, { shouldValidate: Boolean(nextSem) });
    setSelectedSubjects([]);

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
      ? semesters.filter((s) => s.course_id === nextCourseId && isSemesterAllowed(s))
      : [];
    const nextSem = matchingSems.length === 1 ? matchingSems[0].id : '';
    setSemesterId(nextSem);
    setValue('semesterId', nextSem, { shouldValidate: Boolean(nextSem) });
    setSelectedSubjects([]);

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
    setSelectedSubjects([]);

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
          setSelectedSubjects([]);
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
  const filteredSemesters = (
    courseId
      ? semesters.filter((s) => s.course_id === courseId)
      : deptId
      ? semesters.filter((s) => filteredCourses.some((c) => c.id === s.course_id))
      : semesters
  ).filter(isSemesterAllowed);

  const filteredSections = semesterId
    ? sections.filter((sec) => sec.semester_id === semesterId)
    : filteredSemesters.length > 0
    ? sections.filter((sec) => filteredSemesters.some((s) => s.id === sec.semester_id))
    : sections;

  const filteredSubjects = semesterId
    ? subjects.filter((sub) => sub.semester_id === semesterId)
    : courseId
    ? subjects.filter((sub) => sub.course_id === courseId)
    : [];

  const onSubmit = async (values: StudentRegisterFormValues) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (format.allowed_email_domain.trim()) {
      const domain = format.allowed_email_domain.trim().toLowerCase();
      if (!values.email.toLowerCase().endsWith(domain)) {
        setErrorMsg(`Email must end with ${format.allowed_email_domain.trim()}`);
        return;
      }
    }

    if (format.show_student_id && format.require_student_id && (!values.studentCode || values.studentCode.trim().length < 3)) {
      setErrorMsg(`${format.student_id_label || 'Student ID'} must be at least 3 characters.`);
      return;
    }

    if (format.show_semester && !values.semesterId) {
      setErrorMsg('Select a semester.');
      return;
    }

    if (format.show_section && !values.sectionId) {
      setErrorMsg('Select a section.');
      return;
    }

    if (format.show_subjects && format.require_subjects && filteredSubjects.length > 0 && selectedSubjects.length === 0) {
      setErrorMsg('Select at least one subject for this semester.');
      return;
    }

    for (const cf of format.custom_fields) {
      if (cf.required && !(customValues[cf.key] || '').trim()) {
        setErrorMsg(`${cf.label} is required.`);
        return;
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          registration_type: 'student',
          full_name: values.fullName,
          student_code: format.show_student_id ? values.studentCode : '',
          department_id: values.departmentId,
          course_id: values.courseId,
          year: format.show_year ? values.year : 1,
          semester_id: format.show_semester ? values.semesterId : '',
          section_id: format.show_section ? values.sectionId : '',
          selected_subject_ids: format.show_subjects ? selectedSubjects : [],
          custom_attributes: customValues,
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
                <h1 className="text-xl font-display font-bold">{format.portal_title}</h1>
                <p className="text-xs text-[#A0A0A0]">{format.portal_subtitle}</p>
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

            {format.show_student_id && (
              <div className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">{format.student_id_label || 'Student ID'}</label>
                <input
                  {...register('studentCode')}
                  placeholder={format.student_id_placeholder || 'CSE2026-001'}
                  className="input-field font-mono"
                />
                {errors.studentCode && (
                  <p className="text-xs text-[#FF1744]">{errors.studentCode.message}</p>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">
                Email{format.allowed_email_domain ? ` (${format.allowed_email_domain})` : ''}
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder={format.email_placeholder || 'student@career360.edu'}
                className="input-field"
              />
              {errors.email && <p className="text-xs text-[#FF1744]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Password</label>
              <PasswordInput
                {...register('password')}
                placeholder="Minimum 8 characters"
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

            {format.show_year && (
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
            )}

            {format.show_semester && (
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
            )}

            {format.show_section && (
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
            )}

            {format.show_subjects && filteredSubjects.length > 0 && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs text-[#A0A0A0]">
                  Subjects for Selected Semester {format.require_subjects ? '(select at least 1)' : '(optional)'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] max-h-40 overflow-y-auto">
                  {filteredSubjects.map((sub) => {
                    const checked = selectedSubjects.includes(sub.id);
                    return (
                      <label key={sub.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedSubjects((prev) =>
                              prev.includes(sub.id)
                                ? prev.filter((id) => id !== sub.id)
                                : [...prev, sub.id]
                            )
                          }
                          className="accent-[#39FF88]"
                        />
                        <span className="truncate">
                          <span className="font-mono text-[#39FF88]">{sub.code}</span> — {sub.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {format.custom_fields.map((cf) => (
              <div key={cf.key} className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">
                  {cf.label} {cf.required ? '*' : ''}
                </label>
                {cf.type === 'select' && cf.options ? (
                  <select
                    value={customValues[cf.key] || ''}
                    onChange={(e) => setCustomValues((p) => ({ ...p, [cf.key]: e.target.value }))}
                    className="input-field"
                    required={cf.required}
                  >
                    <option value="">Select {cf.label}</option>
                    {cf.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={customValues[cf.key] || ''}
                    onChange={(e) => setCustomValues((p) => ({ ...p, [cf.key]: e.target.value }))}
                    placeholder={cf.placeholder || ''}
                    className="input-field"
                    required={cf.required}
                  />
                )}
              </div>
            ))}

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
