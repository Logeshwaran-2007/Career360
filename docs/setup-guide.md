# CAREER360 — Local Setup, Testing & Deployment Guide

## 1. Prerequisites

- **Node.js** `>= 20.x` (`npm >= 10.x`)
- **Docker Desktop** (for local Supabase stack) — OR a free **Supabase Cloud** account
- **Git**

---

## 2. Local Development Setup (Docker + Supabase CLI)

1. **Install dependencies:**
   ```bash
   npm install
   npm --prefix frontend install
   ```
2. **Start Docker Desktop** and wait until the engine is running (`docker info` succeeds).
3. **Start the local Supabase stack:**
   ```bash
   npx supabase start
   ```
   This starts Postgres, Auth (GoTrue), PostgREST, Storage, Edge Functions, and Studio, and automatically applies all 14 migrations in `supabase/migrations/` plus `supabase/seed.sql`.
4. **Configure environment files:**
   - Copy [.env.example](file:///c:/Users/chand/Downloads/career360/.env.example) to `.env` (repo root) and `frontend/.env`.
   - Paste the `API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`, and `DB_URL` printed by `npx supabase start`.
5. **Bootstrap Admin & Placement Officer accounts (protected script):**
   ```bash
   npm run bootstrap:admin
   ```
   Creates `admin@career360.edu` (`admin`) and `placement@career360.edu` (`placement_officer`) using `SUPABASE_SERVICE_ROLE_KEY`.
6. **Seed clearly labelled `[DEMO]` records (optional):**
   ```bash
   npm run seed:demo
   ```
7. **Start the frontend dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/`.

---

## 3. Alternative: Connecting a Supabase Cloud Project

If Docker is unavailable on your machine:
1. Create a project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Populate `frontend/.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and root `.env` (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`).
3. Link and push migrations:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
4. Run `supabase/seed.sql` in the Supabase SQL Editor (or `psql "$SUPABASE_DB_URL" -f supabase/seed.sql`).
5. Run `npm run bootstrap:admin` (and optionally `npm run seed:demo`).
6. Deploy Edge Functions:
   ```bash
   npx supabase functions deploy signed-download
   npx supabase functions deploy resume-ai-suggest
   npx supabase functions deploy execute-code
   npx supabase functions deploy execute-sql
   ```

---

## 4. Optional External Integrations

Configure these secrets ONLY in Supabase Edge Function environment variables (never in `frontend/.env` or `VITE_*` variables):

- **Judge0 Code Execution (`execute-code`)**:
  - `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST`
  - Without these, the coding workspace runs in a clearly labelled **DEMO MODE** with a visible banner.
- **AI Resume Suggestions (`resume-ai-suggest`)**:
  - `AI_PROVIDER` (`openai` or `gemini`), `AI_API_KEY`, `AI_MODEL` (e.g. `gpt-4o-mini` or `gemini-1.5-flash`)
  - Without `AI_API_KEY`, the UI disables the AI suggestion button with an explanation.

Set Edge Function secrets on Supabase Cloud via:
```bash
npx supabase secrets set JUDGE0_API_URL=... JUDGE0_API_KEY=... AI_PROVIDER=openai AI_API_KEY=...
```

---

## 5. Testing Commands

```bash
npm run verify:schema            # Verify all 36 tables and RLS statements across migrations
npm run build                    # TypeScript check + Vite production bundle
npm run test:e2e                 # Comprehensive cross-role RLS, signed URL & SQL sandbox checks
node supabase/scripts/test-phase1-3.mjs
node supabase/scripts/test-phase4.mjs
node supabase/scripts/test-phase5.mjs
node supabase/scripts/test-phase6.mjs
```

---

## 6. Production Deployment (Vercel + Supabase)

### Step A — Supabase Backend
1. Create a production Supabase project and push all migrations (`npx supabase db push`).
2. Seed the initial academic catalog (`supabase/seed.sql`) and change `ADMIN_PASSWORD` / `PLACEMENT_PASSWORD` in `.env` before running `npm run bootstrap:admin`.
3. Deploy all 4 Edge Functions (`signed-download`, `resume-ai-suggest`, `execute-code`, `execute-sql`) and configure optional secrets via `supabase secrets set`.
4. In Supabase Dashboard → **Authentication → URL Configuration**, set **Site URL** to your Vercel domain (e.g. `https://career360.vercel.app`) and add `https://career360.vercel.app/**` to Redirect URLs.

### Step B — Vercel Frontend
1. Import the repository into [Vercel](https://vercel.com/new).
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Add Environment Variables in Vercel:
   - `VITE_SUPABASE_URL` = your production Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your production Supabase `anon` key
5. Add a `frontend/vercel.json` SPA rewrite if not using platform defaults:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
6. Deploy and verify login, role redirects, signed note downloads, and Edge Functions on the live domain.
