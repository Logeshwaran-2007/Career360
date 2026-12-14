/**
 * Seed Clearly Labelled [DEMO] Data for CAREER360
 * Usage: npm run seed:demo
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createClient } = require('../../frontend/node_modules/@supabase/supabase-js');

function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv(path.resolve(process.cwd(), '.env'));

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const IDS = {
  deptCse: '11111111-1111-1111-1111-111111111101',
  courseCse: '22222222-2222-2222-2222-222222222201',
  sem5: '33333333-3333-3333-3333-333333333305',
  secA: '44444444-4444-4444-4444-444444444401',
  secB: '44444444-4444-4444-4444-444444444402',
  subDsa: '55555555-5555-5555-5555-555555555501',
  subDbms: '55555555-5555-5555-5555-555555555502',
  subOs: '55555555-5555-5555-5555-555555555503',
};

async function ensureUser(email, password, metadata) {
  const { data: list } = await admin.auth.admin.listUsers();
  const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) return existing;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error) throw error;
  return data.user;
}

const stu1 = await ensureUser('demo.student@career360.edu', 'DemoStudent!2026', {
  registration_type: 'student',
  full_name: '[DEMO] Aarav Sharma',
  student_code: 'DEMO-CSE-001',
  department_id: IDS.deptCse,
  course_id: IDS.courseCse,
  year: 3,
  semester_id: IDS.sem5,
  section_id: IDS.secA,
});

const stu2 = await ensureUser('demo.student2@career360.edu', 'DemoStudent!2026', {
  registration_type: 'student',
  full_name: '[DEMO] Priya Nair',
  student_code: 'DEMO-CSE-002',
  department_id: IDS.deptCse,
  course_id: IDS.courseCse,
  year: 3,
  semester_id: IDS.sem5,
  section_id: IDS.secB,
});

const fac1 = await ensureUser('demo.faculty@career360.edu', 'DemoFaculty!2026', {
  registration_type: 'faculty',
  full_name: '[DEMO] Dr. Meera Krishnan',
  faculty_code: 'DEMO-FAC-101',
  department_id: IDS.deptCse,
  designation: 'Associate Professor',
  requested_subjects: ['CS501', 'CS502'],
});

await ensureUser('demo.pending.faculty@career360.edu', 'DemoFaculty!2026', {
  registration_type: 'faculty',
  full_name: '[DEMO] Prof. Vikram Rao (Pending)',
  faculty_code: 'DEMO-FAC-102',
  department_id: IDS.deptCse,
  designation: 'Assistant Professor',
  requested_subjects: ['CS503'],
});

// Approve demo.faculty@career360.edu
await admin.from('profiles').update({ is_approved: true, is_active: true }).eq('id', fac1.id);
await admin
  .from('faculty_profiles')
  .update({ approved_at: new Date().toISOString() })
  .eq('user_id', fac1.id);

// Bind faculty assignments
await admin.from('faculty_assignments').upsert(
  [
    { faculty_id: fac1.id, subject_id: IDS.subDsa, section_id: IDS.secA, is_active: true },
    { faculty_id: fac1.id, subject_id: IDS.subDbms, section_id: IDS.secA, is_active: true },
    { faculty_id: fac1.id, subject_id: IDS.subDsa, section_id: IDS.secB, is_active: true },
  ],
  { onConflict: 'faculty_id,subject_id,section_id,academic_year' }
);

// Enrich demo student 1 profile
await admin
  .from('student_profiles')
  .update({
    cgpa: 8.75,
    bio: '[DEMO] Computer Science undergraduate focused on distributed systems and full-stack TypeScript.',
    github_url: 'https://github.com/demo-aarav',
    linkedin_url: 'https://linkedin.com/in/demo-aarav',
    technical_skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Data Structures & Algorithms', 'Git & CI/CD'],
    internal_marks: [
      { subject_code: 'CS501', subject_name: 'Data Structures & Algorithms', assessment: 'Internal 1', marks: 27, max_marks: 30 },
      { subject_code: 'CS502', subject_name: 'Database Management Systems', assessment: 'Internal 1', marks: 25, max_marks: 30 },
    ],
  })
  .eq('user_id', stu1.id);

// Sample PDF upload in private notes bucket
const samplePdf = Buffer.from(
  '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n',
  'utf8'
);
const notePath = `${fac1.id}/demo_avl_trees.pdf`;
await admin.storage.from('notes').upload(notePath, samplePdf, { contentType: 'application/pdf', upsert: true });

// Demo Notes
const { data: existingNotes } = await admin.from('notes').select('id').ilike('topic', '[DEMO]%');
if (!existingNotes || existingNotes.length === 0) {
  await admin.from('notes').insert([
    {
      faculty_id: fac1.id,
      department_id: IDS.deptCse,
      course_id: IDS.courseCse,
      semester_id: IDS.sem5,
      subject_id: IDS.subDsa,
      section_id: IDS.secA,
      all_sections: false,
      topic: '[DEMO] Unit 2: AVL & Red-Black Trees',
      description: '[DEMO] Rotation invariants, height bounds, and amortized analysis.',
      file_path: notePath,
      file_name: 'demo_avl_trees.pdf',
      file_size: samplePdf.length,
      mime_type: 'application/pdf',
      is_published: true,
    },
    {
      faculty_id: fac1.id,
      department_id: IDS.deptCse,
      course_id: IDS.courseCse,
      semester_id: IDS.sem5,
      subject_id: IDS.subDbms,
      section_id: null,
      all_sections: true,
      topic: '[DEMO] Unit 3: Indexing & B+ Trees (All Sections)',
      description: '[DEMO] Clustered vs unclustered indexes and query plans.',
      file_path: notePath,
      file_name: 'demo_bplus_trees.pdf',
      file_size: samplePdf.length,
      mime_type: 'application/pdf',
      is_published: true,
    },
  ]);
}

// Demo Timetable
const { data: existingTt } = await admin.from('timetables').select('id').ilike('classroom', 'DEMO-%');
if (!existingTt || existingTt.length === 0) {
  await admin.from('timetables').insert([
    {
      department_id: IDS.deptCse,
      course_id: IDS.courseCse,
      semester_id: IDS.sem5,
      section_id: IDS.secA,
      subject_id: IDS.subDsa,
      faculty_id: fac1.id,
      day_of_week: 1,
      start_time: '09:00',
      end_time: '10:00',
      classroom: 'DEMO-301',
    },
    {
      department_id: IDS.deptCse,
      course_id: IDS.courseCse,
      semester_id: IDS.sem5,
      section_id: IDS.secA,
      subject_id: IDS.subDbms,
      faculty_id: fac1.id,
      day_of_week: 3,
      start_time: '11:00',
      end_time: '12:00',
      classroom: 'DEMO-302',
    },
  ]);
}

// Demo Assignment due in 24h
const { data: existingAssign } = await admin.from('assignments').select('id').ilike('title', '[DEMO]%');
if (!existingAssign || existingAssign.length === 0) {
  await admin.from('assignments').insert({
    faculty_id: fac1.id,
    subject_id: IDS.subDsa,
    section_id: IDS.secA,
    all_sections: false,
    title: '[DEMO] Lab 4: Dijkstra Shortest Path Implementation',
    description: '[DEMO] Submit a clean adjacency-list Dijkstra implementation and complexity proof.',
    max_marks: 100,
    due_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    is_published: true,
  });
}

// Demo Attendance
await admin.from('attendance').upsert(
  [
    {
      student_id: stu1.id,
      subject_id: IDS.subDsa,
      section_id: IDS.secA,
      faculty_id: fac1.id,
      attendance_date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
      status: 'present',
    },
    {
      student_id: stu1.id,
      subject_id: IDS.subDbms,
      section_id: IDS.secA,
      faculty_id: fac1.id,
      attendance_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10),
      status: 'present',
    },
  ],
  { onConflict: 'student_id,subject_id,attendance_date' }
);

// Demo Announcements
const { data: existingAnn } = await admin.from('announcements').select('id').ilike('title', '[DEMO]%');
if (!existingAnn || existingAnn.length === 0) {
  await admin.from('announcements').insert({
    author_id: fac1.id,
    section_id: IDS.secA,
    target_role: 'student',
    title: '[DEMO] Mid-Semester Coding Lab Readiness',
    content: '[DEMO] Ensure you complete the SQL Sandbox and Graph practice sets before Friday.',
    priority: 'important',
    is_pinned: true,
  });
}

// Demo Verified Jobs
const { data: existingJobs } = await admin.from('jobs').select('id').ilike('company_name', '[DEMO]%');
if (!existingJobs || existingJobs.length === 0) {
  await admin.from('jobs').insert([
    {
      company_name: '[DEMO] CloudScale Systems',
      role_title: 'Full-Stack Engineer (Campus Drive)',
      description: '[DEMO] Build resilient web platforms in TypeScript, React, and PostgreSQL.',
      required_skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
      eligibility: 'CGPA >= 7.5, All CSE/IT branches',
      location: 'Bengaluru',
      package_ctc: '15 LPA',
      job_type: 'full_time',
      deadline: new Date(Date.now() + 14 * 86400000).toISOString(),
      is_active: true,
    },
    {
      company_name: '[DEMO] QuantumData Labs',
      role_title: 'Backend Engineering Intern',
      description: '[DEMO] Work on high-throughput data ingestion APIs and SQL optimization.',
      required_skills: ['Python', 'PostgreSQL', 'Docker'],
      eligibility: 'Pre-final year B.Tech',
      location: 'Hyderabad',
      package_ctc: '45,000 / month',
      job_type: 'internship',
      deadline: new Date(Date.now() + 10 * 86400000).toISOString(),
      is_active: true,
    },
  ]);
}

// Demo Resume & Job Application with upcoming interview
const { data: existingRes } = await admin.from('resumes').select('id').eq('user_id', stu1.id);
if (!existingRes || existingRes.length === 0) {
  const { data: rRow } = await admin
    .from('resumes')
    .insert({
      user_id: stu1.id,
      title: '[DEMO] Full-Stack Resume',
      template_key: 'cyber-minimal',
      completeness_score: 85,
      is_default: true,
      data: {
        fullName: '[DEMO] Aarav Sharma',
        email: 'demo.student@career360.edu',
        phone: '+91 98765 43210',
        location: 'Bengaluru, IN',
        headline: 'Full-Stack & Systems Engineering Student',
        summary: 'Computer Science undergraduate building secure full-stack platforms with React, TypeScript, and PostgreSQL.',
        githubUrl: 'https://github.com/demo-aarav',
        linkedinUrl: 'https://linkedin.com/in/demo-aarav',
        education: [{ institution: 'CAREER360 Institute of Tech', degree: 'B.Tech CSE', period: '2024 – 2028', grade: '8.75 CGPA' }],
        technicalSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Python', 'Docker'],
        projects: [{ title: 'CAREER360 Unified OS', tech: 'React, Postgres, RLS', description: 'Built role-secured campus platform.', link: '' }],
        internships: [],
        workExperience: [],
        certifications: [],
        achievements: ['[DEMO] Dean Merit List 2026'],
        languages: ['English', 'Hindi'],
      },
    })
    .select()
    .single();

  await admin.from('job_applications').insert({
    student_id: stu1.id,
    resume_id: rRow?.id || null,
    company_name: '[DEMO] CloudScale Systems',
    role_title: 'Full-Stack Engineer',
    location: 'Bengaluru',
    salary_package: '15 LPA',
    status: 'Interview',
    interview_date: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    notes: '[DEMO] Technical round scheduled.',
  });
}

// Demo Exam
const { data: existingExams } = await admin.from('exams').select('id').ilike('title', '[DEMO]%');
if (!existingExams || existingExams.length === 0) {
  const { data: ex } = await admin
    .from('exams')
    .insert({
      faculty_id: fac1.id,
      subject_id: IDS.subDsa,
      section_id: IDS.secA,
      all_sections: false,
      title: '[DEMO] CS501 Rapid Assessment',
      description: '[DEMO] Short timed assessment on Algorithms & Complexity.',
      duration_minutes: 20,
      total_marks: 10,
      starts_at: new Date(Date.now() - 3600 * 1000).toISOString(),
      ends_at: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
      is_published: true,
      results_published: true,
    })
    .select()
    .single();

  if (ex) {
    await admin.from('exam_questions').insert([
      {
        exam_id: ex.id,
        question_type: 'mcq',
        prompt: 'What is the worst-case lookup complexity of a balanced AVL tree?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correct_option: 'O(log n)',
        marks: 5,
        order_index: 0,
      },
      {
        exam_id: ex.id,
        question_type: 'mcq',
        prompt: 'Which traversal of a Binary Search Tree yields sorted ascending order?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level order'],
        correct_option: 'Inorder',
        marks: 5,
        order_index: 1,
      },
    ]);
  }
}

console.log('DEMO DATA SEEDED:');
console.log('  [DEMO] Student 1 (Sec A): demo.student@career360.edu / DemoStudent!2026');
console.log('  [DEMO] Student 2 (Sec B): demo.student2@career360.edu / DemoStudent!2026');
console.log('  [DEMO] Faculty (Approved): demo.faculty@career360.edu / DemoFaculty!2026');
console.log('  [DEMO] Faculty (Pending): demo.pending.faculty@career360.edu / DemoFaculty!2026');
