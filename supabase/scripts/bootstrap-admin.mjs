/**
 * Protected Admin & Placement Officer Bootstrap Script
 * Usage: node supabase/scripts/bootstrap-admin.mjs
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in root .env (never in frontend).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createClient } = require('../../frontend/node_modules/@supabase/supabase-js');

function loadEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv(path.resolve(process.cwd(), '.env'));

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensurePrivilegedUser({ email, password, fullName, role }) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, registration_type: 'student' },
    });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`Created auth user for ${role}: ${email}`);
  } else {
    console.log(`Found existing auth user for ${role}: ${email}`);
  }

  // Promote role server-side using service_role (bypasses client guard)
  const { error: updateErr } = await supabase
    .from('profiles')
    .update({ role, full_name: fullName, is_approved: true, is_active: true })
    .eq('id', user.id);

  if (updateErr) throw updateErr;

  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    actor_role: 'system',
    action: 'privileged_account_bootstrapped',
    entity_type: 'profiles',
    entity_id: user.id,
    new_values: { email, role },
  });

  console.log(`Verified ${role} role on profiles for ${email}`);
}

const adminEmail = process.env.ADMIN_EMAIL || 'admin@career360.edu';
const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeStrongAdmin!2026';
const adminName = process.env.ADMIN_FULL_NAME || 'System Administrator';

const placementEmail = process.env.PLACEMENT_EMAIL || 'placement@career360.edu';
const placementPassword = process.env.PLACEMENT_PASSWORD || 'ChangeMePlacement!2026';
const placementName = process.env.PLACEMENT_FULL_NAME || 'Placement Officer';

await ensurePrivilegedUser({ email: adminEmail, password: adminPassword, fullName: adminName, role: 'admin' });
await ensurePrivilegedUser({ email: placementEmail, password: placementPassword, fullName: placementName, role: 'placement_officer' });
console.log('Protected bootstrap completed.');
