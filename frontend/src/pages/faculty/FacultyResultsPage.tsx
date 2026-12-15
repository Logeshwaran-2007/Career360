import { useCallback, useEffect, useState } from 'react';
import { Award, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonTable, StatCard, StatusBadge } from '@/components/ui';
import type { ExamAttemptRow, ExamRow } from '@/types/database';

export function FacultyResultsPage() {
  const { user } = useAuth();
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [attempts, setAttempts] = useState<ExamAttemptRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data: examData } = await supabase
      .from('exams')
      .select('*, subjects(code, name)')
      .eq('faculty_id', user.id)
      .order('created_at', { ascending: false });

    const list = (examData as unknown as ExamRow[]) || [];
    setExams(list);

    const activeId = selectedExamId || list[0]?.id || '';
    if (!selectedExamId && activeId) setSelectedExamId(activeId);

    if (activeId) {
      const { data: attData } = await supabase
        .from('exam_attempts')
        .select('*, profiles!exam_attempts_student_id_fkey(full_name, email)')
        .eq('exam_id', activeId)
        .order('total_score', { ascending: false });
      setAttempts((attData as unknown as ExamAttemptRow[]) || []);
    } else {
      setAttempts([]);
    }
    setLoading(false);
  }, [user?.id, selectedExamId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeExam = exams.find((e) => e.id === selectedExamId);

  const toggleResultsPublished = async () => {
    if (!activeExam) return;
    await supabase
      .from('exams')
      .update({ results_published: !activeExam.results_published })
      .eq('id', activeExam.id);
    await loadData();
  };

  const avgScore =
    attempts.length > 0
      ? (attempts.reduce((a, b) => a + Number(b.total_score), 0) / attempts.length).toFixed(1)
      : '0';

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="EXAM RESULTS"
        accent="blue"
        title="Assessment Results & Publishing"
        description="Inspect student exam scores and authorize result visibility."
        actions={
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="input-field w-auto min-w-[220px]"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.subjects?.code} — {ex.title}
                </option>
              ))}
            </select>
            {activeExam && (
              <button type="button" onClick={() => void toggleResultsPublished()} className="btn-primary">
                {activeExam.results_published ? (
                  <>
                    <EyeOff className="h-4 w-4" /> Hide Results
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" /> Publish Results
                  </>
                )}
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Attempts" value={attempts.length} icon={Award} tone="neutral" loading={loading} />
        <StatCard label="Average Score" value={avgScore} icon={Award} tone="green" loading={loading} />
        <StatCard
          label="Result Visibility"
          value={activeExam?.results_published ? 'Published' : 'Hidden'}
          icon={Eye}
          tone={activeExam?.results_published ? 'green' : 'red'}
          loading={loading}
        />
      </div>

      {loading ? (
        <SkeletonTable />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No exam attempts yet"
          description="Student exam submissions and auto-submissions will appear here."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Score</th>
                <th className="p-3.5">Submitted At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {attempts.map((a) => (
                <tr key={a.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5">
                    <p className="font-medium">{a.profiles?.full_name}</p>
                    <p className="text-[11px] text-[#A0A0A0]">{a.profiles?.email}</p>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge tone={a.status === 'in_progress' ? 'amber' : 'green'}>
                      {a.status}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 font-mono text-[#39FF88]">
                    {a.total_score} / {a.max_score}
                  </td>
                  <td className="p-3.5 text-[#A0A0A0]">
                    {a.submitted_at ? new Date(a.submitted_at).toLocaleString() : 'In progress'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
