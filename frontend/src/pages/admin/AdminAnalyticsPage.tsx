import { useEffect, useState } from 'react';
import { BarChart3, Briefcase, CheckCircle2, Code2, Shield, Users } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/lib/supabase';
import { PageHeader, SkeletonCard, StatCard } from '@/components/ui';

export function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    totalFaculty: 0,
    activeUsers: 0,
    avgAttendance: '0%',
    assignmentCompletion: '0%',
    codingParticipants: 0,
    totalApplications: 0,
    selectedOffers: 0,
  });
  const [deptChart, setDeptChart] = useState<Array<{ dept: string; students: number }>>([]);
  const [jobChart, setJobChart] = useState<Array<{ status: string; count: number }>>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [profRes, deptsRes, spRes, attRes, assignRes, subRes, codingRes, jobAppsRes] =
        await Promise.all([
          supabase.from('profiles').select('role, is_active'),
          supabase.from('departments').select('id, code'),
          supabase.from('student_profiles').select('department_id'),
          supabase.from('attendance').select('status'),
          supabase.from('assignments').select('id', { count: 'exact', head: true }),
          supabase.from('assignment_submissions').select('id', { count: 'exact', head: true }),
          supabase.from('coding_submissions').select('user_id'),
          supabase.from('job_applications').select('status'),
        ]);

      const profiles = profRes.data || [];
      const totalStudents = profiles.filter((p) => p.role === 'student').length;
      const totalFaculty = profiles.filter((p) => p.role === 'faculty').length;
      const activeUsers = profiles.filter((p) => p.is_active).length;

      const attRows = attRes.data || [];
      const present = attRows.filter((a) => a.status === 'present' || a.status === 'late').length;
      const avgAttendance = attRows.length > 0 ? `${Math.round((present / attRows.length) * 100)}%` : '0%';

      const totalAssign = assignRes.count ?? 0;
      const totalSubs = subRes.count ?? 0;
      const expectedSubs = Math.max(1, totalStudents * totalAssign);
      const assignmentCompletion =
        totalAssign > 0 && totalStudents > 0
          ? `${Math.min(100, Math.round((totalSubs / expectedSubs) * 100))}%`
          : '0%';

      const codingParticipants = new Set((codingRes.data || []).map((c) => c.user_id)).size;
      const apps = jobAppsRes.data || [];
      const selectedOffers = apps.filter((a) => a.status === 'Selected').length;

      const depts = deptsRes.data || [];
      const spRows = spRes.data || [];
      setDeptChart(
        depts.map((d) => ({
          dept: d.code,
          students: spRows.filter((s) => s.department_id === d.id).length,
        }))
      );

      const statusList = ['Applied', 'Under Review', 'Shortlisted', 'Assessment', 'Interview', 'Selected', 'Rejected'];
      setJobChart(
        statusList.map((st) => ({
          status: st,
          count: apps.filter((a) => a.status === st).length,
        }))
      );

      setMetrics({
        totalStudents,
        totalFaculty,
        activeUsers,
        avgAttendance,
        assignmentCompletion,
        codingParticipants,
        totalApplications: apps.length,
        selectedOffers,
      });
      setLoading(false);
    }
    void load();
  }, []);

  if (loading) return <SkeletonCard rows={6} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="CAMPUS ANALYTICS"
        accent="violet"
        title="Platform Analytics & Telemetry"
        description="Real-time metrics computed directly from PostgreSQL across academics, coding, and placements."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={metrics.totalStudents} icon={Users} tone="green" />
        <StatCard label="Total Faculty" value={metrics.totalFaculty} icon={Shield} tone="neutral" />
        <StatCard label="Active Users" value={metrics.activeUsers} icon={CheckCircle2} tone="green" />
        <StatCard label="Average Attendance" value={metrics.avgAttendance} icon={BarChart3} tone="green" />
        <StatCard label="Assignment Completion" value={metrics.assignmentCompletion} icon={CheckCircle2} tone="neutral" />
        <StatCard label="Coding Participants" value={metrics.codingParticipants} icon={Code2} tone="green" />
        <StatCard label="Job Applications" value={metrics.totalApplications} icon={Briefcase} tone="neutral" />
        <StatCard label="Selected Offers" value={metrics.selectedOffers} icon={Briefcase} tone="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-display font-semibold">Department-wise Students</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChart}>
                <XAxis dataKey="dept" stroke="#A0A0A0" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#A0A0A0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101010',
                    borderColor: '#242424',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                  }}
                />
                <Bar dataKey="students" fill="#39FF88" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-display font-semibold">Placement Pipeline Distribution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={jobChart}>
                <XAxis dataKey="status" stroke="#A0A0A0" fontSize={10} />
                <YAxis allowDecimals={false} stroke="#A0A0A0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101010',
                    borderColor: '#242424',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                  }}
                />
                <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
