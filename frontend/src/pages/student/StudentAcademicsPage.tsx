import { useEffect, useState } from 'react';
import { Award, BookOpen, GraduationCap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonTable, StatCard, StatusBadge } from '@/components/ui';
import type { AssignmentSubmissionRow, AttendanceRow } from '@/types/database';

export function StudentAcademicsPage() {
  const { user, studentProfile } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    async function load() {
      setLoading(true);
      const [attRes, subRes] = await Promise.all([
        supabase.from('attendance').select('*, subjects(code, name)').eq('student_id', user!.id),
        supabase
          .from('assignment_submissions')
          .select('*, assignments(title, max_marks)')
          .eq('student_id', user!.id)
          .order('submitted_at', { ascending: false }),
      ]);
      setAttendance((attRes.data as unknown as AttendanceRow[]) || []);
      setSubmissions((subRes.data as unknown as AssignmentSubmissionRow[]) || []);
      setLoading(false);
    }
    void load();
  }, [user]);

  const subjectMap = attendance.reduce<Record<string, { code: string; name: string; total: number; present: number }>>(
    (acc, r) => {
      if (!acc[r.subject_id]) {
        acc[r.subject_id] = {
          code: r.subjects?.code || 'SUB',
          name: r.subjects?.name || 'Subject',
          total: 0,
          present: 0,
        };
      }
      acc[r.subject_id].total += 1;
      if (r.status === 'present' || r.status === 'late') acc[r.subject_id].present += 1;
      return acc;
    },
    {}
  );

  const internals = studentProfile?.internal_marks || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="PRIVATE RECORDS"
        title="Academic Records"
        description="Your private subject-wise attendance, internal assessments, and graded coursework."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="CGPA"
          value={Number(studentProfile?.cgpa ?? 0).toFixed(2)}
          icon={GraduationCap}
          tone="green"
          loading={loading}
        />
        <StatCard label="Submitted Assignments" value={submissions.length} icon={BookOpen} tone="neutral" loading={loading} />
        <StatCard
          label="Graded Work"
          value={submissions.filter((s) => s.status === 'graded').length}
          icon={Award}
          tone="green"
          loading={loading}
        />
      </div>

      {loading ? (
        <SkeletonTable />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-display font-semibold">Subject-wise Attendance</h2>
            {Object.values(subjectMap).length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No attendance entries"
                description="Subject attendance breakdown will appear once faculty mark classes."
              />
            ) : (
              <div className="space-y-2.5">
                {Object.values(subjectMap).map((s) => {
                  const pct = Math.round((s.present / s.total) * 100);
                  return (
                    <div key={s.code} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold">
                          {s.code} — {s.name}
                        </p>
                        <p className="text-[#A0A0A0]">
                          {s.present} / {s.total} classes attended
                        </p>
                      </div>
                      <StatusBadge tone={pct < 75 ? 'red' : 'green'}>{pct}%</StatusBadge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-display font-semibold">Assignment Grades & Internals</h2>
            {submissions.length === 0 && internals.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No grades recorded yet"
                description="Graded assignments and internal assessment marks appear here."
              />
            ) : (
              <div className="space-y-2.5">
                {submissions.map((sub) => (
                  <div key={sub.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold">{sub.assignments?.title}</p>
                      <p className="text-[#A0A0A0]">{sub.feedback || 'Submitted'}</p>
                    </div>
                    <StatusBadge tone={sub.status === 'graded' ? 'green' : 'amber'}>
                      {sub.marks_obtained !== null
                        ? `${sub.marks_obtained}/${sub.assignments?.max_marks}`
                        : sub.status}
                    </StatusBadge>
                  </div>
                ))}
                {internals.map((im, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold">
                        {im.subject_code} — {im.assessment}
                      </p>
                      <p className="text-[#A0A0A0]">{im.subject_name}</p>
                    </div>
                    <StatusBadge tone="green">
                      {im.marks}/{im.max_marks}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
