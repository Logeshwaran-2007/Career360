import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calendar, CheckSquare, ClipboardCheck, UploadCloud, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, StatCard, StatusBadge } from '@/components/ui';
import type { TimetableRow } from '@/types/database';

export function FacultyOverviewPage() {
  const { profile, facultyProfile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [todayClasses, setTodayClasses] = useState<TimetableRow[]>([]);
  const [counts, setCounts] = useState({
    subjects: 0,
    notes: 0,
    assignments: 0,
    submissions: 0,
  });

  useEffect(() => {
    if (!user?.id) return;
    const todayDay = new Date().getDay() || 7;

    async function load() {
      setLoading(true);
      const [fa, n, a, subRes, ttRes] = await Promise.all([
        supabase
          .from('faculty_assignments')
          .select('id', { count: 'exact', head: true })
          .eq('faculty_id', user!.id),
        supabase
          .from('notes')
          .select('id', { count: 'exact', head: true })
          .eq('faculty_id', user!.id),
        supabase
          .from('assignments')
          .select('id', { count: 'exact', head: true })
          .eq('faculty_id', user!.id),
        supabase.from('assignment_submissions').select('id', { count: 'exact', head: true }),
        supabase
          .from('timetables')
          .select('*, subjects(code, name), sections(name)')
          .eq('faculty_id', user!.id)
          .eq('day_of_week', todayDay)
          .eq('is_active', true)
          .order('start_time'),
      ]);

      setCounts({
        subjects: fa.count ?? 0,
        notes: n.count ?? 0,
        assignments: a.count ?? 0,
        submissions: subRes.count ?? 0,
      });
      setTodayClasses((ttRes.data as unknown as TimetableRow[]) || []);
      setLoading(false);
    }
    void load();
  }, [user]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="FACULTY PORTAL"
        accent="blue"
        title={`Welcome, ${profile?.full_name || 'Faculty'}`}
        description={`${facultyProfile?.designation || 'Faculty'} • ID: ${facultyProfile?.faculty_code || '—'}`}
        actions={
          <>
            <Link to="/faculty/notes" className="btn-secondary">
              <UploadCloud className="h-4 w-4" /> Upload Notes
            </Link>
            <Link to="/faculty/attendance" className="btn-faculty">
              <CheckSquare className="h-4 w-4" /> Mark Attendance
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Assigned Sections" value={counts.subjects} icon={Users} tone="blue" loading={loading} />
        <StatCard label="Uploaded Notes" value={counts.notes} icon={BookOpen} tone="neutral" loading={loading} />
        <StatCard label="Published Assignments" value={counts.assignments} icon={ClipboardCheck} tone="amber" loading={loading} />
        <StatCard label="Student Submissions" value={counts.submissions} icon={CheckSquare} tone="green" loading={loading} />
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-display font-semibold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-sky-400" /> Today&apos;s Teaching Schedule
          </h2>
          <Link to="/faculty/timetable" className="text-xs text-sky-400 hover:underline">
            Full timetable →
          </Link>
        </div>

        {todayClasses.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No lectures scheduled today"
            description="Assigned classes for today will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {todayClasses.map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] flex justify-between items-center text-xs">
                <div>
                  <p className="font-mono text-sky-400">
                    {c.start_time.slice(0, 5)} – {c.end_time.slice(0, 5)}
                  </p>
                  <p className="font-semibold text-white mt-0.5">
                    {c.subjects?.code} — {c.subjects?.name}
                  </p>
                  <p className="text-[#A0A0A0]">Section {c.sections?.name}</p>
                </div>
                <StatusBadge tone="neutral">Room {c.classroom}</StatusBadge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
