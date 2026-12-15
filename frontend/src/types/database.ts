export type UserRole = 'student' | 'faculty' | 'placement_officer' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_approved: boolean;
  is_active: boolean;
  avatar_url: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
}

export interface Course {
  id: string;
  department_id: string;
  name: string;
  code: string;
  duration_years: number;
  total_semesters: number;
}

export interface Semester {
  id: string;
  course_id: string;
  semester_number: number;
  label: string;
  is_current: boolean;
}

export interface Section {
  id: string;
  semester_id: string;
  name: string;
  capacity: number;
}

export interface Subject {
  id: string;
  department_id: string;
  course_id: string;
  semester_id: string;
  code: string;
  name: string;
  credits: number;
  subject_type: 'theory' | 'lab' | 'elective';
}

export interface CertificationItem {
  name: string;
  issuer: string;
  year: string;
  credential_url?: string;
}

export interface InternshipItem {
  company: string;
  role: string;
  duration: string;
  description?: string;
}

export interface InternalMarkItem {
  subject_code: string;
  subject_name: string;
  assessment: string;
  marks: number;
  max_marks: number;
}

export interface InterviewPrepState {
  completedIds?: string[];
  notes?: Record<string, string>;
}

export interface CustomStudentField {
  key: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'select';
  options?: string[];
  required: boolean;
}

export interface StudentRegistrationFormat {
  portal_title: string;
  portal_subtitle: string;
  login_hint: string;
  student_id_label: string;
  student_id_placeholder: string;
  email_placeholder: string;
  allowed_email_domain: string;
  show_student_id: boolean;
  require_student_id: boolean;
  show_year: boolean;
  show_semester: boolean;
  show_section: boolean;
  show_subjects: boolean;
  require_subjects: boolean;
  allowed_semester_numbers: number[];
  custom_fields: CustomStudentField[];
}

export interface StudentProfile {
  id: string;
  user_id: string;
  student_code: string;
  department_id: string | null;
  course_id: string | null;
  year: number;
  semester_id: string | null;
  section_id: string | null;
  cgpa: number;
  bio: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  technical_skills: string[];
  certifications: CertificationItem[];
  internships: InternshipItem[];
  bookmarked_note_ids: string[];
  internal_marks: InternalMarkItem[];
  interview_prep?: InterviewPrepState;
  selected_subject_ids?: string[];
  custom_attributes?: Record<string, string>;
}

export interface FacultyProfile {
  id: string;
  user_id: string;
  faculty_code: string;
  department_id: string | null;
  designation: string;
  requested_subjects: string[];
  specialization: string | null;
  office_hours: string | null;
  approved_by: string | null;
  approved_at: string | null;
}

export interface EducationRow {
  id: string;
  user_id: string;
  institution: string;
  degree: string;
  field_of_study: string | null;
  start_year: number | null;
  end_year: number | null;
  grade: string | null;
  is_current: boolean;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tech_stack: string[];
  repo_url: string | null;
  live_url: string | null;
  start_date: string | null;
  end_date: string | null;
}

export type ResumeTemplateKey = 'cyber-minimal' | 'executive-dark' | 'modern-split' | 'technical-grid';

export interface ResumeData {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  githubUrl: string;
  linkedinUrl: string;
  education: Array<{ institution: string; degree: string; period: string; grade: string }>;
  technicalSkills: string[];
  projects: Array<{ title: string; tech: string; description: string; link: string }>;
  internships: Array<{ company: string; role: string; period: string; summary: string }>;
  workExperience: Array<{ company: string; role: string; period: string; summary: string }>;
  certifications: Array<{ name: string; issuer: string; year: string }>;
  achievements: string[];
  languages: string[];
}

