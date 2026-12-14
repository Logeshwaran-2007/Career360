import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DownloadRequest {
  entityType: 'note' | 'assignment_ref' | 'submission' | 'avatar';
  entityId: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Verify caller JWT using anon client
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();

    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: profile } = await adminClient
      .from('profiles')
      .select('id, role, is_active, is_approved')
      .eq('id', user.id)
      .single();

    if (!profile || !profile.is_active) {
      return new Response(JSON.stringify({ error: 'Account inactive' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as DownloadRequest;
    let bucket = '';
    let filePath = '';

    if (body.entityType === 'note') {
      const { data: note } = await adminClient
        .from('notes')
        .select('*')
        .eq('id', body.entityId)
        .single();

      if (!note) {
        return new Response(JSON.stringify({ error: 'Note not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let allowed = profile.role === 'admin' || note.faculty_id === user.id;
      if (!allowed && profile.role === 'student' && note.is_published) {
        const { data: sp } = await adminClient
          .from('student_profiles')
          .select('department_id, course_id, semester_id, section_id')
          .eq('user_id', user.id)
          .single();

        if (
          sp &&
          sp.department_id === note.department_id &&
          sp.course_id === note.course_id &&
          sp.semester_id === note.semester_id &&
          (note.all_sections === true || sp.section_id === note.section_id)
        ) {
          allowed = true;
        }
      }

      if (!allowed) {
        return new Response(JSON.stringify({ error: 'Forbidden: note outside your section scope' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      bucket = 'notes';
      filePath = note.file_path;
    } else if (body.entityType === 'assignment_ref') {
      const { data: assignment } = await adminClient
        .from('assignments')
        .select('*, subjects(semester_id)')
        .eq('id', body.entityId)
        .single();

      if (!assignment || !assignment.reference_file_path) {
        return new Response(JSON.stringify({ error: 'Reference file not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let allowed = profile.role === 'admin' || assignment.faculty_id === user.id;
      if (!allowed && profile.role === 'student' && assignment.is_published) {
        const { data: sp } = await adminClient
          .from('student_profiles')
          .select('semester_id, section_id')
          .eq('user_id', user.id)
          .single();
        const subSemId = (assignment.subjects as { semester_id?: string } | null)?.semester_id;
        if (
          sp &&
          sp.semester_id === subSemId &&
          (assignment.all_sections === true || sp.section_id === assignment.section_id)
        ) {
          allowed = true;
        }
      }

      if (!allowed) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      bucket = 'notes';
      filePath = assignment.reference_file_path;
    } else if (body.entityType === 'submission') {
      const { data: sub } = await adminClient
        .from('assignment_submissions')
        .select('*, assignments(faculty_id)')
        .eq('id', body.entityId)
        .single();

      if (!sub) {
        return new Response(JSON.stringify({ error: 'Submission not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const facId = (sub.assignments as { faculty_id?: string } | null)?.faculty_id;
      const allowed =
        profile.role === 'admin' ||
        sub.student_id === user.id ||
        (profile.role === 'faculty' && profile.is_approved && facId === user.id);

      if (!allowed) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      bucket = 'submissions';
      filePath = sub.file_path;
    } else if (body.entityType === 'avatar') {
      const { data: targetProfile } = await adminClient
        .from('profiles')
        .select('avatar_url')
        .eq('id', body.entityId)
        .single();

      if (!targetProfile?.avatar_url) {
        return new Response(JSON.stringify({ error: 'Avatar not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      bucket = 'avatars';
      filePath = targetProfile.avatar_url;
    } else {
      return new Response(JSON.stringify({ error: 'Invalid entityType' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: signed, error: signErr } = await adminClient.storage
      .from(bucket)
      .createSignedUrl(filePath, 120);

    if (signErr || !signed) {
      return new Response(JSON.stringify({ error: signErr?.message || 'Failed to generate URL' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Rewrite internal Docker kong origin (e.g. http://kong:8000 or 127.0.0.1:8000) to browser-reachable Supabase URL
    let publicSignedUrl = signed.signedUrl;
    try {
      const parsed = new URL(publicSignedUrl);
      if (
        parsed.hostname === 'kong' ||
        parsed.hostname.startsWith('supabase_kong') ||
        parsed.port === '8000'
      ) {
        const publicBase = Deno.env.get('PUBLIC_SUPABASE_URL') || 'http://127.0.0.1:54321';
        const base = new URL(publicBase);
        parsed.protocol = base.protocol;
        parsed.host = base.host;
        publicSignedUrl = parsed.toString();
      }
    } catch {
      // Keep signedUrl as returned if URL parsing fails
    }

    return new Response(JSON.stringify({ signedUrl: publicSignedUrl }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
