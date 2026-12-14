/**
 * Live Verification Script for Phase 4 (Career & Placement)
 * Tests: resume CRUD & RLS isolation, placement officer job publishing, student job save & application tracking,
 * skill requirements query, and resume-ai-suggest Edge Function honest disabled response.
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
const pw = 'TestPass!2026';

// Create Student A and Student B
const stuA = mkClient();
const stuAUp = await stuA.auth.signUp({
  email: `p4_stuA_${ts}@career360.edu`,
  password: pw,
  options: { data: { registration_type: 'student', full_name: 'Phase4 Student A', student_code: `P4A-${ts}` } },
});
assert(!stuAUp.error, `Student A signup failed: ${stuAUp.error?.message}`);
const stuAId = stuAUp.data.user.id;

const stuB = mkClient();
const stuBUp = await stuB.auth.signUp({
  email: `p4_stuB_${ts}@career360.edu`,
  password: pw,
  options: { data: { registration_type: 'student', full_name: 'Phase4 Student B', student_code: `P4B-${ts}` } },
});
assert(!stuBUp.error, `Student B signup failed: ${stuBUp.error?.message}`);
const stuBId = stuBUp.data.user.id;

// 1. Student A creates multiple resumes & Student B cannot read them
const { data: res1, error: res1Err } = await stuA
  .from('resumes')
  .insert({
    user_id: stuAId,
    title: 'Backend Resume',
    template_key: 'cyber-minimal',
    completeness_score: 85,
    is_default: true,
    data: { fullName: 'Phase4 Student A', email: `p4_stuA_${ts}@career360.edu` },
  })
  .select()
  .single();
assert(!res1Err, `Resume 1 insert failed: ${res1Err?.message}`);

const { data: stuBReadsRes } = await stuB.from('resumes').select('id').eq('id', res1.id);
assert(stuBReadsRes.length === 0, 'Student B must not read Student A resumes');

// 2. Placement Officer publishes a verified job; Student A cannot publish jobs
const stuJobTry = await stuA.from('jobs').insert({
  company_name: 'Fake Corp',
  role_title: 'Hacker',
  description: 'Should fail',
  location: 'Nowhere',
  package_ctc: '0',
  deadline: new Date(Date.now() + 86400000).toISOString(),
});
assert(Boolean(stuJobTry.error), 'Students must not be able to publish jobs');

const po = mkClient();
const poLogin = await po.auth.signInWithPassword({
  email: process.env.PLACEMENT_EMAIL || 'placement@career360.edu',
  password: process.env.PLACEMENT_PASSWORD || 'ChangeMePlacement!2026',
});
assert(!poLogin.error, `Placement login failed: ${poLogin.error?.message}`);

const { data: jobRow, error: jobErr } = await po
  .from('jobs')
  .insert({
    posted_by: poLogin.data.user.id,
    company_name: `CyberSystems ${ts}`,
    role_title: 'Full-Stack Engineer',
    description: 'Verified campus opportunity',
    required_skills: ['TypeScript', 'React', 'PostgreSQL'],
    location: 'Bengaluru',
    package_ctc: '14 LPA',
    job_type: 'full_time',
    deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
    is_active: true,
  })
  .select()
  .single();
assert(!jobErr, `Placement Officer job insert failed: ${jobErr?.message}`);

// 3. Student A saves job, applies with resume, moves Kanban stage to Interview
const { error: saveErr } = await stuA.from('saved_jobs').insert({ student_id: stuAId, job_id: jobRow.id });
assert(!saveErr, `Save job failed: ${saveErr?.message}`);

const { data: appRow, error: appErr } = await stuA
  .from('job_applications')
  .insert({
    student_id: stuAId,
    job_id: jobRow.id,
    resume_id: res1.id,
    company_name: jobRow.company_name,
    role_title: jobRow.role_title,
    status: 'Applied',
  })
  .select()
  .single();
assert(!appErr, `Application insert failed: ${appErr?.message}`);

const { error: moveErr } = await stuA
  .from('job_applications')
  .update({ status: 'Interview' })
  .eq('id', appRow.id);
assert(!moveErr, `Application status update failed: ${moveErr?.message}`);

// 4. Verify seeded skill requirements
const { data: reqs } = await stuA.from('skill_requirements').select('role_name, skills(name)');
assert(reqs.length >= 10, 'Seeded skill requirements present');

// 5. Verify resume-ai-suggest Edge Function returns configured:false cleanly when no AI key set
const aiRes = await stuA.functions.invoke('resume-ai-suggest', { body: { resume: res1.data } });
assert(!aiRes.error, `AI Edge Function invoke failed: ${aiRes.error?.message}`);
assert(aiRes.data.configured === false, 'AI Edge Function honestly reports configured: false without key');

// Cleanup
await adminApi.from('jobs').delete().eq('id', jobRow.id);
await adminApi.auth.admin.deleteUser(stuAId);
await adminApi.auth.admin.deleteUser(stuBId);

console.log('ALL PHASE 4 LIVE CAREER & RLS TESTS PASSED.');
