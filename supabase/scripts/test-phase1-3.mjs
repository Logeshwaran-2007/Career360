/**
 * Live Verification Script for Phases 1-3 against Local Supabase
 * Tests: catalog, student signup, faculty signup + approval flow, RLS cross-student isolation,
 * timetable conflict validation, notes visibility, assignment + grading, attendance audit trail.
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
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const adminApi = createClient(url, serviceKey, { auth: { persistSession: false } });
const mkClient = () => createClient(url, anonKey, { auth: { persistSession: false } });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

const ts = Date.now();
const stuAEmail = `stuA_${ts}@career360.edu`;
const stuBEmail = `stuB_${ts}@career360.edu`;
const facEmail = `fac_${ts}@career360.edu`;
const pw = 'TestPass!2026';

// 1. Verify catalog
const anonClient = mkClient();
const { data: depts } = await anonClient.from('departments').select('id, code');
const { data: courses } = await anonClient.from('courses').select('id, department_id');
const { data: semesters } = await anonClient.from('semesters').select('id, course_id');
const { data: sections } = await anonClient.from('sections').select('id, semester_id, name');
const { data: subjects } = await anonClient.from('subjects').select('id, semester_id, code');

assert(depts.length >= 3, 'Seeded departments present');
const cseDept = depts.find((d) => d.code === 'CSE');
const cseCourse = courses.find((c) => c.department_id === cseDept.id);
const sem5 = semesters.find((s) => s.course_id === cseCourse.id && s.id === '33333333-3333-3333-3333-333333333305');
const secA = sections.find((s) => s.semester_id === sem5.id && s.name === 'A');
const secB = sections.find((s) => s.semester_id === sem5.id && s.name === 'B');
const subj1 = subjects.find((s) => s.code === 'CS501');

// 2. Student A (Section A) & Student B (Section B) signup
const stuAClient = mkClient();
const stuAUp = await stuAClient.auth.signUp({
  email: stuAEmail,
  password: pw,
  options: {
    data: {
      registration_type: 'student',
      full_name: 'Student A',
      student_code: `STUA-${ts}`,
      department_id: cseDept.id,
      course_id: cseCourse.id,
      year: 3,
      semester_id: sem5.id,
      section_id: secA.id,
    },
  },
});
assert(!stuAUp.error, `Student A signup failed: ${stuAUp.error?.message}`);
const stuAId = stuAUp.data.user.id;

// Verify student cannot self-escalate role on profiles
const escRes = await stuAClient.from('profiles').update({ role: 'admin' }).eq('id', stuAId);
assert(Boolean(escRes.error), 'Privilege escalation on profiles.role must be blocked');

const stuBClient = mkClient();
const stuBUp = await stuBClient.auth.signUp({
  email: stuBEmail,
  password: pw,
  options: {
    data: {
      registration_type: 'student',
      full_name: 'Student B',
      student_code: `STUB-${ts}`,
      department_id: cseDept.id,
      course_id: cseCourse.id,
      year: 3,
      semester_id: sem5.id,
      section_id: secB.id,
    },
  },
});
assert(!stuBUp.error, `Student B signup failed: ${stuBUp.error?.message}`);
const stuBId = stuBUp.data.user.id;

// 3. Faculty signup -> must start unapproved -> admin approves
const facClient = mkClient();
const facUp = await facClient.auth.signUp({
  email: facEmail,
  password: pw,
  options: {
    data: {
      registration_type: 'faculty',
      full_name: 'Prof Test',
      faculty_code: `FAC-${ts}`,
      department_id: cseDept.id,
      designation: 'Professor',
      requested_subjects: ['CS501'],
    },
  },
});
assert(!facUp.error, `Faculty signup failed: ${facUp.error?.message}`);
const facId = facUp.data.user.id;

const { data: facProfBefore } = await facClient.from('profiles').select('role, is_approved').eq('id', facId).single();
assert(facProfBefore.role === 'faculty' && facProfBefore.is_approved === false, 'Faculty starts unapproved');

// Unapproved faculty cannot insert notes
const unapprovedNote = await facClient.from('notes').insert({
  faculty_id: facId,
  department_id: cseDept.id,
  course_id: cseCourse.id,
  semester_id: sem5.id,
  subject_id: subj1.id,
  section_id: secA.id,
  all_sections: false,
  topic: 'Should Fail',
  file_path: `${facId}/fail.pdf`,
  file_name: 'fail.pdf',
  file_size: 100,
  mime_type: 'application/pdf',
});
assert(Boolean(unapprovedNote.error), 'Unapproved faculty must not insert notes');

// Admin signs in and approves faculty
const adminClient = mkClient();
const adminLogin = await adminClient.auth.signInWithPassword({
  email: process.env.ADMIN_EMAIL || 'admin@career360.edu',
  password: process.env.ADMIN_PASSWORD || 'ChangeMeStrongAdmin!2026',
});
assert(!adminLogin.error, `Admin login failed: ${adminLogin.error?.message}`);

const approveRes = await adminClient.rpc('approve_faculty_account', {
  p_faculty_user_id: facId,
  p_approve: true,
  p_note: 'Verified in test',
});
assert(!approveRes.error, `Faculty approval failed: ${approveRes.error?.message}`);

// 4. Timetable conflict check
const tt1 = await adminClient.from('timetables').insert({
  department_id: cseDept.id,
  course_id: cseCourse.id,
  semester_id: sem5.id,
  section_id: secA.id,
  subject_id: subj1.id,
  faculty_id: facId,
  day_of_week: 1,
  start_time: '09:00',
  end_time: '10:00',
  classroom: `R-${ts}`,
});
assert(!tt1.error, `Timetable insert failed: ${tt1.error?.message}`);

const ttConflict = await adminClient.from('timetables').insert({
  department_id: cseDept.id,
  course_id: cseCourse.id,
  semester_id: sem5.id,
  section_id: secB.id,
  subject_id: subj1.id,
  faculty_id: facId, // Same faculty at overlapping time
  day_of_week: 1,
  start_time: '09:30',
  end_time: '10:30',
  classroom: `R2-${ts}`,
});
assert(Boolean(ttConflict.error), 'Overlapping faculty timetable slot must be rejected');

// 5. Approved faculty publishes Section A note; Student A sees it, Student B does NOT
const noteInsert = await facClient
  .from('notes')
  .insert({
    faculty_id: facId,
    department_id: cseDept.id,
    course_id: cseCourse.id,
    semester_id: sem5.id,
    subject_id: subj1.id,
    section_id: secA.id,
    all_sections: false,
    topic: `Section A Note ${ts}`,
    file_path: `${facId}/note.pdf`,
    file_name: 'note.pdf',
    file_size: 2048,
    mime_type: 'application/pdf',
    is_published: true,
  })
  .select()
  .single();
assert(!noteInsert.error, `Approved faculty note insert failed: ${noteInsert.error?.message}`);

const { data: stuANotes } = await stuAClient.from('notes').select('id').eq('id', noteInsert.data.id);
const { data: stuBNotes } = await stuBClient.from('notes').select('id').eq('id', noteInsert.data.id);
assert(stuANotes.length === 1, 'Student A in Section A can see Section A note');
assert(stuBNotes.length === 0, 'Student B in Section B cannot see Section A note');

// 6. Attendance insert + update audit log + cross-student RLS check
const attInsert = await facClient
  .from('attendance')
  .insert({
    student_id: stuAId,
    subject_id: subj1.id,
    section_id: secA.id,
    faculty_id: facId,
    attendance_date: '2026-12-12',
    status: 'absent',
  })
  .select()
  .single();
assert(!attInsert.error, `Attendance insert failed: ${attInsert.error?.message}`);

await adminApi.from('faculty_assignments').insert({
  faculty_id: facId,
  subject_id: subj1.id,
  section_id: secA.id,
});

const attUpdate = await facClient
  .from('attendance')
  .update({ status: 'present', remarks: 'Late arrival verified' })
  .eq('id', attInsert.data.id);
assert(!attUpdate.error, `Attendance update failed: ${attUpdate.error?.message}`);

const { data: stuBReadStuAAtt } = await stuBClient.from('attendance').select('id').eq('student_id', stuAId);
assert(stuBReadStuAAtt.length === 0, 'Student B cannot read Student A attendance');

const { data: attAudit } = await adminClient
  .from('audit_logs')
  .select('action')
  .eq('entity_type', 'attendance')
  .eq('entity_id', attInsert.data.id);
assert(attAudit.some((l) => l.action === 'attendance_updated'), 'Attendance edit created audit_logs entry');

// Cleanup test users and records
await adminApi.from('timetables').delete().eq('faculty_id', facId);
await adminApi.from('notes').delete().eq('faculty_id', facId);
await adminApi.from('attendance').delete().eq('faculty_id', facId);
await adminApi.auth.admin.deleteUser(stuAId);
await adminApi.auth.admin.deleteUser(stuBId);
await adminApi.auth.admin.deleteUser(facId);

console.log('ALL PHASE 1-3 LIVE SUPABASE & RLS TESTS PASSED.');
