/**
 * Live Verification Script for Phase 6 (All 9 Notification Triggers, Admin Controls & Demo Data)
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

// Sign in as Demo Student 1 (Section A)
const stu = mkClient();
const stuLogin = await stu.auth.signInWithPassword({
  email: 'demo.student@career360.edu',
  password: 'DemoStudent!2026',
});
assert(!stuLogin.error, `Demo student login failed: ${stuLogin.error?.message}`);

// Trigger due reminders (deadline, interview, puzzle)
const { error: remErr } = await stu.rpc('generate_due_reminders');
assert(!remErr, `generate_due_reminders failed: ${remErr?.message}`);

// Also test feedback trigger by grading/updating a submission for Demo Student 1
const { data: assign } = await adminApi
  .from('assignments')
  .select('id')
  .ilike('title', '[DEMO]%')
  .limit(1)
  .single();

if (assign) {
  const { data: sub } = await adminApi
    .from('assignment_submissions')
    .upsert(
      {
        assignment_id: assign.id,
        student_id: stuLogin.data.user.id,
        file_path: `${stuLogin.data.user.id}/demo_test.pdf`,
        file_name: 'demo_test.pdf',
        file_size: 128,
        status: 'submitted',
      },
      { onConflict: 'assignment_id,student_id' }
    )
    .select()
    .single();

  await adminApi
    .from('assignment_submissions')
    .update({ status: 'graded', marks_obtained: 95, feedback: '[DEMO] Clean Dijkstra implementation!' })
    .eq('id', sub.id);
}

// Verify notifications generated across all 9 categories!
const { data: notifs } = await stu
  .from('notifications')
  .select('category, title')
  .eq('user_id', stuLogin.data.user.id);

const categories = new Set((notifs || []).map((n) => n.category));
const expected = ['notes', 'assignment', 'deadline', 'timetable', 'exam', 'job', 'interview', 'feedback', 'puzzle'];
for (const cat of expected) {
  assert(categories.has(cat), `Missing notification category: ${cat}`);
}

// Verify Admin user activation/deactivation RPC + audit_logs
const admin = mkClient();
const adminLogin = await admin.auth.signInWithPassword({
  email: process.env.ADMIN_EMAIL || 'admin@career360.edu',
  password: process.env.ADMIN_PASSWORD || 'ChangeMeStrongAdmin!2026',
});
assert(!adminLogin.error, `Admin login failed: ${adminLogin.error?.message}`);

// Deactivate & reactivate demo.student2@career360.edu
const { data: usersList } = await admin.from('profiles').select('id, email').eq('email', 'demo.student2@career360.edu').single();
await admin.rpc('admin_set_user_status', { p_user_id: usersList.id, p_is_active: false });
await admin.rpc('admin_set_user_status', { p_user_id: usersList.id, p_is_active: true });

const { data: audit } = await admin
  .from('audit_logs')
  .select('action')
  .eq('entity_id', usersList.id);
assert(
  audit.some((a) => a.action === 'user_deactivated') && audit.some((a) => a.action === 'user_activated'),
  'Admin user activation/deactivation recorded in audit_logs'
);

console.log('ALL PHASE 6 NOTIFICATIONS (9/9), ADMIN GOVERNANCE & DEMO SEED TESTS PASSED.');
