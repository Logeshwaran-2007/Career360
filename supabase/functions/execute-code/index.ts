import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const JUDGE0_LANG_IDS: Record<string, number> = {
  bash: 46,
  c: 50,
  csharp: 51,
  cpp: 54,
  go: 60,
  java: 62,
  javascript: 63,
  php: 68,
  python: 71,
  ruby: 72,
  rust: 73,
  typescript: 74,
  kotlin: 78,
  r: 80,
  scala: 81,
  swift: 83,
};

interface ExecuteRequest {
  problemId: string;
  language: string;
  sourceCode: string;
  mode: 'run' | 'submit';
  customStdin?: string;
  freeRun?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = authData.user.id;
    const adminClient = createClient(supabaseUrl, serviceKey);
    const body = (await req.json()) as ExecuteRequest;

    const { data: problem, error: probErr } = await adminClient
      .from('coding_problems')
      .select('*')
      .eq('id', body.problemId)
      .single();

    if (probErr || !problem) {
      return new Response(JSON.stringify({ error: 'Problem not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const testCases = (problem.test_cases || []) as Array<{ input: string; expected: string }>;
    const code = (body.sourceCode || '').trim();

    let status: 'Accepted' | 'Wrong Answer' | 'Runtime Error' | 'Compilation Error' | 'Demo Passed' =
      'Wrong Answer';
    let executionMode: 'judge0' | 'sql_sandbox' | 'demo' = 'demo';
    let passedCases = 0;
    const totalCases = Math.max(1, testCases.length);
    let runtimeMs = 12;
    let stdout = '';
    let stderr = '';
    let demoBanner: string | null = null;
    let results: Array<{ input: string; expected: string; actual: string; passed: boolean }> = [];

    if (problem.is_sql || body.language === 'sql') {
      executionMode = 'sql_sandbox';
      const t0 = Date.now();
      const { data: rows, error: sqlErr } = await userClient.rpc('run_sql_sandbox_query', {
        p_query: code,
      });
      runtimeMs = Math.max(1, Date.now() - t0);

      if (sqlErr) {
        status = 'Runtime Error';
        stderr = sqlErr.message;
        results = testCases.map((tc) => ({
          input: tc.input,
          expected: tc.expected,
          actual: sqlErr.message,
          passed: false,
        }));
      } else {
        const serialized = JSON.stringify(rows || [], null, 2);
        stdout = serialized;
        const expectedMarker = testCases[0]?.expected || '';
        const hasRows = Array.isArray(rows) && rows.length > 0;
        const matches = expectedMarker ? serialized.includes(expectedMarker) : hasRows;
        if (hasRows && matches) {
          status = 'Accepted';
          passedCases = totalCases;
        } else {
          status = 'Wrong Answer';
        }
        results = testCases.map((tc) => ({
          input: tc.input,
          expected: tc.expected,
          actual: hasRows ? `${(rows as unknown[]).length} row(s) returned` : '0 rows',
          passed: hasRows && (!tc.expected || serialized.includes(tc.expected)),
        }));
      }
    } else {
      const judgeUrl = Deno.env.get('JUDGE0_API_URL')?.trim();
      const judgeKey = Deno.env.get('JUDGE0_API_KEY')?.trim();
      const judgeHost = Deno.env.get('JUDGE0_API_HOST')?.trim();
      const normalizedLang = (body.language || 'python').toLowerCase();

      if (judgeUrl && JUDGE0_LANG_IDS[normalizedLang]) {
        executionMode = 'judge0';
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (judgeKey) headers['X-RapidAPI-Key'] = judgeKey;
        if (judgeHost) headers['X-RapidAPI-Host'] = judgeHost;

        const isCustomRun = body.mode === 'run' && (Boolean(body.freeRun) || (body.customStdin !== undefined && body.customStdin.trim().length > 0));
        const casesToRun = isCustomRun
          ? [{ input: body.customStdin || '', expected: body.freeRun ? '' : testCases[0]?.expected || '' }]
          : testCases;

        let allPassed = true;
        let hasCompileErr = false;
        let maxTime = 0;
        const stdouts: string[] = [];

        for (const tc of casesToRun) {
          try {
            const resp = await fetch(`${judgeUrl.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                language_id: JUDGE0_LANG_IDS[normalizedLang],
                source_code: code,
                stdin: tc.input,
              }),
            });
            if (!resp.ok) {
              const errText = await resp.text();
              allPassed = false;
              stderr = `Judge0 HTTP ${resp.status}: ${errText.slice(0, 300)}`;
              results.push({ input: tc.input, expected: tc.expected, actual: stderr, passed: false });
              continue;
            }
            const jr = await resp.json();
            const actualOut = (jr.stdout || '').trim();
            const compileErr = (jr.compile_output || '').trim();
            const runErr = (jr.stderr || jr.message || '').trim();
            const errOut = compileErr || runErr;
            if (compileErr || jr.status?.id === 6) hasCompileErr = true;
            const ok = !errOut && (body.freeRun || !tc.expected ? true : actualOut === tc.expected.trim());
            if (ok) passedCases++;
            else allPassed = false;
            if (errOut) stderr = errOut;
            if (actualOut) stdouts.push(actualOut);
            maxTime = Math.max(maxTime, Math.round(Number(jr.time || 0.02) * 1000));
            results.push({
              input: tc.input,
              expected: body.freeRun ? '(custom run)' : tc.expected,
              actual: actualOut || errOut || '(no output)',
              passed: ok,
            });
          } catch (fetchErr) {
            allPassed = false;
            stderr = fetchErr instanceof Error ? `Judge0 network error: ${fetchErr.message}` : 'Judge0 request failed';
            results.push({ input: tc.input, expected: tc.expected, actual: stderr, passed: false });
          }
        }

        stdout = stdouts.join('\n---\n');
        runtimeMs = maxTime || 25;
        status = hasCompileErr
          ? 'Compilation Error'
          : stderr
          ? 'Runtime Error'
          : allPassed
          ? 'Accepted'
          : 'Wrong Answer';
      } else {
        // Honest clearly labelled DEMO MODE when Judge0 is not configured
        executionMode = 'demo';
        demoBanner =
          'DEMO MODE ACTIVE — Judge0 execution engine is not configured (JUDGE0_API_URL missing). Results below are simulated predefined checks, not live compiled execution.';

        const defaultStub = (problem.starter_code?.[normalizedLang] || '').trim();
        const looksLikeStub =
          code.length < 15 ||
          /^[\s\S]*\bpass\b\s*$/.test(code) ||
          (defaultStub.length > 0 && code === defaultStub);

        if (looksLikeStub) {
          status = 'Wrong Answer';
          passedCases = 0;
          stderr = 'Demo check: solution appears unchanged or incomplete. Implement logic before submitting.';
          results = testCases.map((tc) => ({
            input: tc.input,
            expected: tc.expected,
            actual: '[DEMO] Incomplete / stub solution',
            passed: false,
          }));
        } else {
          status = 'Demo Passed';
          passedCases = totalCases;
          stdout = `[DEMO OUTPUT - ${normalizedLang.toUpperCase()}] Simulated pass on ${totalCases}/${totalCases} predefined test case(s). Configure JUDGE0_API_URL in supabase/.env for live compilation.`;
          results = testCases.map((tc) => ({
            input: tc.input,
            expected: tc.expected,
            actual: `[DEMO] ${tc.expected}`,
            passed: true,
          }));
        }
      }
    }

    if (body.mode === 'submit') {
      const isPassing = status === 'Accepted' || status === 'Demo Passed';

      // Check if user already solved this problem before inserting
      const { data: priorPass } = await adminClient
        .from('coding_submissions')
        .select('id')
        .eq('user_id', userId)
        .eq('problem_id', problem.id)
        .in('status', ['Accepted', 'Demo Passed'])
        .limit(1);

      await adminClient.from('coding_submissions').insert({
        user_id: userId,
        problem_id: problem.id,
        language: body.language,
        source_code: code,
        status,
        passed_cases: passedCases,
        total_cases: totalCases,
        runtime_ms: runtimeMs,
        execution_mode: executionMode,
        stdout,
        stderr,
      });

      if (isPassing && (!priorPass || priorPass.length === 0)) {
        const pts = problem.difficulty === 'Hard' ? 30 : problem.difficulty === 'Medium' ? 20 : 10;
        const today = new Date().toISOString().slice(0, 10);

        await adminClient.from('leaderboards').upsert({ user_id: userId }, { onConflict: 'user_id' });
        const { data: lb } = await adminClient
          .from('leaderboards')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (lb) {
          const newSolved = (lb.problems_solved || 0) + 1;
          await adminClient
            .from('leaderboards')
            .update({
              coding_points: (lb.coding_points || 0) + pts,
              total_points: (lb.total_points || 0) + pts,
              weekly_points: (lb.weekly_points || 0) + pts,
              problems_solved: newSolved,
              last_activity_date: today,
              current_streak: Math.max(1, lb.current_streak || 0),
              longest_streak: Math.max(lb.longest_streak || 0, Math.max(1, lb.current_streak || 0)),
            })
            .eq('user_id', userId);

          if (newSolved >= 1) {
            await adminClient.from('achievements').upsert(
              {
                user_id: userId,
                badge_key: 'first_code',
                title: 'First Submission Accepted',
                description: 'Solved your first coding problem on CAREER360',
                category: 'coding',
              },
              { onConflict: 'user_id,badge_key' }
            );
          }
          if (newSolved >= 5) {
            await adminClient.from('achievements').upsert(
              {
                user_id: userId,
                badge_key: 'coder_5',
                title: 'Algorithm Builder',
                description: 'Solved 5+ coding problems across subjects',
                category: 'coding',
              },
              { onConflict: 'user_id,badge_key' }
            );
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        status,
        executionMode,
        demoBanner,
        passedCases,
        totalCases,
        runtimeMs,
        stdout,
        stderr,
        results,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Execution error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
