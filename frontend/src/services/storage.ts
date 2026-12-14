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
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/octet-stream',
];

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  zip: 'application/zip',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
};

export function inferMimeType(file: File): string {
  if (file.type && file.type.trim()) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_MIME_MAP[ext] || 'application/octet-stream';
}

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
  const detectedMime = inferMimeType(file);
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!allowedTypes.includes(detectedMime) && !(ext && EXTENSION_MIME_MAP[ext] && allowedTypes.includes(EXTENSION_MIME_MAP[ext]))) {
    return `Unsupported file type (${detectedMime}).`;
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

  // Ensure local Docker internal kong hostnames/ports resolve to the configured public Supabase URL
  try {
    const parsed = new URL(data.signedUrl);
    if (
      parsed.hostname === 'kong' ||
      parsed.hostname.startsWith('supabase_kong') ||
      ((parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') && parsed.port === '8000')
    ) {
      const publicUrl = new URL(import.meta.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321');
      parsed.protocol = publicUrl.protocol;
      parsed.host = publicUrl.host;
      return parsed.toString();
    }
  } catch {
    // Return original string if URL parsing fails
  }
  return data.signedUrl;
}
