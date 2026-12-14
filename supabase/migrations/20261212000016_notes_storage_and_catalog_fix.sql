-- ============================================================================
-- Migration 000016: Fix Notes Storage Policies, MIME Types & Dept Catalog
-- ============================================================================

-- 1. Allow approved faculty and admins to SELECT their objects in the private 'notes' bucket
--    (required for upsert, metadata inspection, and clean replacements)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'notes_storage_faculty_select'
  ) THEN
    CREATE POLICY "notes_storage_faculty_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
      bucket_id = 'notes'
      AND (
        public.is_admin()
        OR (public.is_approved_faculty() AND (storage.foldername(name))[1] = auth.uid()::text)
      )
    );
  END IF;
END $$;

-- 2. Expand 'notes' bucket allowed_mime_types so common text/markdown/csv/unknown-mime files succeed
UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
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
  'application/x-zip-compressed',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/octet-stream'
]
WHERE id = 'notes';

-- 3. Ensure ECE and IT departments also have Semesters 1, 3, 7, Sections A & B, and core subjects
INSERT INTO public.semesters (id, course_id, semester_number, label) VALUES
  ('33333333-3333-3333-3333-333333333401', '22222222-2222-2222-2222-222222222202', 1, 'Semester 1'),
  ('33333333-3333-3333-3333-333333333403', '22222222-2222-2222-2222-222222222202', 3, 'Semester 3'),
  ('33333333-3333-3333-3333-333333333407', '22222222-2222-2222-2222-222222222202', 7, 'Semester 7'),
  ('33333333-3333-3333-3333-333333333501', '22222222-2222-2222-2222-222222222203', 1, 'Semester 1'),
  ('33333333-3333-3333-3333-333333333503', '22222222-2222-2222-2222-222222222203', 3, 'Semester 3'),
  ('33333333-3333-3333-3333-333333333507', '22222222-2222-2222-2222-222222222203', 7, 'Semester 7')
ON CONFLICT (course_id, semester_number) DO NOTHING;

INSERT INTO public.sections (semester_id, name, capacity) VALUES
  ('33333333-3333-3333-3333-333333333401', 'A', 60),
  ('33333333-3333-3333-3333-333333333401', 'B', 60),
  ('33333333-3333-3333-3333-333333333403', 'A', 60),
  ('33333333-3333-3333-3333-333333333403', 'B', 60),
  ('33333333-3333-3333-3333-333333333407', 'A', 60),
  ('33333333-3333-3333-3333-333333333407', 'B', 60),
  ('33333333-3333-3333-3333-333333333501', 'A', 60),
  ('33333333-3333-3333-3333-333333333501', 'B', 60),
  ('33333333-3333-3333-3333-333333333503', 'A', 60),
  ('33333333-3333-3333-3333-333333333503', 'B', 60),
  ('33333333-3333-3333-3333-333333333507', 'A', 60),
  ('33333333-3333-3333-3333-333333333507', 'B', 60)
ON CONFLICT (semester_id, name) DO NOTHING;

INSERT INTO public.subjects (department_id, course_id, semester_id, code, name, credits, subject_type) VALUES
  ('11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333333401', 'EC101', 'Basic Electronics & Circuits', 4, 'theory'),
  ('11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333333403', 'EC301', 'Signals & Systems', 4, 'theory'),
  ('11111111-1111-1111-1111-111111111102', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333333407', 'EC701', 'VLSI & Wireless Systems', 4, 'elective'),
  ('11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222203', '33333333-3333-3333-3333-333333333501', 'IT101', 'Problem Solving & Computing', 4, 'theory'),
  ('11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222203', '33333333-3333-3333-3333-333333333503', 'IT301', 'Data Structures & Object-Oriented Design', 4, 'theory'),
  ('11111111-1111-1111-1111-111111111103', '22222222-2222-2222-2222-222222222203', '33333333-3333-3333-3333-333333333507', 'IT701', 'Enterprise Cloud & DevOps', 4, 'elective')
ON CONFLICT (code) DO NOTHING;