export interface ResumeRow {
  id: string;
  user_id: string;
  title: string;
  template_key: ResumeTemplateKey;
  data: ResumeData;
  completeness_score: number;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobRow {
  id: string;
  posted_by: string | null;
  company_name: string;
  role_title: string;
  description: string;
  required_skills: string[];
  eligibility: string | null;
  location: string;
  package_ctc: string;
  job_type: 'full_time' | 'internship';
  deadline: string;
  external_url: string | null;
  is_active: boolean;
  created_at: string;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected';

export interface JobApplicationRow {
  id: string;
  student_id: string;
  job_id: string | null;
  resume_id: string | null;
  company_name: string;
  role_title: string;
  location: string | null;
  salary_package: string | null;
  applied_date: string;
  job_link: string | null;
  job_description: string | null;
  interview_date: string | null;
  status: ApplicationStatus;
  notes: string | null;
  created_at: string;
  resumes?: { title: string } | null;
}

export interface SkillRow {
  id: string;
  name: string;
  category: string;
  description: string | null;
}

export interface SkillRequirementRow {
  id: string;
  role_name: string;
  skill_id: string;
  required_level: number;
  priority: 'must_have' | 'good_to_have';
  skills?: SkillRow | null;
}

export interface NoteRow {
  id: string;
  faculty_id: string;
  department_id: string;
  course_id: string;
  semester_id: string;
  subject_id: string;
  section_id: string | null;
  all_sections: boolean;
  topic: string;
  description: string | null;
  file_path: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  subjects?: { code: string; name: string } | null;
  semesters?: { label: string; semester_number: number } | null;
  sections?: { name: string } | null;
  profiles?: { full_name: string } | null;
}

export interface AssignmentRow {
  id: string;
  faculty_id: string;
  subject_id: string;
  section_id: string | null;
  all_sections: boolean;
  title: string;
  description: string;
  reference_file_path: string | null;
  reference_file_name: string | null;
  max_marks: number;
  due_at: string;
  is_published: boolean;
  created_at: string;
  subjects?: { code: string; name: string } | null;
  sections?: { name: string } | null;
  profiles?: { full_name: string } | null;
}

export interface AssignmentSubmissionRow {
  id: string;
  assignment_id: string;
  student_id: string;
  file_path: string;
  file_name: string;
  file_size: number;
  submission_text: string | null;
  submitted_at: string;
  marks_obtained: number | null;
  feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
  status: 'submitted' | 'late' | 'graded' | 'resubmit';
  profiles?: { full_name: string; email: string } | null;
  assignments?: { title: string; max_marks: number } | null;
}

export interface AttendanceRow {
  id: string;
  student_id: string;
  subject_id: string;
  section_id: string;
  faculty_id: string;
  attendance_date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks: string | null;
  created_at: string;
  updated_at: string;
  subjects?: { code: string; name: string } | null;
  profiles?: { full_name: string; email: string } | null;
}

export interface TimetableRow {
  id: string;
  department_id: string;
  course_id: string;
  semester_id: string;
  section_id: string;
  subject_id: string;
  faculty_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  classroom: string;
  academic_year: string;
  is_active: boolean;
  subjects?: { code: string; name: string } | null;
  sections?: { name: string } | null;
  profiles?: { full_name: string } | null;
}

export interface AnnouncementRow {
  id: string;
  author_id: string;
  department_id: string | null;
  section_id: string | null;
  target_role: 'all' | 'student' | 'faculty';
  title: string;
  content: string;
  priority: 'normal' | 'important' | 'urgent';
  is_pinned: boolean;
  created_at: string;
  profiles?: { full_name: string; role: string } | null;
  sections?: { name: string } | null;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  created_at: string;
}

export type CodingCategory = 'DSA' | 'OOPS' | 'DBMS' | 'OS' | 'CN' | 'Languages';

export interface CodingProblemRow {
  id: string;
  slug: string;
  title: string;
  subject_category: CodingCategory;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  input_format: string | null;
  output_format: string | null;
  constraints: string | null;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  hints: string[];
  starter_code: Record<string, string>;
  test_cases: Array<{ input: string; expected: string }>;
  supported_languages: string[];
  is_sql: boolean;
  is_published: boolean;
  created_at: string;
}

export interface CodingSubmissionRow {
  id: string;
  user_id: string;
  problem_id: string;
  language: string;
  source_code: string;
  status: 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Compilation Error' | 'Demo Passed';
  passed_cases: number;
  total_cases: number;
  runtime_ms: number | null;
  execution_mode: 'judge0' | 'sql_sandbox' | 'demo';
  stdout: string | null;
  stderr: string | null;
  created_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  coding_points: number;
  total_points: number;
  weekly_points: number;
  current_streak: number;
  longest_streak: number;
  problems_solved: number;
}

export interface AchievementRow {
  id: string;
  user_id: string;
  badge_key: string;
  title: string;
  description: string;
  category: string;
  earned_at: string;
}

export interface ExamRow {
  id: string;
  faculty_id: string;
  subject_id: string;
  section_id: string | null;
  all_sections: boolean;
  title: string;
  description: string | null;
  duration_minutes: number;
  total_marks: number;
  starts_at: string;
  ends_at: string;
  is_published: boolean;
  results_published: boolean;
  created_at: string;
  subjects?: { code: string; name: string } | null;
  sections?: { name: string } | null;
}

export interface ExamQuestionRow {
  id: string;
  exam_id: string;
  question_type: 'mcq' | 'coding';
  prompt: string;
  options: string[];
  correct_option?: string | null;
  coding_problem_id?: string | null;
  marks: number;
  order_index: number;
}

export interface ExamAttemptRow {
  id: string;
  exam_id: string;
  student_id: string;
  started_at: string;
  submitted_at: string | null;
  status: 'in_progress' | 'submitted' | 'auto_submitted';
  total_score: number;
  max_score: number;
  profiles?: { full_name: string; email: string } | null;
  exams?: { title: string; results_published: boolean; total_marks: number } | null;
}

