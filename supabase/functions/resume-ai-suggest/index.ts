import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiKey = Deno.env.get('AI_API_KEY')?.trim();
    const aiProvider = (Deno.env.get('AI_PROVIDER') || 'openai').toLowerCase();
    const aiModel = Deno.env.get('AI_MODEL') || 'gpt-4o-mini';

    if (!aiKey) {
      return new Response(
        JSON.stringify({
          configured: false,
          reason:
            'AI suggestions are disabled because AI_API_KEY is not configured in backend Edge Function environment variables.',
          suggestions: [],
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { resume } = await req.json();
    const prompt = `Review this student resume JSON and provide 4 concise, actionable improvements for impact metrics, clarity, and ATS keywords:\n${JSON.stringify(
      resume
    ).slice(0, 6000)}`;

    let text = '';
    if (aiProvider === 'gemini') {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${aiModel}:generateContent?key=${aiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      const data = await resp.json();
      text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiKey}`,
        },
        body: JSON.stringify({
          model: aiModel,
          messages: [
            { role: 'system', content: 'You are an expert technical recruiter and resume coach.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.4,
        }),
      });
      const data = await resp.json();
      text = data?.choices?.[0]?.message?.content || '';
    }

    const suggestions = text
      .split('\n')
      .map((s: string) => s.replace(/^[-*\d.)\s]+/, '').trim())
      .filter((s: string) => s.length > 10)
      .slice(0, 5);

    return new Response(
      JSON.stringify({
        configured: true,
        suggestions,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'AI request failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
