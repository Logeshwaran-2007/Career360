import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Download, Upload } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  ALLOWED_SUBMISSION_MIME_TYPES,
  formatBytes,
  getSignedDownloadUrl,
  validateUploadFile,
} from '@/services/storage';
import { EmptyState, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { AssignmentRow, AssignmentSubmissionRow } from '@/types/database';

export function StudentAssignmentsPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, AssignmentSubmissionRow>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [submitTarget, setSubmitTarget] = useState<AssignmentRow | null>(null);
  const [subFile, setSubFile] = useState<File | null>(null);
  const [subNotes, setSubNotes] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [assignRes, subRes] = await Promise.all([
      supabase
        .from('assignments')
        .select('*, subjects(code, name), profiles(full_name)')
        .order('due_at', { ascending: true }),
      supabase.from('assignment_submissions').select('*').eq('student_id', user.id),
    ]);

    setAssignments((assignRes.data as unknown as AssignmentRow[]) || []);
    const map: Record<string, AssignmentSubmissionRow> = {};
    ((subRes.data as AssignmentSubmissionRow[]) || []).forEach((s) => {
      map[s.assignment_id] = s;
    });
    setSubmissions(map);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDownloadRef = async (assignmentId: string) => {
    try {
      const url = await getSignedDownloadUrl('assignment_ref', assignmentId);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Download failed' });
    }
  };

  const handleUploadSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !submitTarget || !subFile) return;

    const err = validateUploadFile(subFile, ALLOWED_SUBMISSION_MIME_TYPES);
    if (err) {
      setFeedback({ type: 'err', text: err });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const safeName = subFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${user.id}/${submitTarget.id}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from('submissions').upload(path, subFile);
      if (upErr) throw upErr;

      const isLate = new Date(submitTarget.due_at).getTime() < Date.now();
      const { error: dbErr } = await supabase.from('assignment_submissions').upsert(
        {
          assignment_id: submitTarget.id,
          student_id: user.id,
          file_path: path,
          file_name: subFile.name,
          file_size: subFile.size,
          submission_text: subNotes.trim() || null,
          submitted_at: new Date().toISOString(),
          status: isLate ? 'late' : 'submitted',
        },
        { onConflict: 'assignment_id,student_id' }
      );
      if (dbErr) throw dbErr;

      setFeedback({ type: 'ok', text: `Submitted "${submitTarget.title}" successfully.` });
      setSubmitTarget(null);
      setSubFile(null);
      setSubNotes('');
      await loadData();
    } catch (e2) {
      setFeedback({ type: 'err', text: e2 instanceof Error ? e2.message : 'Submission failed' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="COURSEWORK"
        title="Assignments & Submissions"
        description="Track deadlines, upload submissions, and review faculty marks and feedback."
      />

      {feedback && (
        <div
          className={`rounded-xl p-3 border text-xs ${
            feedback.type === 'ok'
              ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
              : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No assignments published"
          description="Assignments published for your semester and section will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((a) => {
            const sub = submissions[a.id];
            const overdue = !sub && new Date(a.due_at).getTime() < Date.now();
            return (
              <div key={a.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge tone="green">
                    {a.subjects?.code} — {a.subjects?.name}
                  </StatusBadge>
                  {sub ? (
                    <StatusBadge tone={sub.status === 'graded' ? 'green' : 'amber'}>
                      {sub.status}
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone={overdue ? 'red' : 'neutral'}>
                      Due {new Date(a.due_at).toLocaleDateString()}
                    </StatusBadge>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-display font-semibold">{a.title}</h3>
                  <p className="text-xs text-[#A0A0A0] mt-1">{a.description}</p>
                </div>

                {sub && (
                  <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-white truncate">{sub.file_name}</span>
                      <span className="text-[#A0A0A0]">{formatBytes(sub.file_size)}</span>
                    </div>
                    {sub.status === 'graded' && (
                      <div className="pt-1 border-t border-[#242424] space-y-1">
                        <p className="font-mono text-[#39FF88]">
                          Score: {sub.marks_obtained} / {a.max_marks}
                        </p>
                        {sub.feedback && <p className="text-[#A0A0A0]">Feedback: {sub.feedback}</p>}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#242424]">
                  {a.reference_file_name ? (
                    <button
                      type="button"
                      onClick={() => void handleDownloadRef(a.id)}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Reference Brief
                    </button>
                  ) : (
                    <span className="text-xs font-mono text-[#A0A0A0]">Max: {a.max_marks} marks</span>
                  )}

                  {sub?.status !== 'graded' && (
                    <button
                      type="button"
                      onClick={() => setSubmitTarget(a)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <Upload className="h-3.5 w-3.5" /> {sub ? 'Resubmit' : 'Upload Submission'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`Submit — ${submitTarget?.title || ''}`}
        subtitle="Supported: PDF, DOC/DOCX, ZIP, PNG/JPG, TXT (max 25 MB)"
      >
        <form onSubmit={handleUploadSubmission} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Submission File</label>
            <input
              type="file"
              onChange={(e) => setSubFile(e.target.files?.[0] || null)}
              className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-[#39FF88]/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#39FF88]"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Notes for Faculty (optional)</label>
            <textarea
              rows={2}
              value={subNotes}
              onChange={(e) => setSubNotes(e.target.value)}
              placeholder="Repository link or implementation notes..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmitTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={uploading} className="btn-primary">
              {uploading ? 'Uploading...' : 'Submit Work'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
