import { useEffect, useState } from 'react';
import { AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonCard, StatCard, StatusBadge } from '@/components/ui';
import type { AttendanceRow } from '@/types/database';

export function StudentAttendancePage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('attendance')
      .select('*, subjects(code, name)')
      .eq('student_id', user.id)
      .order('attendance_date', { ascending: false })
      .then(({ data }) => {
        setRows((data as unknown as AttendanceRow[]) || []);
        setLoading(false);
      });
  }, [user?.id]);

  const bySubject = Object.values(
    rows.reduce<Record<string, { code: string; name: string; total: number; present: number }>>(
      (acc, r) => {
        const key = r.subject_id;
        if (!acc[key]) {
          acc[key] = {
            code: r.subjects?.code || 'SUB',
            name: r.subjects?.name || 'Subject',
            total: 0,
            present: 0,
          };
        }
        acc[key].total += 1;
        if (r.status === 'present' || r.status === 'late') acc[key].present += 1;
        return acc;
      },
      {}
    )
  ).map((s) => ({
    ...s,
    percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
  }));

  const totalPresent = rows.filter((r) => r.status === 'present' || r.status === 'late').length;
  const overallPct = rows.length > 0 ? Math.round((totalPresent / rows.length) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="ATTENDANCE RECORD"
        title="My Attendance"
        description="Private subject-wise attendance logs and eligibility alerts."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Overall Attendance"
          value={`${overallPct}%`}
          icon={FileSpreadsheet}
          tone={overallPct < 75 && rows.length > 0 ? 'red' : 'green'}
          loading={loading}
        />
        <StatCard label="Classes Attended" value={totalPresent} icon={FileSpreadsheet} tone="green" loading={loading} />
        <StatCard
          label="Low-Attendance Subjects"
          value={bySubject.filter((s) => s.percentage < 75).length}
          icon={AlertTriangle}
          tone="red"
          loading={loading}
        />
      </div>

      {loading ? (
        <SkeletonCard rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No attendance records yet"
          description="Your daily lecture attendance marked by faculty will appear here."
        />
      ) : (
        <>
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-display font-semibold">Subject-wise Attendance (%)</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySubject}>
                  <XAxis dataKey="code" stroke="#A0A0A0" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#A0A0A0" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101010',
                      borderColor: '#242424',
                      borderRadius: '10px',
                      color: '#FFFFFF',
                    }}
                  />
                  <Bar dataKey="percentage" fill="#39FF88" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
                <tr>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#141414]/60">
                    <td className="p-3.5 font-mono">{r.attendance_date}</td>
                    <td className="p-3.5">
                      {r.subjects?.code} — {r.subjects?.name}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge tone={r.status === 'absent' ? 'red' : 'green'}>
                        {r.status}
                      </StatusBadge>
                    </td>
                    <td className="p-3.5 text-[#A0A0A0]">{r.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
