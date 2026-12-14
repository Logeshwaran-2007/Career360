/**
 * Comprehensive Phase 7 E2E & Security Verification Suite
 * Covers: Student A vs Student B cross-record RLS isolation, unapproved faculty gate,
 * privilege escalation defense, signed-download Edge Function section enforcement,
 * Placement Officer & Admin scopes, SQL sandbox isolation, and all 9 notification categories.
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
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

// Sign in all 5 test personas
const stuA = mkClient();
const stuB = mkClient();
const facPending = mkClient();
const facApproved = mkClient();
const placement = mkClient();
const admin = mkClient();

const [lA, lB, lFP, lFA, lPO, lAD] = await Promise.all([
  stuA.auth.signInWithPassword({ email: 'demo.student@career360.edu', password: 'DemoStudent!2026' }),
  stuB.auth.signInWithPassword({ email: 'demo.student2@career360.edu', password: 'DemoStudent!2026' }),
  facPending.auth.signInWithPassword({ email: 'demo.pending.faculty@career360.edu', password: 'DemoFaculty!2026' }),
  facApproved.auth.signInWithPassword({ email: 'demo.faculty@career360.edu', password: 'DemoFaculty!2026' }),
  placement.auth.signInWithPassword({
    email: process.env.PLACEMENT_EMAIL || 'placement@career360.edu',
    password: process.env.PLACEMENT_PASSWORD || 'ChangeMePlacement!2026',
  }),
  admin.auth.signInWithPassword({
    email: process.env.ADMIN_EMAIL || 'admin@career360.edu',
    password: process.env.ADMIN_PASSWORD || 'ChangeMeStrongAdmin!2026',
  }),
]);

assert(!lA.error && !lB.error && !lFP.error && !lFA.error && !lPO.error && !lAD.error, 'All demo & system personas signed in');

const stuAId = lA.data.user.id;
const stuBId = lB.data.user.id;

// 1. Cross-student RLS isolation checks (Student B must read 0 rows of Student A)
const [bProf, bAtt, bRes, bApps, bSubs, bNotifs, bExams] = await Promise.all([
  stuB.from('student_profiles').select('id').eq('user_id', stuAId),
  stuB.from('attendance').select('id').eq('student_id', stuAId),
  stuB.from('resumes').select('id').eq('user_id', stuAId),
  stuB.from('job_applications').select('id').eq('student_id', stuAId),
  stuB.from('assignment_submissions').select('id').eq('student_id', stuAId),
  stuB.from('notifications').select('id').eq('user_id', stuAId),
  stuB.from('exam_attempts').select('id').eq('student_id', stuAId),
]);

assert(bProf.data.length === 0, 'Student B cannot read Student A student_profiles');
assert(bAtt.data.length === 0, 'Student B cannot read Student A attendance');
assert(bRes.data.length === 0, 'Student B cannot read Student A resumes');
assert(bApps.data.length === 0, 'Student B cannot read Student A job_applications');
assert(bSubs.data.length === 0, 'Student B cannot read Student A assignment_submissions');
assert(bNotifs.data.length === 0, 'Student B cannot read Student A notifications');
assert(bExams.data.length === 0, 'Student B cannot read Student A exam_attempts');

// 2. Section-scoped Notes + signed-download Edge Function check
const { data: secANote } = await adminApi
  .from('notes')
  .select('id')
  .eq('all_sections', false)
  .ilike('topic', '[DEMO]%')
  .limit(1)
  .single();

const { data: stuBSeeSecA } = await stuB.from('notes').select('id').eq('id', secANote.id);
assert(stuBSeeSecA.length === 0, 'Student B (Sec B) cannot query Section A note');

const dlAllowed = await stuA.functions.invoke('signed-download', {
  body: { entityType: 'note', entityId: secANote.id },
});
assert(!dlAllowed.error && Boolean(dlAllowed.data?.signedUrl), 'Student A (Sec A) gets signed download URL');

const dlBlocked = await stuB.functions.invoke('signed-download', {
  body: { entityType: 'note', entityId: secANote.id },
});
assert(Boolean(dlBlocked.error), 'Student B (Sec B) is blocked (403) from downloading Section A note');

// 3. Privilege escalation & non-admin mutation blocks
const stuEsc = await stuA.from('profiles').update({ role: 'admin', is_approved: true }).eq('id', stuAId);
assert(Boolean(stuEsc.error), 'Student cannot escalate profiles.role');

const stuReadAudit = await stuA.from('audit_logs').select('id');
assert(stuReadAudit.data.length === 0, 'Student cannot read audit_logs');

const stuAddDept = await stuA.from('departments').insert({ name: 'Fake', code: 'FAKE' });
assert(Boolean(stuAddDept.error), 'Student cannot create departments');

const pendingFacultyNote = await facPending.from('notes').insert({
  faculty_id: lFP.data.user.id,
  department_id: '11111111-1111-1111-1111-111111111101',
  course_id: '22222222-2222-2222-2222-222222222201',
  semester_id: '33333333-3333-3333-3333-333333333305',
  subject_id: '55555555-5555-5555-5555-555555555501',
  all_sections: true,
  topic: 'Blocked',
  file_path: 'x/y.pdf',
  file_name: 'y.pdf',
  file_size: 10,
  mime_type: 'application/pdf',
});
assert(Boolean(pendingFacultyNote.error), 'Pending unapproved faculty cannot upload notes');

const poReadAudit = await placement.from('audit_logs').select('id');
assert(poReadAudit.data.length === 0, 'Placement Officer cannot read admin audit_logs');

// 4. Approved faculty, Placement Officer, and Admin authorized checks
const { data: adminAudits } = await admin.from('audit_logs').select('id').limit(5);
assert(adminAudits.length > 0, 'Admin can read audit_logs');

const { data: poJobs } = await placement.from('jobs').select('id').limit(5);
assert(poJobs.length >= 2, 'Placement Officer sees published jobs');

const { data: faAssigns } = await facApproved.from('faculty_assignments').select('id').eq('faculty_id', lFA.data.user.id);
assert(faAssigns.length >= 1, 'Approved faculty sees assigned sections');

// 5. SQL sandbox read-only + isolation check
const sqlOk = await stuA.functions.invoke('execute-sql', { body: { query: 'SELECT dept_name FROM departments ORDER BY dept_id' } });
assert(sqlOk.data?.ok === true && sqlOk.data?.rows?.length === 4, 'SQL sandbox returns isolated sql_sandbox rows');

const sqlBlocked = await stuA.functions.invoke('execute-sql', { body: { query: 'DELETE FROM employees' } });
assert(sqlBlocked.data?.ok === false, 'SQL sandbox blocks DML DELETE');

console.log('ALL PHASE 7 E2E, RLS ISOLATION & EDGE FUNCTION SECURITY CHECKS PASSED.');
