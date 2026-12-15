import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, FileCheck2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatBytes, getSignedDownloadUrl } from '@/services/storage';
import { EmptyState, Modal, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { AssignmentRow, AssignmentSubmissionRow } from '@/types/database';

export function FacultySubmissionsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialAssignment = searchParams.get('assignment') || '';

  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(initialAssignment);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Grading modal
  const [gradingSub, setGradingSub] = useState<AssignmentSubmissionRow | null>(null);
  const [marks, setMarks] = useState(0);
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data: assignData } = await supabase
      .from('assignments')
      .select('*, subjects(code, name)')
      .eq('faculty_id', user.id)
      .order('created_at', { ascending: false });

    const list = (assignData as unknown as AssignmentRow[]) || [];
    setAssignments(list);

    const activeId = selectedAssignmentId || list[0]?.id || '';
    if (!selectedAssignmentId && activeId) setSelectedAssignmentId(activeId);

    if (activeId) {
      const { data: subData } = await supabase
        .from('assignment_submissions')
        .select('*, profiles!assignment_submissions_student_id_fkey(full_name, email), assignments(title, max_marks)')
        .eq('assignment_id', activeId)
        .order('submitted_at', { ascending: false });
      setSubmissions((subData as unknown as AssignmentSubmissionRow[]) || []);
    } else {
      setSubmissions([]);
    }
    setLoading(false);
  }, [user?.id, selectedAssignmentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDownload = async (subId: string) => {
    setFeedbackMsg(null);
    try {
      const url = await getSignedDownloadUrl('submission', subId);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedbackMsg({ type: 'err', text: err instanceof Error ? err.message : 'Download failed' });
    }
  };

  const openGradeModal = (sub: AssignmentSubmissionRow) => {
    setGradingSub(sub);
    setMarks(sub.marks_obtained ?? 0);
    setGradeFeedback(sub.feedback || '');
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSub || !user?.id) return;
    setSaving(true);
    setFeedbackMsg(null);

    const { error } = await supabase
      .from('assignment_submissions')
      .update({
        marks_obtained: marks,
        feedback: gradeFeedback.trim() || null,
        status: 'graded',
        graded_by: user.id,
        graded_at: new Date().toISOString(),
      })
      .eq('id', gradingSub.id);

    if (error) {
      setFeedbackMsg({ type: 'err', text: error.message });
    } else {
      setFeedbackMsg({ type: 'ok', text: 'Submission graded and feedback saved.' });
      setGradingSub(null);
      await loadData();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="SUBMISSION REVIEW"
        accent="blue"
        title="Grade Student Submissions"
        description="Inspect submitted work, download files securely, and publish marks & feedback."
        actions={
          <select
            value={selectedAssignmentId}
            onChange={(e) => setSelectedAssignmentId(e.target.value)}
            className="input-field w-auto min-w-[240px]"
          >
            {assignments.length === 0 ? (
              <option value="">No assignments yet</option>
            ) : (
              assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.subjects?.code} — {a.title}
                </option>
              ))
            )}
          </select>
        }
      />

      {feedbackMsg && (
        <div
          className={`rounded-xl p-3 border text-xs ${
            feedbackMsg.type === 'ok'
              ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
              : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
          }`}
        >
          {feedbackMsg.text}
        </div>
      )}

      {loading ? (
        <SkeletonTable />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No submissions received yet"
          description="Student uploads for the selected assignment will appear here for download and grading."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">File</th>
                <th className="p-3.5">Submitted</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Score</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5">
                    <p className="font-medium text-white">{sub.profiles?.full_name}</p>
                    <p className="text-[11px] text-[#A0A0A0]">{sub.profiles?.email}</p>
                  </td>
                  <td className="p-3.5">
                    <p className="text-white">{sub.file_name}</p>
                    <p className="text-[11px] text-[#A0A0A0]">{formatBytes(sub.file_size)}</p>
                  </td>
                  <td className="p-3.5 text-[#A0A0A0]">
                    {new Date(sub.submitted_at).toLocaleString()}
                  </td>
                  <td className="p-3.5">
                    <StatusBadge
                      tone={
                        sub.status === 'graded' ? 'green' : sub.status === 'late' ? 'red' : 'amber'
                      }
                    >
                      {sub.status}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 font-mono">
                    {sub.marks_obtained !== null
                      ? `${sub.marks_obtained} / ${sub.assignments?.max_marks ?? 100}`
                      : '—'}
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => void handleDownload(sub.id)}
                      className="btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> File
                    </button>
                    <button
                      type="button"
                      onClick={() => openGradeModal(sub)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Grade
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(gradingSub)}
        onClose={() => setGradingSub(null)}
        title={`Grade Submission — ${gradingSub?.profiles?.full_name || ''}`}
        subtitle={gradingSub?.file_name}
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {gradingSub?.submission_text && (
            <div className="p-3 rounded-lg bg-[#0B0B0B] border border-[#242424] text-xs text-[#A0A0A0]">
              <span className="font-mono text-white block mb-1">Student Notes:</span>
              {gradingSub.submission_text}
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">
              Marks Obtained (Max {gradingSub?.assignments?.max_marks ?? 100})
            </label>
            <input
              type="number"
              min={0}
              max={gradingSub?.assignments?.max_marks ?? 100}
              step="0.5"
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="input-field"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Faculty Feedback</label>
            <textarea
              rows={3}
              value={gradeFeedback}
              onChange={(e) => setGradeFeedback(e.target.value)}
              placeholder="Constructive evaluation notes..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setGradingSub(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving Grade...' : 'Save Grade'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
