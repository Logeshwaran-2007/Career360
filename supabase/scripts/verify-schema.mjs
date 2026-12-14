import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_TABLES = [
  'profiles',
  'departments',
  'courses',
  'semesters',
  'sections',
  'subjects',
  'student_enrollments',
  'faculty_assignments',
  'student_profiles',
  'faculty_profiles',
  'education',
  'projects',
  'resumes',
  'notes',
  'assignments',
  'assignment_submissions',
  'attendance',
  'timetables',
  'exams',
  'exam_questions',
  'exam_attempts',
  'exam_answers',
  'jobs',
  'job_applications',
  'saved_jobs',
  'skills',
  'skill_requirements',
  'coding_problems',
  'coding_submissions',
  'daily_puzzles',
  'puzzle_attempts',
  'leaderboards',
  'notifications',
  'announcements',
  'achievements',
  'audit_logs',
];

const migDir = path.resolve(process.cwd(), 'supabase/migrations');
const files = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();
const sql = files.map((f) => fs.readFileSync(path.join(migDir, f), 'utf8')).join('\n');

let errors = 0;

for (const table of REQUIRED_TABLES) {
  const createRe = new RegExp(`CREATE TABLE public\\.${table}\\b`);
  const rlsRe = new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`);
  if (!createRe.test(sql)) {
    console.error(`MISSING TABLE: public.${table}`);
    errors++;
  }
  if (!rlsRe.test(sql)) {
    console.error(`MISSING RLS: public.${table}`);
    errors++;
  }
}

console.log(`Checked ${REQUIRED_TABLES.length} tables across ${files.length} migration files.`);
if (errors > 0) {
  console.error(`Schema verification failed with ${errors} error(s).`);
  process.exit(1);
}
console.log('All 36 required tables and RLS enable statements verified.');
