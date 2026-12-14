-- ============================================================================
-- Migration 000006: Private Storage Buckets & Storage Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'notes',
    'notes',
    false,
    26214400, -- 25 MiB
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/png',
      'image/jpeg',
      'image/webp',
      'application/zip',
      'application/x-zip-compressed'
    ]
  ),
  (
    'submissions',
    'submissions',
    false,
    26214400,
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'application/x-zip-compressed',
      'image/png',
      'image/jpeg',
      'text/plain'
    ]
  ),
  (
    'avatars',
    'avatars',
    false,
    5242880, -- 5 MiB
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'resume-assets',
    'resume-assets',
    false,
    5242880,
    ARRAY['application/pdf', 'image/png', 'image/jpeg']
  )
ON CONFLICT (id) DO NOTHING;

-- Notes storage policies: approved faculty upload into their own folder (<uid>/...); downloads via signed-download Edge Function
CREATE POLICY "notes_storage_faculty_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'notes'
  AND (public.is_admin() OR public.is_approved_faculty())
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "notes_storage_faculty_update" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'notes'
  AND (public.is_admin() OR (public.is_approved_faculty() AND (storage.foldername(name))[1] = auth.uid()::text))
);

CREATE POLICY "notes_storage_faculty_delete" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'notes'
  AND (public.is_admin() OR (public.is_approved_faculty() AND (storage.foldername(name))[1] = auth.uid()::text))
);

-- Submissions storage policies: student uploads under <uid>/...; read via signed-download Edge Function or owner/admin
CREATE POLICY "submissions_storage_student_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'submissions'
  AND public.is_active_user()
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "submissions_storage_owner_read" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'submissions'
  AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
);

-- Avatars storage policies: user owns <uid>/...
CREATE POLICY "avatars_storage_owner_all" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'avatars' AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
)
WITH CHECK (
  bucket_id = 'avatars' AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
);

-- Resume assets storage policies
CREATE POLICY "resume_assets_storage_owner_all" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'resume-assets' AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
)
WITH CHECK (
  bucket_id = 'resume-assets' AND (public.is_admin() OR (storage.foldername(name))[1] = auth.uid()::text)
);
