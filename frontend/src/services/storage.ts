import { supabase } from '@/lib/supabase';

export const ALLOWED_NOTE_MIME_TYPES = [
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
];

export const ALLOWED_SUBMISSION_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/x-zip-compressed',
  'image/png',
  'image/jpeg',
  'text/plain',
];

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MiB

export function validateUploadFile(file: File, allowedTypes: string[], maxBytes = MAX_UPLOAD_BYTES): string | null {
  if (file.size <= 0) return 'Selected file is empty.';
  if (file.size > maxBytes) {
    return `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`;
  }
  if (file.type && !allowedTypes.includes(file.type)) {
    return `Unsupported file type (${file.type}).`;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function getSignedDownloadUrl(
  entityType: 'note' | 'assignment_ref' | 'submission' | 'avatar',
  entityId: string
): Promise<string> {
  const { data, error } = await supabase.functions.invoke<{ signedUrl?: string; error?: string }>(
    'signed-download',
    {
      body: { entityType, entityId },
    }
  );

  if (error) {
    throw new Error(error.message || 'Signed download service unavailable');
  }
  if (!data?.signedUrl) {
    throw new Error(data?.error || 'Could not generate download link');
  }
  return data.signedUrl;
}
