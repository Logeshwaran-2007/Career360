import { supabase } from '@/lib/supabase';
import type {
  Course,
  Department,
  Section,
  Semester,
  StudentRegistrationFormat,
  Subject,
} from '@/types/database';

export const DEFAULT_STUDENT_REGISTRATION_FORMAT: StudentRegistrationFormat = {
  portal_title: 'Student Portal Registration',
  portal_subtitle: 'Enroll with your institutional profile and section',
  login_hint:
    'Access coursework, notes, coding arena, resume builder, and job tracker.',
  student_id_label: 'Student ID',
  student_id_placeholder: 'CSE2026-001',
  email_placeholder: 'student@career360.edu',
  allowed_email_domain: '',
  show_student_id: true,
  require_student_id: true,
  show_year: true,
  show_semester: true,
  show_section: true,
  show_subjects: true,
  require_subjects: false,
  allowed_semester_numbers: [],
  custom_fields: [],
};

export async function fetchStudentRegistrationFormat(): Promise<StudentRegistrationFormat> {
  const { data } = await supabase
    .from('portal_settings')
    .select('value')
    .eq('key', 'student_registration_format')
    .maybeSingle();

  if (!data?.value || typeof data.value !== 'object') {
    return DEFAULT_STUDENT_REGISTRATION_FORMAT;
  }

  return {
    ...DEFAULT_STUDENT_REGISTRATION_FORMAT,
    ...(data.value as Partial<StudentRegistrationFormat>),
    allowed_semester_numbers: Array.isArray(
      (data.value as Partial<StudentRegistrationFormat>).allowed_semester_numbers
    )
      ? (data.value as Partial<StudentRegistrationFormat>).allowed_semester_numbers!
      : [],
    custom_fields: Array.isArray((data.value as Partial<StudentRegistrationFormat>).custom_fields)
      ? (data.value as Partial<StudentRegistrationFormat>).custom_fields!
      : [],
  };
}

export const DAYS_OF_WEEK = [
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' },
];

export const SUBJECT_COLORS = [
  'border-[#39FF88]/40 bg-[#39FF88]/10 text-[#39FF88]',
  'border-sky-400/40 bg-sky-400/10 text-sky-300',
  'border-amber-400/40 bg-amber-400/10 text-amber-300',
  'border-purple-400/40 bg-purple-400/10 text-purple-300',
  'border-[#FF1744]/40 bg-[#FF1744]/10 text-[#FF1744]',
  'border-teal-400/40 bg-teal-400/10 text-teal-300',
];

export function getSubjectColor(subjectId: string): string {
  let hash = 0;
  for (let i = 0; i < subjectId.length; i++) {
    hash = (hash * 31 + subjectId.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

export async function fetchAcademicCatalog() {
  const [depts, courses, semesters, sections, subjects] = await Promise.all([
    supabase.from('departments').select('*').order('name'),
    supabase.from('courses').select('*').order('name'),
    supabase.from('semesters').select('*').order('semester_number'),
    supabase.from('sections').select('*').order('name'),
    supabase.from('subjects').select('*').order('code'),
  ]);

  return {
    departments: (depts.data as Department[]) || [],
    courses: (courses.data as Course[]) || [],
    semesters: (semesters.data as Semester[]) || [],
    sections: (sections.data as Section[]) || [],
    subjects: (subjects.data as Subject[]) || [],
  };
}
