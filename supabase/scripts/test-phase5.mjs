/**
 * Live Verification Script for Phase 5 (Coding Platform, Daily Puzzles, Exams, Leaderboard)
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

// Create Student in CSE Sem 5 Sec A
const stu = mkClient();
const stuUp = await stu.auth.signUp({
  email: `p5_stu_${ts}@career360.edu`,
  password: pw,
  options: {
    data: {
      registration_type: 'student',
      full_name: 'Phase5 Student',
      student_code: `P5-${ts}`,
      department_id: '11111111-1111-1111-1111-111111111101',
      course_id: '22222222-2222-2222-2222-222222222201',
      year: 3,
      semester_id: '33333333-3333-3333-3333-333333333305',
      section_id: '44444444-4444-4444-4444-444444444401',
    },
  },
});
assert(!stuUp.error, `Student signup failed: ${stuUp.error?.message}`);
const stuId = stuUp.data.user.id;

// 1. Verify 40+ coding problems and 30+ daily puzzles
const { data: problems } = await stu.from('coding_problems').select('id, slug, is_sql, subject_category');
assert(problems.length >= 40, `Expected >=40 coding problems, got ${problems.length}`);

const { data: puzzles } = await stu.rpc('get_puzzles_for_user');
assert(puzzles.length >= 30, `Expected >=30 puzzles, got ${puzzles.length}`);
assert(puzzles[0].correct_answer === null, 'Unattempted puzzle must hide correct_answer');

// 2. Submit puzzle once -> awards points; submit again -> 0 points (no repeat points)
const p1 = puzzles[0];
const { data: puzAdmin } = await adminApi.from('daily_puzzles').select('correct_answer').eq('id', p1.id).single();

const { data: sub1, error: sub1Err } = await stu.rpc('submit_puzzle_attempt', {
  p_puzzle_id: p1.id,
  p_answer: puzAdmin.correct_answer,
  p_time_taken_seconds: 18,
});
assert(!sub1Err, `Puzzle submit failed: ${sub1Err?.message}`);
assert(sub1.is_correct === true && sub1.points_awarded > 0, 'First correct puzzle attempt awards points');

const { data: sub2 } = await stu.rpc('submit_puzzle_attempt', {
  p_puzzle_id: p1.id,
  p_answer: puzAdmin.correct_answer,
  p_time_taken_seconds: 5,
});
assert(sub2.already_attempted === true && sub2.points_awarded === 0, 'Repeat puzzle attempt awards 0 points');

// 3. Test execute-code (DEMO MODE on DSA problem + SQL sandbox on DBMS problem + block public schema)
const dsaProb = problems.find((p) => !p.is_sql);
const execDemo = await stu.functions.invoke('execute-code', {
  body: {
    problemId: dsaProb.id,
    language: 'python',
    sourceCode: 'def solve(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen: return [seen[target - x], i]\n        seen[x] = i',
    mode: 'submit',
  },
});
assert(!execDemo.error, `execute-code demo failed: ${execDemo.error?.message}`);
assert(execDemo.data.executionMode === 'demo' && Boolean(execDemo.data.demoBanner), 'Demo mode banner present when Judge0 unconfigured');

const sqlProb = problems.find((p) => p.is_sql);
const execSqlOk = await stu.functions.invoke('execute-code', {
  body: {
    problemId: sqlProb.id,
    language: 'sql',
    sourceCode: 'SELECT full_name, salary FROM employees ORDER BY salary DESC',
    mode: 'submit',
  },
});
assert(!execSqlOk.error && execSqlOk.data.executionMode === 'sql_sandbox', 'SQL problem ran in sql_sandbox');

const execSqlBlocked = await stu.functions.invoke('execute-sql', {
  body: { query: 'SELECT * FROM public.profiles' },
});
assert(!execSqlBlocked.error && execSqlBlocked.data.ok === false, 'SQL sandbox must block public schema queries');

// 4. Verify leaderboard updated server-side
const { data: lb } = await stu.rpc('get_leaderboard_entries');
const stuLb = lb.find((r) => r.user_id === stuId);
assert(stuLb && stuLb.puzzle_points > 0 && stuLb.coding_points > 0, 'Leaderboard updated for puzzles and coding');

// 5. Verify Exam creation, hidden answers, and server-side scoring
const { data: adminUsers } = await adminApi.auth.admin.listUsers();
const adminUid = adminUsers.users.find((u) => u.email === (process.env.ADMIN_EMAIL || 'admin@career360.edu')).id;

const { data: exam, error: examInsertErr } = await adminApi
  .from('exams')
  .insert({
    faculty_id: adminUid,
    subject_id: '55555555-5555-5555-5555-555555555501',
    section_id: '44444444-4444-4444-4444-444444444401',
    all_sections: false,
    title: `Quiz ${ts}`,
    duration_minutes: 15,
    total_marks: 10,
    starts_at: new Date(Date.now() - 60000).toISOString(),
    ends_at: new Date(Date.now() + 3600000).toISOString(),
    is_published: true,
    results_published: false,
  })
  .select()
  .single();
assert(!examInsertErr, `Exam insert failed: ${examInsertErr?.message}`);

const { data: eq1 } = await adminApi
  .from('exam_questions')
  .insert({
    exam_id: exam.id,
    question_type: 'mcq',
    prompt: 'Time complexity of Binary Search?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
    correct_option: 'O(log n)',
    marks: 10,
    order_index: 0,
  })
  .select()
  .single();

const { data: safeQs, error: safeQsErr } = await stu.rpc('get_exam_questions_for_student', { p_exam_id: exam.id });
assert(!safeQsErr, `get_exam_questions_for_student failed: ${safeQsErr?.message}`);
assert(safeQs.length === 1 && safeQs[0].correct_option === null, 'Exam questions hide correct_option from students');

const { data: attempt } = await stu
  .from('exam_attempts')
  .insert({ exam_id: exam.id, student_id: stuId, status: 'in_progress', max_score: 10 })
  .select()
  .single();

await stu.from('exam_answers').insert({
  attempt_id: attempt.id,
  question_id: eq1.id,
  selected_option: 'O(log n)',
});

const { data: scored, error: scoreErr } = await stu.rpc('submit_exam_attempt', {
  p_attempt_id: attempt.id,
  p_is_auto: false,
});
assert(!scoreErr, `submit_exam_attempt failed: ${scoreErr?.message}`);
assert(Number(scored.total_score) === 10 && scored.status === 'submitted', 'Server-side exam scoring awarded 10/10');

// Cleanup
await adminApi.from('exams').delete().eq('id', exam.id);
await adminApi.auth.admin.deleteUser(stuId);

console.log('ALL PHASE 5 LIVE CODING, PUZZLES, SQL SANDBOX & EXAMS TESTS PASSED.');
